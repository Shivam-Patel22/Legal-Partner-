import { vi } from 'vitest';

(globalThis as any).__DEV__ = true;

// Mock expo-secure-store for Node/test environment
vi.mock('expo-secure-store', () => {
  const memoryStore = new Map<string, string>();
  return {
    setItemAsync: vi.fn(async (key: string, value: string) => {
      memoryStore.set(key, value);
    }),
    getItemAsync: vi.fn(async (key: string) => {
      return memoryStore.get(key) || null;
    }),
    deleteItemAsync: vi.fn(async (key: string) => {
      memoryStore.delete(key);
    }),
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  };
});

// Mock react-native Platform
vi.mock('react-native', () => {
  return {
    Platform: {
      OS: 'ios',
      select: (obj: any) => obj.ios || obj.default,
    },
    StyleSheet: {
      create: (styles: any) => styles,
      absoluteFill: {},
    },
  };
});

// Mock expo-constants for Node/test environment
vi.mock('expo-constants', () => {
  return {
    default: {
      expoConfig: {
        hostUri: '127.0.0.1:8081',
      },
    },
  };
});

// Mock expo-updates for Node/test environment
vi.mock('expo-updates', () => ({
  checkForUpdateAsync: vi.fn(async () => ({ isAvailable: false })),
  fetchUpdateAsync: vi.fn(async () => ({})),
  reloadAsync: vi.fn(async () => {}),
  isEnabled: false,
}));
