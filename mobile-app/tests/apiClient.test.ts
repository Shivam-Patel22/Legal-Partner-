import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockStore = new Map<string, string>();

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

vi.mock('expo-constants', () => ({
  default: { expoConfig: {} },
}));

vi.mock('expo-secure-store', () => ({
  setItemAsync: vi.fn(async (k: string, v: string) => {
    mockStore.set(k, v);
  }),
  getItemAsync: vi.fn(async (k: string) => mockStore.get(k) ?? null),
  deleteItemAsync: vi.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (k: string) => mockStore.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      mockStore.set(k, v);
    }),
  },
}));

import { apiClient, registerSessionExpiredHandler } from '../services/api/apiClient';
import { authStorage } from '../services/storage/secureStorage';

describe('apiClient', () => {
  beforeEach(() => {
    mockStore.clear();
    vi.restoreAllMocks();
  });

  it('attaches Bearer token from SecureStore and returns parsed data', async () => {
    await authStorage.saveSession('jwt-secret-token', {
      id: 'u1',
      email: 'a@b.com',
      fullName: 'Alice',
      role: 'CUSTOMER',
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: [{ _id: '1' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    const res = await apiClient<Array<{ _id: string }>>('/bookings/my');
    expect(res.success).toBe(true);
    expect(res.data).toEqual([{ _id: '1' }]);
    const init = fetchSpy.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-secret-token');
  });

  it('clears session and invokes session-expired handler on 401', async () => {
    await authStorage.saveSession('expired-token', {
      id: 'u1',
      email: 'a@b.com',
      fullName: 'Alice',
      role: 'CUSTOMER',
    });
    const onExpired = vi.fn();
    registerSessionExpiredHandler(onExpired);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { code: 'SESSION_EXPIRED', message: 'Expired' } }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      )
    );

    const res = await apiClient('/auth/me');
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('SESSION_EXPIRED');
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(await authStorage.getToken()).toBeNull();
  });

  it('normalizes network failures without throwing', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));
    const res = await apiClient('/services', { skipAuth: true });
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('NETWORK_ERROR');
  });
});
