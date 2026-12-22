import { describe, it, expect } from 'vitest';
import {
  TRUSTED_DEVICE_COOKIE,
  TRUSTED_DEVICE_TTL_MS,
  getTrustedDeviceCookieOptions,
  hashTrustedDeviceToken,
} from '../src/services/trustedDevice.service.js';

describe('24-Hour Trusted Device OTP Verification', () => {
  it('uses an exact 24-hour TTL and secure cookie options', () => {
    expect(TRUSTED_DEVICE_COOKIE).toBe('lp_trusted_device');
    expect(TRUSTED_DEVICE_TTL_MS).toBe(24 * 60 * 60 * 1000);

    const opts = getTrustedDeviceCookieOptions();
    expect(opts.httpOnly).toBe(true);
    expect(opts.path).toBe('/');
    expect(opts.maxAge).toBe(24 * 60 * 60 * 1000);
  });

  it('deterministically hashes trusted-device tokens with SHA-256 without storing plaintext', () => {
    const raw = 'example-secure-random-token-value-123456';
    const hash1 = hashTrustedDeviceToken(raw);
    const hash2 = hashTrustedDeviceToken(raw);
    const other = hashTrustedDeviceToken('different-token-value-123456');

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(raw);
    expect(hash1).not.toBe(other);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
  });
});
