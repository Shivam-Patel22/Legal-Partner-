import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { UserSession } from '../api/types';

const TOKEN_KEY = 'lp_secure_token';
const USER_KEY = 'lp_secure_user';
const ACTIVE_SCOPE_KEY = 'lp_secure_active_scope';
const BIOMETRIC_ENABLED_KEY = 'lp_biometric_enabled';
const TRUSTED_DEVICE_INDEX_KEY = 'lp_td_accounts';

function buildTrustedDeviceKey(email: string): string | null {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return null;
  const safe = normalized.replace(/[^a-z0-9._-]/g, '_').slice(0, 64);
  return safe ? `lp_td_${safe}` : null;
}

async function readTrustedDeviceIndex(): Promise<string[]> {
  const raw = await getItem(TRUSTED_DEVICE_INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

// In-memory fallback if secure store is unavailable (e.g. web testing / SSR)
const memoryStorage = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts
  }
  return null;
}

async function setItem(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      if (storage) {
        storage.setItem(key, value);
      } else {
        memoryStorage.set(key, value);
      }
      return;
    }
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  } catch {
    memoryStorage.set(key, value);
  }
}

async function getItem(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      return (storage ? storage.getItem(key) : null) || memoryStorage.get(key) || null;
    }
    const val = await SecureStore.getItemAsync(key);
    return val || memoryStorage.get(key) || null;
  } catch {
    return memoryStorage.get(key) || null;
  }
}

async function deleteItem(key: string): Promise<void> {
  try {
    memoryStorage.delete(key);
    if (Platform.OS === 'web') {
      getWebStorage()?.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore error on deletion
  }
}

export const secureAuthStorage = {
  async saveToken(token: string): Promise<void> {
    await setItem(TOKEN_KEY, token);
  },

  async getToken(): Promise<string | null> {
    return getItem(TOKEN_KEY);
  },

  async removeToken(): Promise<void> {
    await deleteItem(TOKEN_KEY);
  },

  async saveUser(user: UserSession): Promise<void> {
    await setItem(USER_KEY, JSON.stringify(user));
  },

  async getUser(): Promise<UserSession | null> {
    const raw = await getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserSession;
    } catch {
      return null;
    }
  },

  async removeUser(): Promise<void> {
    await deleteItem(USER_KEY);
  },

  async saveActiveScope(scope: string): Promise<void> {
    await setItem(ACTIVE_SCOPE_KEY, scope);
  },

  async getActiveScope(): Promise<string | null> {
    return getItem(ACTIVE_SCOPE_KEY);
  },

  async removeActiveScope(): Promise<void> {
    await deleteItem(ACTIVE_SCOPE_KEY);
  },

  async setBiometricEnabled(enabled: boolean): Promise<void> {
    await setItem(BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false');
  },

  async isBiometricEnabled(): Promise<boolean> {
    const val = await getItem(BIOMETRIC_ENABLED_KEY);
    return val === 'true';
  },

  async clearAllSession(): Promise<void> {
    await Promise.all([
      deleteItem(TOKEN_KEY),
      deleteItem(USER_KEY),
      deleteItem(ACTIVE_SCOPE_KEY),
    ]);
  },

  async saveTrustedDevice(email: string, token: string): Promise<void> {
    const key = buildTrustedDeviceKey(email);
    const trimmed = (token || '').trim();
    if (!key || !trimmed) return;
    await setItem(key, trimmed);
    const existing = await readTrustedDeviceIndex();
    if (!existing.includes(key)) {
      await setItem(TRUSTED_DEVICE_INDEX_KEY, JSON.stringify([...existing, key]));
    }
  },

  async getTrustedDevice(email: string): Promise<string | null> {
    const key = buildTrustedDeviceKey(email);
    if (!key) return null;
    return getItem(key);
  },

  async removeTrustedDevice(email: string): Promise<void> {
    const key = buildTrustedDeviceKey(email);
    if (!key) return;
    await deleteItem(key);
    const existing = await readTrustedDeviceIndex();
    if (existing.includes(key)) {
      await setItem(
        TRUSTED_DEVICE_INDEX_KEY,
        JSON.stringify(existing.filter((entry) => entry !== key))
      );
    }
  },

  async removeAllTrustedDevices(): Promise<void> {
    const existing = await readTrustedDeviceIndex();
    await Promise.all([
      ...existing.map((key) => deleteItem(key)),
      deleteItem(TRUSTED_DEVICE_INDEX_KEY),
    ]);
  },
};
