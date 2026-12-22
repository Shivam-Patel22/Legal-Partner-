import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  TEST_OTP_ALLOWLIST,
  getTestOtpForEmail,
  isTestOtpEnabled,
} from '../src/services/emailOtp.service.js';

describe('Staging-only Test OTP Mode', () => {
  const originalEnv = process.env.NODE_ENV;
  const originalEnabled = process.env.TEST_OTP_ENABLED;
  const originalCode = process.env.TEST_OTP_CODE;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    process.env.TEST_OTP_ENABLED = 'true';
    process.env.TEST_OTP_CODE = '123456';
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    if (originalEnabled === undefined) delete process.env.TEST_OTP_ENABLED;
    else process.env.TEST_OTP_ENABLED = originalEnabled;
    if (originalCode === undefined) delete process.env.TEST_OTP_CODE;
    else process.env.TEST_OTP_CODE = originalCode;
  });

  it('allows only the four explicitly allowlisted subscription test accounts', () => {
    expect(TEST_OTP_ALLOWLIST.size).toBe(4);
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBe('123456');
    expect(getTestOtpForEmail('test.professional@mylegalteam.cv')).toBe('123456');
    expect(getTestOtpForEmail('test.firm@mylegalteam.cv')).toBe('123456');
    expect(getTestOtpForEmail('test.enterprise@mylegalteam.cv')).toBe('123456');
    expect(getTestOtpForEmail('ordinary.user@mylegalteam.cv')).toBeNull();
    expect(getTestOtpForEmail('admin@mylegalteam.cv')).toBeNull();
  });

  it('never activates in production or when disabled or invalid code format', () => {
    process.env.NODE_ENV = 'production';
    expect(isTestOtpEnabled()).toBe(false);
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBeNull();

    process.env.NODE_ENV = 'test';
    process.env.TEST_OTP_ENABLED = 'false';
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBeNull();

    process.env.TEST_OTP_ENABLED = 'true';
    process.env.TEST_OTP_CODE = 'abc';
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBeNull();
  });
});
