import { createHash as nodeCreateHash, randomUUID as nodeRandomUUID } from 'node:crypto';
import { vi } from 'vitest';

const MOCK_GOOGLE_USER = {
  idToken: 'mock-id-token',
  user: { email: 'mock@example.com', name: 'Mock User' },
};

vi.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: vi.fn(() => ({ remove: vi.fn() })),
  },
}));

vi.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    default: {
      getItem: vi.fn(async (key: string) => store.get(key) ?? null),
      setItem: vi.fn(async (key: string, value: string) => {
        store.set(key, value);
      }),
      removeItem: vi.fn(async (key: string) => {
        store.delete(key);
      }),
      clear: vi.fn(async () => {
        store.clear();
      }),
      getAllKeys: vi.fn(async () => [...store.keys()]),
      multiGet: vi.fn(async (keys: string[]) => keys.map((key) => [key, store.get(key) ?? null])),
      multiRemove: vi.fn(async (keys: string[]) => {
        for (const key of keys) store.delete(key);
      }),
    },
  };
});

vi.mock('@sentry/react-native', () => ({
  reactNavigationIntegration: vi.fn(() => ({})),
  init: vi.fn(),
  captureMessage: vi.fn(),
  captureException: vi.fn(),
  wrap: vi.fn((component: unknown) => component),
}));

vi.mock('expo-crypto', () => ({
  randomUUID: vi.fn(() => nodeRandomUUID()),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { HEX: 'hex' },
  digestStringAsync: vi.fn(async (_algorithm: string, data: string) =>
    nodeCreateHash('sha256').update(data).digest('hex'),
  ),
}));

vi.mock('expo-localization', () => ({
  getLocales: vi.fn(() => [{ languageCode: 'en' }]),
}));

vi.mock('expo-network', () => ({
  NetworkStateType: { WIFI: 'WIFI', CELLULAR: 'CELLULAR', NONE: 'NONE', UNKNOWN: 'UNKNOWN' },
  getNetworkStateAsync: vi.fn().mockResolvedValue({ type: 'WIFI', isConnected: true }),
  addNetworkStateListener: vi.fn(() => ({ remove: vi.fn() })),
}));

vi.mock('expo-speech', () => ({
  speak: vi.fn(),
  stop: vi.fn().mockResolvedValue(undefined),
  isSpeakingAsync: vi.fn().mockResolvedValue(false),
  getAvailableVoicesAsync: vi.fn().mockResolvedValue([]),
}));

vi.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: vi.fn(),
    hasPlayServices: vi.fn().mockResolvedValue(true),
    hasPreviousSignIn: vi.fn().mockReturnValue(false),
    signIn: vi.fn().mockResolvedValue({ type: 'success', data: MOCK_GOOGLE_USER }),
    signInSilently: vi.fn().mockResolvedValue({ type: 'success', data: MOCK_GOOGLE_USER }),
    signOut: vi.fn().mockResolvedValue(null),
    getCurrentUser: vi.fn().mockReturnValue(null),
  },
  isSuccessResponse: (response: { type: string }) => response.type === 'success',
  isNoSavedCredentialFoundResponse: (response: { type: string }) =>
    response.type === 'noSavedCredentialFound',
  isCancelledResponse: (response: { type: string }) => response.type === 'cancelled',
  isErrorWithCode: (error: unknown) =>
    error instanceof Error && typeof (error as { code?: unknown }).code === 'string',
  statusCodes: {
    SIGN_IN_CANCELLED: '12501',
    IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
    SIGN_IN_REQUIRED: '4',
    NULL_PRESENTER: 'NULL_PRESENTER',
  },
}));

vi.mock('expo-iap', () => ({
  initConnection: vi.fn().mockResolvedValue(true),
  endConnection: vi.fn().mockResolvedValue(true),
  fetchProducts: vi.fn().mockResolvedValue([]),
  getAvailablePurchases: vi.fn().mockResolvedValue([]),
  requestPurchase: vi.fn().mockResolvedValue(null),
  finishTransaction: vi.fn().mockResolvedValue(undefined),
  deepLinkToSubscriptions: vi.fn().mockResolvedValue(undefined),
  purchaseUpdatedListener: vi.fn(() => ({ remove: vi.fn() })),
  purchaseErrorListener: vi.fn(() => ({ remove: vi.fn() })),
}));
