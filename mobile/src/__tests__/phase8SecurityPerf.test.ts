import { describe, expect, it } from 'vitest';
import { shouldAllowCleartextTraffic } from '../../app.config';
import { QUERY_STALE_TIMES, shouldRetryQuery } from '../api/queryClient';

describe('Phase 8 — Security, HTTPS Override Guard & Query Cache Policy', () => {
  it('blocks cleartext HTTP in preview and production even when EXPO_PUBLIC_ALLOW_CLEARTEXT=true', () => {
    expect(
      shouldAllowCleartextTraffic({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_ALLOW_CLEARTEXT: 'true' })
    ).toBe(false);
    expect(
      shouldAllowCleartextTraffic({ EAS_BUILD_PROFILE: 'preview', EXPO_PUBLIC_ALLOW_CLEARTEXT: 'true' })
    ).toBe(false);
    expect(shouldAllowCleartextTraffic({ EAS_BUILD_PROFILE: 'production' })).toBe(false);
    expect(shouldAllowCleartextTraffic({ EAS_BUILD_PROFILE: 'preview' })).toBe(false);
    expect(shouldAllowCleartextTraffic({})).toBe(false);
    expect(shouldAllowCleartextTraffic({ EAS_BUILD_PROFILE: 'development' })).toBe(true);
    expect(shouldAllowCleartextTraffic({ EXPO_PUBLIC_ALLOW_CLEARTEXT: 'true' })).toBe(true);
  });

  it('defines tiered cache stale times and refuses retrying auth/forbidden/not-found errors', () => {
    expect(QUERY_STALE_TIMES.PUBLIC_CMS).toBeGreaterThan(QUERY_STALE_TIMES.DASHBOARD);
    expect(QUERY_STALE_TIMES.DASHBOARD).toBeGreaterThan(QUERY_STALE_TIMES.SENSITIVE);

    expect(shouldRetryQuery(0, new Error('HTTP 401 Unauthorized'))).toBe(false);
    expect(shouldRetryQuery(0, new Error('HTTP 403 Forbidden'))).toBe(false);
    expect(shouldRetryQuery(0, new Error('HTTP 404 Not Found'))).toBe(false);
    expect(shouldRetryQuery(0, new Error('Session expired'))).toBe(false);
    expect(shouldRetryQuery(0, new Error('Network error'))).toBe(true);
    expect(shouldRetryQuery(1, new Error('Network error'))).toBe(false);
  });
});
