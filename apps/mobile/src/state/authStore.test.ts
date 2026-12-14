import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as Sentry from '@sentry/react-native';
import { afterAll, beforeAll, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { postReads } from '@/api/client';
import { useAuthStore } from './authStore';
import { loadQueue } from './logStore';
import { enqueueRead, flushReadQueue } from './readQueue';
import { storage } from './storage';

const ORIGINAL_ENV = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

const listeners = vi.hoisted(() => ({
  networkRestored: [] as Array<() => void>,
  appState: [] as Array<(state: string) => void>,
}));

vi.mock('@/api/client', () => ({
  postReads: vi.fn(),
}));

vi.mock('./network', () => ({
  addNetworkRestoredListener: (listener: () => void) => {
    listeners.networkRestored.push(listener);
    return () => undefined;
  },
}));

vi.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: (_event: string, listener: (state: string) => void) => {
      listeners.appState.push(listener);
      return { remove: () => undefined };
    },
  },
}));

function googleError(code: string, message: string): Error {
  return Object.assign(new Error(message), { code });
}

function successResponse(idToken: string, email: string, name: string) {
  return { type: 'success', data: { idToken, user: { email, name } } };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

beforeAll(() => {
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
});

afterAll(() => {
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = ORIGINAL_ENV;
});

beforeEach(() => {
  vi.clearAllMocks();
  storage.clearAll();
  useAuthStore.setState({ status: 'loading', user: null });
});

describe('authStore.restore', () => {
  it('goes straight to signedOut when there is no previous sign-in', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(false);

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null });
    expect(GoogleSignin.signInSilently).not.toHaveBeenCalled();
  });

  it('restores a signed-in session silently when one exists', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'success',
      data: { idToken: 'tok-1', user: { email: 'a@example.com', name: 'Ada' } },
    });

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { idToken: 'tok-1', email: 'a@example.com', name: 'Ada' },
    });
  });

  it('falls back to signedOut when silent sign-in finds no saved credential', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'noSavedCredentialFound',
      data: null,
    });

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it.each([
    ['NETWORK_ERROR', '7'],
    ['INTERNAL_ERROR', '8'],
    ['TIMEOUT', '15'],
  ])('keeps a previous sign-in on %s, using the cached Google user', async (message, code) => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockRejectedValue(googleError(code, message));
    (GoogleSignin.getCurrentUser as Mock).mockReturnValue({
      idToken: 'stale-tok',
      user: { email: 'f@example.com', name: 'Fay' },
    });

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { idToken: 'stale-tok', email: 'f@example.com', name: 'Fay' },
    });
  });

  it('keeps a previous sign-in with no token when Google has no cached user either', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockRejectedValue(googleError('7', 'NETWORK_ERROR'));
    (GoogleSignin.getCurrentUser as Mock).mockReturnValue(null);

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { idToken: null, email: null, name: null },
    });
  });

  it('does not report a transient failure to Sentry, only as an event', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockRejectedValue(googleError('7', 'NETWORK_ERROR'));

    await useAuthStore.getState().restore();

    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
    expect(loadQueue()).toContainEqual(
      expect.objectContaining({
        kind: 'event',
        name: 'auth_silent_sign_in_deferred',
        props: { code: '7' },
      }),
    );
  });

  it('keeps a previous sign-in on a non-transient failure but still reports it as an error', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    const error = googleError('10', 'DEVELOPER_ERROR');
    (GoogleSignin.signInSilently as Mock).mockRejectedValue(error);

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState().status).toBe('signedIn');
    expect(Sentry.captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({ level: 'error', tags: { logMessage: 'silent sign-in failed' } }),
    );
  });
});

describe('authStore.signIn', () => {
  it('signs in and stores the user on success', async () => {
    (GoogleSignin.signIn as Mock).mockResolvedValue({
      type: 'success',
      data: { idToken: 'tok-2', user: { email: 'b@example.com', name: 'Bea' } },
    });

    await useAuthStore.getState().signIn();

    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { idToken: 'tok-2', email: 'b@example.com', name: 'Bea' },
    });
  });

  it('leaves the store unchanged when the user cancels the sign-in sheet', async () => {
    (GoogleSignin.signIn as Mock).mockResolvedValue({ type: 'cancelled', data: null });

    await useAuthStore.getState().signIn();

    expect(useAuthStore.getState()).toMatchObject({ status: 'loading', user: null });
  });
});

describe('authStore.signOut', () => {
  it('clears the session', async () => {
    useAuthStore.setState({ status: 'signedIn', user: { idToken: 'x', email: null, name: null } });

    await useAuthStore.getState().signOut();

    expect(GoogleSignin.signOut).toHaveBeenCalled();
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it('drops reads queued before sign-out, so they are never sent under the next account', async () => {
    useAuthStore.setState({ status: 'signedIn', user: { idToken: 'x', email: null, name: null } });
    enqueueRead('post-1');

    await useAuthStore.getState().signOut();
    await flushReadQueue();

    expect(postReads).not.toHaveBeenCalled();
  });
});

describe('authStore.refreshToken', () => {
  it('returns a fresh id token and updates the store on success', async () => {
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'success',
      data: { idToken: 'tok-3', user: { email: 'c@example.com', name: 'Cy' } },
    });

    const token = await useAuthStore.getState().refreshToken();

    expect(token).toBe('tok-3');
    expect(useAuthStore.getState().status).toBe('signedIn');
  });

  it('returns null and signs the store out when there is no saved credential', async () => {
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'noSavedCredentialFound',
      data: null,
    });

    const token = await useAuthStore.getState().refreshToken();

    expect(token).toBeNull();
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it('returns null but keeps the session when the silent refresh fails transiently', async () => {
    const user = { idToken: 'old-tok', email: 'g@example.com', name: 'Gus' };
    useAuthStore.setState({ status: 'signedIn', user });
    (GoogleSignin.signInSilently as Mock).mockRejectedValue(googleError('8', 'INTERNAL_ERROR'));

    const token = await useAuthStore.getState().refreshToken();

    expect(token).toBeNull();
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedIn', user });
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});

describe('authStore deferred silent sign-in retry', () => {
  async function restoreOffline(): Promise<void> {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockRejectedValueOnce(googleError('7', 'NETWORK_ERROR'));
    await useAuthStore.getState().restore();
    (GoogleSignin.signInSilently as Mock).mockResolvedValue(
      successResponse('fresh-tok', 'h@example.com', 'Hal'),
    );
  }

  it('retries silent sign-in when the network comes back and stores the fresh token', async () => {
    await restoreOffline();

    for (const listener of listeners.networkRestored) listener();
    await settle();

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(2);
    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { idToken: 'fresh-tok', email: 'h@example.com', name: 'Hal' },
    });
  });

  it('retries silent sign-in when the app returns to the foreground', async () => {
    await restoreOffline();

    for (const listener of listeners.appState) listener('active');
    await settle();

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(2);
    expect(useAuthStore.getState().user?.idToken).toBe('fresh-tok');
  });

  it('signs out on retry when Google then reports no saved credential', async () => {
    await restoreOffline();
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'noSavedCredentialFound',
      data: null,
    });

    for (const listener of listeners.networkRestored) listener();
    await settle();

    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it('stops retrying once a retry succeeds', async () => {
    await restoreOffline();
    for (const listener of listeners.networkRestored) listener();
    await settle();

    for (const listener of listeners.networkRestored) listener();
    await settle();

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(2);
  });

  it('does not retry after the user signs out', async () => {
    await restoreOffline();
    await useAuthStore.getState().signOut();

    for (const listener of listeners.networkRestored) listener();
    await settle();

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(1);
  });
});

describe('authStore silent sign-in de-duplication', () => {
  it('shares one Google call between a concurrent restore and refresh, with no clobber', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'success',
      data: { idToken: 'tok-4', user: { email: 'd@example.com', name: 'Dee' } },
    });

    const [, token] = await Promise.all([
      useAuthStore.getState().restore(),
      useAuthStore.getState().refreshToken(),
    ]);

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(1);
    expect(token).toBe('tok-4');
    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      user: { idToken: 'tok-4', email: 'd@example.com', name: 'Dee' },
    });
  });

  it('releases the shared attempt once it settles, so a later refresh re-asks Google', async () => {
    (GoogleSignin.hasPreviousSignIn as Mock).mockReturnValue(true);
    (GoogleSignin.signInSilently as Mock).mockResolvedValue({
      type: 'success',
      data: { idToken: 'tok-5', user: { email: 'e@example.com', name: 'Eve' } },
    });

    await useAuthStore.getState().restore();
    await useAuthStore.getState().refreshToken();

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(2);
  });
});

describe('authStore configuration', () => {
  it('throws a clear error when EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set', async () => {
    vi.resetModules();
    const isolatedStore = (await import('./authStore')).useAuthStore;

    const original = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

    await expect(isolatedStore.getState().signIn()).rejects.toThrow(
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set',
    );

    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = original;
  });
});
