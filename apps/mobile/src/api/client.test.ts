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

vi.mock('@/state/logStore', () => ({ logError: vi.fn() }));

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

describe('failed request reporting', () => {
  it('groups a failed request in Sentry by method and status, tagged with its path', async () => {
    fetchMock.mockResolvedValue(errorResponse(500, 'internal'));

    await expect(fetchFeedPage()).rejects.toThrow(ApiError);

    expect(logError).toHaveBeenCalledWith(
      'api request failed',
      expect.objectContaining({ method: 'GET', path: '/v1/feed', status: 500, code: 'internal' }),
      undefined,
      {
        fingerprint: ['api request failed', 'GET', '500'],
        tags: {
          apiMethod: 'GET',
          apiPath: '/v1/feed',
          apiStatus: '500',
          apiErrorCode: 'internal',
        },
      },
    );
  });

  it('does not report a rejected events upload, which would re-queue itself', async () => {
    fetchMock.mockResolvedValue(errorResponse(401, 'unauthorized'));

    await expect(postEvents([])).rejects.toThrow(ApiError);

    expect(logError).not.toHaveBeenCalled();
  });

  it('does not report an events upload that never reached the server', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(postEvents([])).rejects.toThrow(TypeError);

    expect(logError).not.toHaveBeenCalled();
  });
});
