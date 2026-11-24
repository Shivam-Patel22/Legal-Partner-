import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient, registerUnauthorizedHandler } from '../client';
import { secureAuthStorage } from '../../auth/secureStore';

describe('ApiClient', () => {
  beforeEach(async () => {
    await secureAuthStorage.clearAllSession();
    vi.restoreAllMocks();
  });

  it('injects Bearer token and active scope into request headers', async () => {
    await secureAuthStorage.saveToken('mock_bearer_token');
    await secureAuthStorage.saveActiveScope('COMPLIANCE_OFFICER');

    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: { status: 'healthy' } }),
    } as any);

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

    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: false, error: { code: 'UNAUTHORIZED' } }),
    } as any);

    const res = await apiClient('/auth/me');

    expect(onUnauthorized).toHaveBeenCalled();
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('UNAUTHORIZED');
  });

  it('returns clean normalized error object on network failure without throwing', async () => {
    vi.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('Network connection failed'));

    const res = await apiClient('/mandates');

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('NETWORK_ERROR');
    expect(res.error?.message).toContain('Unable to connect to the server');
    expect(res.error?.details).toBeDefined();
  });
});
