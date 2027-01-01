import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, registerUnauthorizedHandler } from '../client';
import { secureAuthStorage } from '../../auth/secureStore';

describe('ApiClient Authentication & skipAuth Regression Tests (Phase 9.3.4.1)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.spyOn(secureAuthStorage, 'getToken').mockResolvedValue('stale-token-123');
    vi.spyOn(secureAuthStorage, 'getActiveScope').mockResolvedValue('SUPER_ADMIN');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
    registerUnauthorizedHandler(() => {});
  });

  it('does NOT call unauthorizedHandler and preserves backend JSON error on skipAuth 401', async () => {
    const onUnauthorized = vi.fn();
    registerUnauthorizedHandler(onUnauthorized);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.',
          },
        }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      )
    ) as typeof fetch;

    const res = await apiClient.post(
      '/auth/login',
      { email: 'user@example.com', password: 'wrong' },
      { skipAuth: true }
    );

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('INVALID_CREDENTIALS');
    expect(res.error?.message).toBe('Invalid email or password.');
  });

  it('does NOT attach stale Authorization or X-Active-Role headers when skipAuth is true', async () => {
    let capturedHeaders: Record<string, string> = {};
    globalThis.fetch = vi.fn().mockImplementation(async (_url, init) => {
      capturedHeaders = (init?.headers || {}) as Record<string, string>;
      return new Response(JSON.stringify({ success: true, data: { otpRequired: true } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;

    await apiClient.post('/auth/login', { email: 'a@b.com', password: 'pw' }, { skipAuth: true });

    expect(capturedHeaders['Authorization']).toBeUndefined();
    expect(capturedHeaders['X-Active-Role']).toBeUndefined();
  });

  it('DOES call unauthorizedHandler and sends auth headers on authenticated 401', async () => {
    const onUnauthorized = vi.fn();
    registerUnauthorizedHandler(onUnauthorized);

    let capturedHeaders: Record<string, string> = {};
    globalThis.fetch = vi.fn().mockImplementation(async (_url, init) => {
      capturedHeaders = (init?.headers || {}) as Record<string, string>;
      return new Response(
        JSON.stringify({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Token expired' },
        }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    const res = await apiClient.get('/bookings/my');

    expect(capturedHeaders['Authorization']).toBe('Bearer stale-token-123');
    expect(capturedHeaders['X-Active-Role']).toBe('SUPER_ADMIN');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('UNAUTHORIZED');
  });
});
