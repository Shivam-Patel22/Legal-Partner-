import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Constants from 'expo-constants';
import { apiClient, getApiBaseUrl, registerUnauthorizedHandler } from '../client';
import { secureAuthStorage } from '../../auth/secureStore';

describe('ApiClient', () => {
  const originalEnvUrl = process.env.EXPO_PUBLIC_API_URL;
  const originalHostUri = Constants.expoConfig?.hostUri;

  beforeEach(async () => {
    await secureAuthStorage.clearAllSession();
    delete process.env.EXPO_PUBLIC_API_URL;
    if (Constants.expoConfig) {
      Constants.expoConfig.hostUri = originalHostUri;
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  afterEach(() => {
    if (originalEnvUrl !== undefined) {
      process.env.EXPO_PUBLIC_API_URL = originalEnvUrl;
    } else {
      delete process.env.EXPO_PUBLIC_API_URL;
    }
    if (Constants.expoConfig) {
      Constants.expoConfig.hostUri = originalHostUri;
    }
  });

  it('injects Bearer token and active scope into request headers', async () => {
    await secureAuthStorage.saveToken('mock_bearer_token');
    await secureAuthStorage.saveActiveScope('COMPLIANCE_OFFICER');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: { status: 'healthy' } }),
    } as Response);

    const res = await apiClient<{ status: string }>('/health');

    expect(fetchSpy).toHaveBeenCalled();
    const callHeaders = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(callHeaders['Authorization']).toBe('Bearer mock_bearer_token');
    expect(callHeaders['X-Active-Role']).toBe('COMPLIANCE_OFFICER');
    expect(res.success).toBe(true);
    expect(res.data).toEqual({ status: 'healthy' });
  });

  it('triggers unauthorized callback on HTTP 401 response', async () => {
    const onUnauthorized = vi.fn();
    registerUnauthorizedHandler(onUnauthorized);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: false, error: { code: 'UNAUTHORIZED' } }),
    } as Response);

    const res = await apiClient('/auth/me');

    expect(onUnauthorized).toHaveBeenCalled();
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('UNAUTHORIZED');
  });

  it('returns clean normalized error object on network failure without throwing', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network connection failed'));

    const res = await apiClient('/mandates');

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('NETWORK_ERROR');
    expect(res.error?.message).toContain('Unable to connect to the server');
    expect(res.error?.details).toBeDefined();
  });

  it('classifies internal abort timeout as TIMEOUT without retrying Expo fetch cancellation', async () => {
    vi.useFakeTimers();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((_url: RequestInfo | URL, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new Error('fetch failed: Fetch request has been canceled'));
        });
      });
    });

    const promise = apiClient('/workspace/dashboard', { timeoutMs: 100, retries: 1 });
    await vi.advanceTimersByTimeAsync(150);
    const res = await promise;

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('TIMEOUT');
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toContain('Request timed out');
  });

  it('classifies external AbortSignal cancellation as REQUEST_CANCELED without warning', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const external = new AbortController();

    vi.spyOn(globalThis, 'fetch').mockImplementation((_url: RequestInfo | URL, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new Error('fetch failed: Fetch request has been canceled'));
        });
      });
    });

    const promise = apiClient('/admin/candidates', { signal: external.signal });
    await Promise.resolve();
    external.abort();
    const res = await promise;

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('REQUEST_CANCELED');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('resolves base URL cleanly for explicit LAN/HTTPS env, Expo Go LAN hostUri, and ignores tunnel hosts', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.7:5000/api/v1/';
    if (Constants.expoConfig) Constants.expoConfig.hostUri = 'abc-8081.exp.direct';
    expect(getApiBaseUrl()).toBe('http://192.168.1.7:5000/api/v1');

    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:5000/api/v1';
    if (Constants.expoConfig) Constants.expoConfig.hostUri = '192.168.1.42:8081';
    expect(getApiBaseUrl()).toBe('http://192.168.1.42:5000/api/v1');

    process.env.EXPO_PUBLIC_API_URL = 'https://api.legalpartner.com/api/v1/';
    expect(getApiBaseUrl()).toBe('https://api.legalpartner.com/api/v1');
  });
});
