import type { ContentResponse, FeedResponse } from '@techtok/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logError } from '@/state/logStore';
import { ApiError, fetchFeedPage, fetchPostContent, postEvents } from './client';

vi.hoisted(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.test';
});

const mockInvalidateQueries = vi.fn();

vi.mock('@/state/queryClient', () => ({
  queryClient: {
    invalidateQueries: (...args: unknown[]) => mockInvalidateQueries(...args),
  },
}));

vi.mock('expo-crypto', () => ({ randomUUID: () => 'test-request-id' }));

vi.mock('@/state/authStore', () => ({
  useAuthStore: { getState: () => ({ user: null, refreshToken: vi.fn() }) },
}));

vi.mock('@/state/deviceLanguage', () => ({
  detectDeviceLanguage: () => 'en',
  detectDeviceTimezone: () => 'Europe/Warsaw',
}));

vi.mock('@/state/logStore', () => ({
  logError: vi.fn(),
  serializeError: (err: unknown) => ({ message: String(err) }),
}));

function okResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as unknown as Response;
}

function errorResponse(status: number, code: string): Response {
  return {
    ok: false,
    status,
    json: async () => ({ error: { code, message: 'nope' } }),
  } as unknown as Response;
}

const fetchMock = vi.fn();
global.fetch = fetchMock as unknown as typeof fetch;

const ENTITLEMENT_INVALIDATION = { queryKey: ['entitlement'] };

beforeEach(() => {
  mockInvalidateQueries.mockReset();
  fetchMock.mockReset();
  vi.mocked(logError).mockReset();
});

describe('failure logging', () => {
  it('logs a failed API request', async () => {
    fetchMock.mockResolvedValueOnce(errorResponse(500, 'INTERNAL'));

    await expect(fetchFeedPage()).rejects.toBeInstanceOf(ApiError);
    expect(logError).toHaveBeenCalledWith(
      'api request failed',
      expect.objectContaining({ path: '/v1/feed', status: 500 }),
    );
  });

  it('does not log a rejected events upload, so the failure is not queued back into it', async () => {
    fetchMock.mockResolvedValueOnce(errorResponse(401, 'UNAUTHORIZED'));

    await expect(postEvents([])).rejects.toBeInstanceOf(ApiError);
    expect(logError).not.toHaveBeenCalled();
  });

  it('does not log an events upload that never reached the server', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(postEvents([])).rejects.toThrow('Network request failed');
    expect(logError).not.toHaveBeenCalled();
  });
});

describe('entitlement snapshot refresh when the server reports a quota cap', () => {
  it('refreshes it when the feed reports an exhausted quota', async () => {
    const page: FeedResponse = {
      items: [],
      nextBefore: null,
      quotaExhausted: true,
      resetsAt: '2026-08-22T22:00:00.000Z',
    };
    fetchMock.mockResolvedValue(okResponse(page));

    await fetchFeedPage();

    expect(mockInvalidateQueries).toHaveBeenCalledWith(ENTITLEMENT_INVALIDATION);
  });

  it('leaves it alone on an ordinary feed page', async () => {
    const page: FeedResponse = { items: [], nextBefore: null };
    fetchMock.mockResolvedValue(okResponse(page));

    await fetchFeedPage();

    expect(mockInvalidateQueries).not.toHaveBeenCalled();
  });

  it('refreshes it when a reader open is refused with 402', async () => {
    fetchMock.mockResolvedValue(errorResponse(402, 'quota_exceeded'));

    await expect(fetchPostContent('post-1', 'en')).rejects.toThrow(ApiError);

    expect(mockInvalidateQueries).toHaveBeenCalledWith(ENTITLEMENT_INVALIDATION);
  });

  it('still refreshes it on a successful reader open', async () => {
    const content: ContentResponse = { available: true, lang: 'en', blocks: [], figures: [] };
    fetchMock.mockResolvedValue(okResponse(content));

    await fetchPostContent('post-1', 'en');

    expect(mockInvalidateQueries).toHaveBeenCalledWith(ENTITLEMENT_INVALIDATION);
  });

  it('leaves it alone when a reader open fails for an unrelated reason', async () => {
    fetchMock.mockResolvedValue(errorResponse(500, 'internal'));

    await expect(fetchPostContent('post-1', 'en')).rejects.toThrow(ApiError);

    expect(mockInvalidateQueries).not.toHaveBeenCalled();
  });
});
