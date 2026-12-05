import type { z } from 'zod';
import type { LlmProvider } from '../llm.types';
import { errorMessage } from '../util/errors';

export type CallWithRepairResult<T> = { ok: true; value: T } | { ok: false; reason: string };

type AttemptResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: string; raw?: string; overflow?: LengthOverflow };

interface LengthOverflow {
  readonly json: unknown;
  readonly fields: ReadonlyArray<{ path: string; length: number; maximum: number }>;
}

export async function callLlmWithRepair<T>(
  provider: LlmProvider,
  prompt: string,
  schema: z.ZodType<T>,
  buildRepairPrompt: (prompt: string, raw: string, reason: string) => string,
): Promise<CallWithRepairResult<T>> {
  const first = await attempt(provider, prompt, schema);
  if (first.ok) return first;

  const repairPrompt = first.overflow
    ? buildShortenPrompt(first.overflow)
    : buildRepairPrompt(prompt, first.raw ?? '(no response)', first.reason);
  const second = await attempt(provider, repairPrompt, schema);
  if (second.ok) return second;

  if (second.overflow) {
    const third = await attempt(provider, buildShortenPrompt(second.overflow), schema);
    if (third.ok) return third;
    return {
      ok: false,
      reason: `${first.reason}; repair retry: ${second.reason}; shorten retry: ${third.reason}`,
    };
  }

  return { ok: false, reason: `${first.reason}; repair retry: ${second.reason}` };
}

function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced?.[1] ?? raw).trim();
}

async function attempt<T>(
  provider: LlmProvider,
  prompt: string,
  schema: z.ZodType<T>,
): Promise<AttemptResult<T>> {
  let raw: string;
  try {
    raw = await provider.complete(prompt);
  } catch (err) {
    return { ok: false, reason: `llm call failed: ${errorMessage(err)}` };
  }

  let json: unknown;
  try {
    json = JSON.parse(extractJson(raw));
  } catch (err) {
    return { ok: false, reason: `invalid JSON: ${errorMessage(err)}`, raw };
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      reason: `schema validation failed: ${parsed.error.message}`,
      raw,
      overflow: findLengthOverflow(json, parsed.error.issues),
    };
  }
  return { ok: true, value: parsed.data };
}

function findLengthOverflow(
  json: unknown,
  issues: readonly z.core.$ZodIssue[],
): LengthOverflow | undefined {
  const fields: { path: string; length: number; maximum: number }[] = [];
  for (const issue of issues) {
    if (issue.code !== 'too_big' || issue.origin !== 'string') return undefined;
    const value = valueAt(json, issue.path);
    if (typeof value !== 'string') return undefined;
    fields.push({
      path: formatPath(issue.path),
      length: value.length,
      maximum: Number(issue.maximum),
    });
  }
  return fields.length > 0 ? { json, fields } : undefined;
}

function valueAt(json: unknown, path: readonly PropertyKey[]): unknown {
  let current = json;
  for (const key of path) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<PropertyKey, unknown>)[key];
  }
  return current;
}

function formatPath(path: readonly PropertyKey[]): string {
  return path
    .map((key, index) =>
      typeof key === 'number' ? `[${key}]` : `${index > 0 ? '.' : ''}${String(key)}`,
    )
    .join('');
}

function buildShortenPrompt(overflow: LengthOverflow): string {
  const fieldList = overflow.fields
    .map((f) => `- "${f.path}": ${f.length} characters, maximum ${f.maximum}`)
    .join('\n');

  return `Here is a JSON object you produced:
${JSON.stringify(overflow.json, null, 2)}

These string fields are longer than their maximum length:
${fieldList}

Rewrite only those fields so each one fits within its maximum, keeping the same language, meaning and tone; prefer tightening the wording over dropping facts. Keep every other field exactly as it is.

Reply with ONLY the corrected JSON object — no extra text, no markdown fences.`;
}
