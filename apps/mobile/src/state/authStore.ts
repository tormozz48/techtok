import {
  GoogleSignin,
  isErrorWithCode,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { isE2eAuthEnabled } from './e2eAuth';
import { logError, logEvent, serializeError } from './eventsQueue';
import { addNetworkRestoredListener } from './network';
import { clearUserScopedState } from './sessionReset';

export interface AuthUser {
  readonly idToken: string | null;
  readonly email: string | null;
  readonly name: string | null;
}

interface AuthState {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: AuthUser | null;
  restore: () => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  signInWithIdToken: (idToken: string) => void;
  refreshToken: () => Promise<string | null>;
}

type SilentSignInResult =
  | { readonly kind: 'signedIn'; readonly user: AuthUser }
  | { readonly kind: 'noSavedCredential' }
  | { readonly kind: 'deferred' };

const TRANSIENT_GOOGLE_STATUS_CODES: ReadonlySet<string> = new Set(
  Object.values({
    NETWORK_ERROR: '7',
    INTERNAL_ERROR: '8',
    INTERRUPTED: '14',
    TIMEOUT: '15',
    CANCELED: '16',
    API_NOT_CONNECTED: '17',
    RECONNECTION_TIMED_OUT_DURING_UPDATE: '21',
    RECONNECTION_TIMED_OUT: '22',
  }),
);

let configured = false;

let silentSignInAttempt: Promise<SilentSignInResult> | null = null;

let silentSignInRetryPending = false;

let silentSignInRetryWatchStarted = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  user: null,

  restore: async () => {
    if (isE2eAuthEnabled()) {
      set({ status: 'signedOut', user: null });
      logEvent('auth_restored', { status: 'signedOut' });
      return;
    }
    try {
      ensureConfigured();
      if (!GoogleSignin.hasPreviousSignIn()) {
        set({ status: 'signedOut', user: null });
        logEvent('auth_restored', { status: 'signedOut' });
        return;
      }
    } catch (error) {
      logError('auth restore failed', serializeError(error), error);
      set({ status: 'signedOut', user: null });
      return;
    }
    const result = await silentSignIn();
    if (result.kind === 'noSavedCredential') {
      set({ status: 'signedOut', user: null });
      logEvent('auth_restored', { status: 'signedOut' });
      return;
    }
    if (result.kind === 'deferred') {
      set({ status: 'signedIn', user: cachedAuthUser() });
      logEvent('auth_restored', { status: 'signedIn', deferred: true });
      return;
    }
    set({ status: 'signedIn', user: result.user });
    logEvent('auth_restored', { status: 'signedIn' });
  },

  signIn: async () => {
    try {
      ensureConfigured();
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return;
      set({ status: 'signedIn', user: toAuthUser(response.data.idToken, response.data.user) });
      logEvent('auth_signed_in');
    } catch (error) {
      logError('sign-in failed', serializeError(error), error);
      throw error;
    }
  },

  signInWithIdToken: (idToken: string) => {
    if (!isE2eAuthEnabled()) return;
    set({
      status: 'signedIn',
      user: { idToken, email: null, name: null },
    });
    logEvent('auth_signed_in', { e2e: true });
  },

  signOut: async () => {
    silentSignInRetryPending = false;
    if (isE2eAuthEnabled()) {
      await clearUserScopedState();
      set({ status: 'signedOut', user: null });
      logEvent('auth_signed_out');
      return;
    }
    try {
      ensureConfigured();
      await GoogleSignin.signOut();
      await clearUserScopedState();
      set({ status: 'signedOut', user: null });
      logEvent('auth_signed_out');
    } catch (error) {
      logError('sign-out failed', serializeError(error), error);
      throw error;
    }
  },

  refreshToken: async () => {
    if (isE2eAuthEnabled()) return get().user?.idToken ?? null;
    const result = await silentSignIn();
    if (result.kind === 'noSavedCredential') {
      set({ status: 'signedOut', user: null });
      return null;
    }
    if (result.kind === 'deferred') return null;
    set({ status: 'signedIn', user: result.user });
    return result.user.idToken;
  },
}));

function requireWebClientId(): string {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) {
    throw new Error(
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set. Copy .env.example to .env and set it to the Google OAuth "Web application" client ID.',
    );
  }
  return webClientId;
}

function ensureConfigured(): void {
  if (configured) return;
  GoogleSignin.configure({ webClientId: requireWebClientId() });
  configured = true;
}

function toAuthUser(
  idToken: string | null,
  user: { email: string; name: string | null },
): AuthUser {
  if (!idToken) {
    throw new Error(
      'Google Sign-In returned no ID token — check that GoogleSignin.configure() was called with webClientId, not just iosClientId.',
    );
  }
  return { idToken, email: user.email, name: user.name };
}

function cachedAuthUser(): AuthUser {
  const cached = GoogleSignin.getCurrentUser();
  return {
    idToken: cached?.idToken ?? null,
    email: cached?.user.email ?? null,
    name: cached?.user.name ?? null,
  };
}

function silentSignIn(): Promise<SilentSignInResult> {
  silentSignInAttempt ??= attemptSilentSignIn()
    .then((result) => {
      if (result.kind === 'deferred') watchForSilentSignInRetry();
      else silentSignInRetryPending = false;
      return result;
    })
    .finally(() => {
      silentSignInAttempt = null;
    });
  return silentSignInAttempt;
}

async function attemptSilentSignIn(): Promise<SilentSignInResult> {
  try {
    ensureConfigured();
    const response = await GoogleSignin.signInSilently();
    if (isNoSavedCredentialFoundResponse(response)) return { kind: 'noSavedCredential' };
    return { kind: 'signedIn', user: toAuthUser(response.data.idToken, response.data.user) };
  } catch (error) {
    if (isTransientSignInError(error)) {
      logEvent('auth_silent_sign_in_deferred', { code: error.code });
    } else {
      logError('silent sign-in failed', serializeError(error), error);
    }
    return { kind: 'deferred' };
  }
}

function isTransientSignInError(error: unknown): error is Error & { code: string } {
  if (!isErrorWithCode(error)) return false;
  return error.code === statusCodes.IN_PROGRESS || TRANSIENT_GOOGLE_STATUS_CODES.has(error.code);
}

function watchForSilentSignInRetry(): void {
  silentSignInRetryPending = true;
  if (silentSignInRetryWatchStarted) return;
  silentSignInRetryWatchStarted = true;
  addNetworkRestoredListener(retryPendingSilentSignIn);
  AppState.addEventListener('change', (state) => {
    if (state === 'active') retryPendingSilentSignIn();
  });
}

function retryPendingSilentSignIn(): void {
  if (!silentSignInRetryPending) return;
  if (useAuthStore.getState().status !== 'signedIn') return;
  void useAuthStore.getState().refreshToken();
}
