import { describe, expect, it } from 'vitest';
import type { Request } from 'express';
import {
  NATIVE_TOKEN_HASH_PREFIX,
  TRUSTED_DEVICE_TTL_MS,
  hashNativeTrustedDeviceToken,
  hashTrustedDeviceToken,
  isMobileClientRequest,
} from '../src/services/trustedDevice.service.js';

function mockReq(headers: Record<string, string | undefined>): Request {
  return {
    get: (name: string) => headers[name.toLowerCase()],
  } as unknown as Request;
}

describe('Native Trusted-Device Service Helpers (DB-independent)', () => {
  it('enforces an exact 24-hour TTL window', () => {
    expect(TRUSTED_DEVICE_TTL_MS).toBe(24 * 60 * 60 * 1000);
  });

  it('strictly separates browser and native token hashes', () => {
    const raw = 'a'.repeat(43);
    const webHash = hashTrustedDeviceToken(raw);
    const mobileHash = hashNativeTrustedDeviceToken(raw);

    expect(mobileHash.startsWith(NATIVE_TOKEN_HASH_PREFIX)).toBe(true);
    expect(mobileHash).toBe(`${NATIVE_TOKEN_HASH_PREFIX}${webHash}`);
    expect(mobileHash).not.toBe(webHash);
  });

  it('detects X-Client-Platform: mobile safely', () => {
    expect(isMobileClientRequest(mockReq({ 'x-client-platform': 'mobile' }))).toBe(true);
    expect(isMobileClientRequest(mockReq({ 'x-client-platform': ' Mobile ' }))).toBe(true);
    expect(isMobileClientRequest(mockReq({ 'x-client-platform': 'web' }))).toBe(false);
    expect(isMobileClientRequest(mockReq({}))).toBe(false);
  });
});
