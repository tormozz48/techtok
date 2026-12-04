import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { LlmProvider } from '../llm.types';
import { callLlmWithRepair } from './callWithRepair';

const schema = z.object({
  title: z.string().min(1).max(10),
  items: z.array(z.object({ text: z.string().max(5) })),
});

const buildRepairPrompt = (prompt: string, raw: string, reason: string) =>
  `GENERIC REPAIR\n${prompt}\n${raw}\n${reason}`;

function providerReturning(...responses: string[]) {
  const complete = vi.fn<(prompt: string) => Promise<string>>();
  for (const response of responses) complete.mockResolvedValueOnce(response);
  const provider: LlmProvider = { complete };
  return { provider, complete };
}

describe('callLlmWithRepair', () => {
  it('asks only to shorten the overflowing fields when length is the only problem', async () => {
    const { provider, complete } = providerReturning(
      JSON.stringify({
        title: 'much too long title',
        items: [{ text: 'ok' }, { text: 'toolong' }],
      }),
      JSON.stringify({ title: 'short', items: [{ text: 'ok' }, { text: 'tiny' }] }),
    );

    const result = await callLlmWithRepair(provider, 'ORIGINAL', schema, buildRepairPrompt);

    expect(result).toEqual({
      ok: true,
      value: { title: 'short', items: [{ text: 'ok' }, { text: 'tiny' }] },
    });
    const shortenPrompt = complete.mock.calls[1]?.[0] ?? '';
    expect(shortenPrompt).not.toContain('GENERIC REPAIR');
    expect(shortenPrompt).not.toContain('ORIGINAL');
    expect(shortenPrompt).toContain('"title": 19 characters, maximum 10');
    expect(shortenPrompt).toContain('"items[1].text": 7 characters, maximum 5');
    expect(shortenPrompt).toContain('much too long title');
  });

  it('uses the generic repair prompt when a non-length issue is present', async () => {
    const { provider, complete } = providerReturning(
      JSON.stringify({ title: 'much too long title', items: 'not an array' }),
      JSON.stringify({ title: 'short', items: [] }),
    );

    const result = await callLlmWithRepair(provider, 'ORIGINAL', schema, buildRepairPrompt);

    expect(result.ok).toBe(true);
    expect(complete.mock.calls[1]?.[0]).toContain('GENERIC REPAIR');
  });

  it('follows a generic repair that only overflows with one shorten retry', async () => {
    const { provider, complete } = providerReturning(
      'not json',
      JSON.stringify({ title: 'much too long title', items: [] }),
      JSON.stringify({ title: 'short', items: [] }),
    );

    const result = await callLlmWithRepair(provider, 'ORIGINAL', schema, buildRepairPrompt);

    expect(result).toEqual({ ok: true, value: { title: 'short', items: [] } });
    expect(complete).toHaveBeenCalledTimes(3);
    expect(complete.mock.calls[2]?.[0]).toContain('"title": 19 characters, maximum 10');
  });

  it('gives up after the shorten retry still overflows', async () => {
    const overflowing = JSON.stringify({ title: 'much too long title', items: [] });
    const { provider, complete } = providerReturning(overflowing, overflowing, overflowing);

    const result = await callLlmWithRepair(provider, 'ORIGINAL', schema, buildRepairPrompt);

    expect(complete).toHaveBeenCalledTimes(3);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('shorten retry');
  });

  it('stops after two calls when the repair fails for a non-length reason', async () => {
    const { provider, complete } = providerReturning('not json', 'still not json');

    const result = await callLlmWithRepair(provider, 'ORIGINAL', schema, buildRepairPrompt);

    expect(complete).toHaveBeenCalledTimes(2);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).not.toContain('shorten retry');
  });
});
