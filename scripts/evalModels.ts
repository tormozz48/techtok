import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { extractFromHtml } from '@extractus/article-extractor';
import {
  compactArticle,
  createSqlClient,
  isAllowedByRobots,
  type LlmProvider,
  type PostRecord,
  PostsRepo,
  translateCard,
} from '@techtok/core';
import { isLanguage, type Language } from '@techtok/shared';
import {
  type EvalItem,
  type EvalOutput,
  type ModelUsage,
  renderEvalReport,
} from './lib/evalReport';

interface Args {
  readonly models: string[];
  readonly posts: number;
  readonly offset: number;
  readonly langs: Language[];
  readonly compact: boolean;
  readonly outDir: string;
  readonly concurrency: number;
  readonly reasoning: ReasoningMode;
}

type ReasoningMode = 'default' | 'off' | 'low';

interface OpenRouterResponse {
  readonly choices?: ReadonlyArray<{ readonly message?: { readonly content?: string } }>;
  readonly usage?: {
    readonly prompt_tokens?: number;
    readonly completion_tokens?: number;
    readonly cost?: number;
  };
}

const DEFAULT_MODELS = [
  'google/gemini-3.1-flash-lite',
  'anthropic/claude-haiku-5.5',
  'openai/gpt-6-luna',
  'deepseek/deepseek-v4.1-flash-1017',
  'qwen/qwen3.7-flash',
];

const ARTICLE_TEXT_MAX_CHARS = 8000;
const FETCH_TIMEOUT_MS = 15000;
const USER_AGENT = 'TechTokBot-Eval/1.0';

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const databaseUrl = requireEnv('DATABASE_URL');
  const apiKey = requireEnv('OPENROUTER_API_KEY');

  const posts = await loadPosts(databaseUrl, args.posts, args.offset);
  console.log(`Loaded ${posts.length} ready LLM posts, reasoning: ${args.reasoning}`);

  const usage = new Map<string, ModelUsage>(args.models.map((m) => [m, emptyUsage()]));
  const providers = new Map(
    args.models.map((m) => [
      m,
      createMeteredProvider(apiKey, m, args.reasoning, usage.get(m) as ModelUsage),
    ]),
  );

  const articleTexts = args.compact ? await loadArticleTexts(posts) : new Map<string, string>();
  if (args.compact) console.log(`Extracted article text for ${articleTexts.size} posts`);

  const jobs: (() => Promise<EvalItem>)[] = [];
  for (const post of posts) {
    for (const lang of args.langs) {
      jobs.push(() => runTranslate(post, lang, args.models, providers));
      const articleText = articleTexts.get(post.postId);
      if (articleText) {
        jobs.push(() => runCompact(post, lang, articleText, args.models, providers));
      }
    }
  }

  console.log(`Running ${jobs.length} items × ${args.models.length} models`);
  const items = await runWithConcurrency(jobs, args.concurrency);

  await mkdir(args.outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const jsonPath = path.join(args.outDir, `eval-${stamp}.json`);
  const htmlPath = path.join(args.outDir, `eval-${stamp}.html`);
  const usageObject = Object.fromEntries(usage);
  await writeFile(
    jsonPath,
    JSON.stringify({ models: args.models, usage: usageObject, items }, null, 2),
  );
  await writeFile(htmlPath, renderEvalReport(items, args.models, usageObject));

  printUsage(usage);
  console.log(`\nReport: ${htmlPath}\nRaw:    ${jsonPath}`);
}

function parseArgs(argv: string[]): Args {
  const get = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const langs = (get('--langs') ?? 'ru,uk,pl').split(',');
  const invalidLang = langs.find((l) => !isLanguage(l) || l === 'en');
  if (invalidLang) throw new Error(`--langs: "${invalidLang}" is not a non-English app language`);

  return {
    models: get('--models')?.split(',') ?? DEFAULT_MODELS,
    posts: Number(get('--posts') ?? 10),
    offset: Number(get('--offset') ?? 0),
    langs: langs as Language[],
    compact: !argv.includes('--no-compact'),
    outDir: get('--out') ?? 'eval-results',
    concurrency: Number(get('--concurrency') ?? 6),
    reasoning: parseReasoning(get('--reasoning') ?? 'default'),
  };
}

function parseReasoning(value: string): ReasoningMode {
  if (value === 'default' || value === 'off' || value === 'low') return value;
  throw new Error(`--reasoning: "${value}" is not one of default, off, low`);
}

function reasoningParam(mode: ReasoningMode): Record<string, unknown> {
  if (mode === 'off') return { reasoning: { enabled: false } };
  if (mode === 'low') return { reasoning: { effort: 'low' } };
  return {};
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

async function loadPosts(
  databaseUrl: string,
  wanted: number,
  offset: number,
): Promise<PostRecord[]> {
  const repo = new PostsRepo(createSqlClient(databaseUrl));
  const keys = await repo.queryRecent({ limit: (wanted + offset) * 4 });
  const records = await repo.getByIds(keys.map((k) => k.postId));
  return records
    .filter((p) => p.status === 'ready' && p.transform === 'llm' && p.cardTitle && p.summary)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(offset, offset + wanted);
}

async function loadArticleTexts(posts: PostRecord[]): Promise<Map<string, string>> {
  const entries = await Promise.all(
    posts.map(async (post): Promise<[string, string] | undefined> => {
      try {
        const allowed = await isAllowedByRobots(post.url, fetchOptionalText);
        if (!allowed) return undefined;
        const html = await fetchText(post.url);
        const article = await extractFromHtml(html, post.url);
        if (!article?.content) return undefined;
        const text = htmlToText(article.content).slice(0, ARTICLE_TEXT_MAX_CHARS);
        return text.length > 500 ? [post.postId, text] : undefined;
      } catch (err) {
        console.warn(`skip compact for ${post.url}: ${(err as Error).message}`);
        return undefined;
      }
    }),
  );
  return new Map(entries.filter((e): e is [string, string] => e !== undefined));
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function fetchOptionalText(url: string): Promise<string | undefined> {
  try {
    return await fetchText(url);
  } catch {
    return undefined;
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|h\d|li|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function runTranslate(
  post: PostRecord,
  lang: Language,
  models: string[],
  providers: Map<string, LlmProvider>,
): Promise<EvalItem> {
  const outputs = await Promise.all(
    models.map(async (model): Promise<EvalOutput> => {
      const result = await translateCard(
        {
          lang,
          cardTitle: post.cardTitle,
          summary: post.summary,
          whyItMatters: post.whyItMatters,
        },
        providers.get(model) as LlmProvider,
      ).catch((err: Error) => ({ ok: false as const, reason: err.message }));
      return result.ok
        ? { model, ok: true, text: formatTranslation(result.translation) }
        : { model, ok: false, text: result.reason };
    }),
  );
  return {
    id: `${post.postId}-translate-${lang}`,
    task: 'translate',
    lang,
    postTitle: post.cardTitle,
    url: post.url,
    source: formatTranslation(post),
    outputs,
  };
}

async function runCompact(
  post: PostRecord,
  lang: Language,
  articleText: string,
  models: string[],
  providers: Map<string, LlmProvider>,
): Promise<EvalItem> {
  const outputs = await Promise.all(
    models.map(async (model): Promise<EvalOutput> => {
      const result = await compactArticle(
        {
          lang,
          title: post.cardTitle || post.origTitle,
          sourceName: post.sourceName,
          articleText,
          figures: [],
        },
        providers.get(model) as LlmProvider,
      ).catch((err: Error) => ({ ok: false as const, reason: err.message }));
      if (!result.ok) return { model, ok: false, text: result.reason };
      const text = result.compact.blocks
        .map((b) => {
          if (b.type === 'heading') return `## ${b.text}`;
          if (b.type === 'list') return b.items.map((i) => `• ${i}`).join('\n');
          if (b.type === 'quote') return `> ${b.text}`;
          if (b.type === 'image') return `[image ${b.figureIndex}]`;
          return b.text;
        })
        .join('\n\n');
      return { model, ok: true, text };
    }),
  );
  return {
    id: `${post.postId}-compact-${lang}`,
    task: 'compact',
    lang,
    postTitle: post.cardTitle,
    url: post.url,
    source: articleText,
    outputs,
  };
}

function formatTranslation(t: { cardTitle: string; summary: string; whyItMatters?: string }) {
  return [t.cardTitle, t.summary, t.whyItMatters].filter(Boolean).join('\n\n');
}

function createMeteredProvider(
  apiKey: string,
  model: string,
  reasoning: ReasoningMode,
  usage: ModelUsage,
): LlmProvider {
  return {
    async complete(prompt: string): Promise<string> {
      const started = Date.now();
      usage.calls += 1;
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            usage: { include: true },
            ...reasoningParam(reasoning),
          }),
        });
        if (!response.ok) {
          throw new Error(`OpenRouter ${response.status}: ${await response.text()}`);
        }
        const body = (await response.json()) as OpenRouterResponse;
        usage.costUsd += body.usage?.cost ?? 0;
        usage.promptTokens += body.usage?.prompt_tokens ?? 0;
        usage.completionTokens += body.usage?.completion_tokens ?? 0;
        const text = body.choices?.[0]?.message?.content;
        if (!text) throw new Error('OpenRouter response contained no text content');
        return text;
      } catch (err) {
        usage.failures += 1;
        throw err;
      } finally {
        usage.latencyMs += Date.now() - started;
      }
    },
  };
}

function emptyUsage(): ModelUsage {
  return { calls: 0, failures: 0, costUsd: 0, promptTokens: 0, completionTokens: 0, latencyMs: 0 };
}

async function runWithConcurrency<T>(jobs: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(jobs.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const index = next++;
      results[index] = await (jobs[index] as () => Promise<T>)();
      done += 1;
      process.stdout.write(`\r${done}/${jobs.length}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  process.stdout.write('\n');
  return results;
}

function printUsage(usage: Map<string, ModelUsage>): void {
  console.log('\nmodel                                   calls  fail   cost $   avg ms');
  for (const [model, u] of usage) {
    const avg = u.calls ? Math.round(u.latencyMs / u.calls) : 0;
    console.log(
      `${model.padEnd(40)}${String(u.calls).padStart(5)}${String(u.failures).padStart(6)}${u.costUsd
        .toFixed(4)
        .padStart(9)}${String(avg).padStart(9)}`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
