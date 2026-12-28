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

import { apiClient, extractList, registerSessionExpiredHandler } from '../services/api/apiClient';
import { authService } from '../services/auth/authService';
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

  it('sends exact website-compatible login payload and preserves 401 INVALID_CREDENTIALS', async () => {
    const onExpired = vi.fn();
    registerSessionExpiredHandler(onExpired);

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
        }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      )
    );

    const res = await authService.login('  User@Firm.com ', 'SecretPass1!');
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('INVALID_CREDENTIALS');
    expect(onExpired).not.toHaveBeenCalled();

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/auth\/login$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'user@firm.com',
      password: 'SecretPass1!',
    });
  });

  it('calls /auth/register for signup parity with website', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { otpRequired: true } }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })
    );

    await authService.signup({
      fullName: 'Jane Doe',
      email: 'jane@firm.com',
      password: 'StrongPassword1!',
      role: 'CUSTOMER',
    });

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/auth\/register$/);
  });

  it('maps 429 rate-limit and 500 server errors cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Too Many Requests', { status: 429, headers: { 'content-type': 'text/plain' } })
    );
    const rateRes = await apiClient('/auth/login', { skipAuth: true });
    expect(rateRes.success).toBe(false);
    expect(rateRes.error?.code).toBe('HTTP_429');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('<html>500</html>', { status: 500, headers: { 'content-type': 'text/html' } })
    );
    const errRes = await apiClient('/auth/login', { skipAuth: true });
    expect(errRes.success).toBe(false);
    expect(errRes.error?.message).toContain('server encountered an error');
  });

  it('extracts paginated items and direct arrays via extractList', () => {
    expect(extractList({ items: [{ _id: 's1' }], total: 1, page: 1 })).toEqual([{ _id: 's1' }]);
    expect(extractList([{ _id: 'j1' }])).toEqual([{ _id: 'j1' }]);
    expect(extractList(null)).toEqual([]);
  });
});
