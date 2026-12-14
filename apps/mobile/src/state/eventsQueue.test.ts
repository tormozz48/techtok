import * as Sentry from '@sentry/react-native';
import { beforeEach, describe, expect, it, type MockedFunction, vi } from 'vitest';
import { postEvents } from '@/api/client';
import { flushEventsQueue, logError, logEvent } from './eventsQueue';
import { storage } from './storage';

vi.mock('@/api/client', () => ({
  postEvents: vi.fn(),
}));

const authState = vi.hoisted(() => ({ user: null as { idToken: string | null } | null }));

vi.mock('./authStore', () => ({
  useAuthStore: { getState: () => authState },
}));

const mockPostEvents = postEvents as MockedFunction<typeof postEvents>;

beforeEach(() => {
  storage.clearAll();
  mockPostEvents.mockReset();
  authState.user = { idToken: 'id-token' };
});

describe('logEvent / logError', () => {
  it('does not send anything until flushed', () => {
    logEvent('card_settled', { postId: 'post-1' });
    expect(mockPostEvents).not.toHaveBeenCalled();
  });

  it('passes a Sentry fingerprint and tags through when grouping is given', () => {
    logError('api request failed', { status: 401 }, undefined, {
      fingerprint: ['api request failed', 'POST', '401'],
      tags: { apiPath: '/v1/events' },
    });

    expect(Sentry.captureMessage).toHaveBeenCalledWith('api request failed', {
      level: 'error',
      extra: { status: 401 },
      tags: { apiPath: '/v1/events' },
      fingerprint: ['api request failed', 'POST', '401'],
    });
  });
});

describe('flushEventsQueue', () => {
  it('does nothing when the queue is empty', async () => {
    await flushEventsQueue();
    expect(mockPostEvents).not.toHaveBeenCalled();
  });

  it('holds queued records while signed out and sends them once signed in', async () => {
    mockPostEvents.mockResolvedValue(undefined);
    authState.user = null;
    logEvent('auth_restored', { status: 'signedOut' });

    await flushEventsQueue();
    expect(mockPostEvents).not.toHaveBeenCalled();

    authState.user = { idToken: 'id-token' };
    await flushEventsQueue();
    expect(mockPostEvents).toHaveBeenCalledWith([
      expect.objectContaining({ kind: 'event', name: 'auth_restored' }),
    ]);
  });

  it('holds queued records while the signed-in user has no ID token yet', async () => {
    authState.user = { idToken: null };
    logEvent('card_settled', { postId: 'post-1' });

    await flushEventsQueue();

    expect(mockPostEvents).not.toHaveBeenCalled();
  });

  it('sends queued records and clears the queue on success', async () => {
    mockPostEvents.mockResolvedValue(undefined);
    logEvent('card_settled', { postId: 'post-1' });
    logError('feed fetch failed', { status: 500 });

    await flushEventsQueue();
    await flushEventsQueue();

    expect(mockPostEvents).toHaveBeenCalledTimes(1);
    expect(mockPostEvents).toHaveBeenCalledWith([
      expect.objectContaining({ kind: 'event', name: 'card_settled' }),
      expect.objectContaining({ kind: 'log', level: 'error', message: 'feed fetch failed' }),
    ]);
  });

  it('keeps the queue for the next attempt when the request fails', async () => {
    mockPostEvents.mockRejectedValueOnce(new Error('network down'));
    logEvent('card_settled', { postId: 'post-1' });

    await flushEventsQueue();

    mockPostEvents.mockResolvedValueOnce(undefined);
    await flushEventsQueue();

    expect(mockPostEvents).toHaveBeenCalledTimes(2);
  });
});
