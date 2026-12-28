import { describe, it, expect, vi, beforeEach } from 'vitest';

const secureMap = new Map<string, string>();
const asyncMap = new Map<string, string>();

vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

vi.mock('expo-secure-store', () => ({
  setItemAsync: vi.fn(async (k: string, v: string) => {
    secureMap.set(k, v);
  }),
  getItemAsync: vi.fn(async (k: string) => secureMap.get(k) ?? null),
  deleteItemAsync: vi.fn(async (k: string) => {
    secureMap.delete(k);
  }),
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (k: string) => asyncMap.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      asyncMap.set(k, v);
    }),
  },
}));

import { authStorage, onboardingStorage } from '../services/storage/secureStorage';
import { ENDPOINTS } from '../services/api/endpoints';

describe('storage & onboarding lifecycle', () => {
  beforeEach(() => {
    secureMap.clear();
    asyncMap.clear();
  });

  it('preserves onboarding completion when auth session is cleared on logout', async () => {
    await onboardingStorage.markCompleted();
    await authStorage.saveSession('token-123', {
      id: 'u1',
      email: 'counsel@firm.com',
      fullName: 'Counsel',
      role: 'PROVIDER',
    });

    await authStorage.clearSession();

    expect(await authStorage.getToken()).toBeNull();
    expect(await onboardingStorage.isCompleted()).toBe(true);
  });

  it('exposes expected backend v1 endpoint contracts', () => {
    expect(ENDPOINTS.LOGIN).toBe('/auth/login');
    expect(ENDPOINTS.VERIFY_OTP).toBe('/auth/verify-otp');
    expect(ENDPOINTS.BOOKINGS_MY).toBe('/bookings/my');
    expect(ENDPOINTS.MANDATES).toBe('/mandates');
  });
});
