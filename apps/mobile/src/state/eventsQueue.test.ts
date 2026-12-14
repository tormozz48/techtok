import { beforeEach, describe, expect, it, type MockedFunction, vi } from 'vitest';
import { postEvents } from '@/api/client';
import { flushEventsQueue, logError, logEvent } from './eventsQueue';
import { storage } from './storage';

vi.mock('@/api/client', () => ({
  postEvents: vi.fn(),
}));

const authState = vi.hoisted(() => ({ user: { idToken: 'token' } as { idToken: string } | null }));

vi.mock('./authStore', () => ({
  useAuthStore: { getState: () => authState },
}));

const mockPostEvents = postEvents as MockedFunction<typeof postEvents>;

beforeEach(() => {
  storage.clearAll();
  mockPostEvents.mockReset();
  authState.user = { idToken: 'token' };
});

describe('logEvent / logError', () => {
  it('does not send anything until flushed', () => {
    logEvent('card_settled', { postId: 'post-1' });
    expect(mockPostEvents).not.toHaveBeenCalled();
  });
});

describe('flushEventsQueue', () => {
  it('does nothing when the queue is empty', async () => {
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

  it('holds queued records while signed out and sends them after sign-in', async () => {
    mockPostEvents.mockResolvedValue(undefined);
    authState.user = null;
    logEvent('onboarding_started');

    await flushEventsQueue();
    expect(mockPostEvents).not.toHaveBeenCalled();

    authState.user = { idToken: 'token' };
    await flushEventsQueue();
    expect(mockPostEvents).toHaveBeenCalledWith([
      expect.objectContaining({ kind: 'event', name: 'onboarding_started' }),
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
