import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { AuthUser } from '@/types';

const TOKEN_KEY = 'lp_mobile_auth_token';
const USER_KEY = 'lp_mobile_auth_user';
const ONBOARDING_KEY = 'lp_mobile_onboarding_completed';

// SecureStore is not available on web; fall back to sessionStorage on web only.
async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const authStorage = {
  async saveSession(token: string, user: AuthUser): Promise<void> {
    await Promise.all([
      setSecureItem(TOKEN_KEY, token),
      setSecureItem(USER_KEY, JSON.stringify(user)),
    ]);
  },
  async getToken(): Promise<string | null> {
    return getSecureItem(TOKEN_KEY);
  },
  async getUser(): Promise<AuthUser | null> {
    const raw = await getSecureItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },
  async clearSession(): Promise<void> {
    await Promise.all([deleteSecureItem(TOKEN_KEY), deleteSecureItem(USER_KEY)]);
  },
};

export const onboardingStorage = {
  async isCompleted(): Promise<boolean> {
    try {
      const value = await AsyncStorage.getItem(ONBOARDING_KEY);
      return value === 'true';
    } catch {
      return false;
    }
  },
  async markCompleted(): Promise<void> {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  },
};
