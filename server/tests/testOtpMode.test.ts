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

  it('never activates in production without explicit ALLOW_TEMP_PROD_TEST_OTP=true', () => {
    const prevAllow = process.env.ALLOW_TEMP_PROD_TEST_OTP;
    delete process.env.ALLOW_TEMP_PROD_TEST_OTP;

    process.env.NODE_ENV = 'production';
    expect(isTestOtpEnabled()).toBe(false);
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBeNull();

    // When explicitly opted in on production, ONLY the 4 allowlisted accounts work
    process.env.ALLOW_TEMP_PROD_TEST_OTP = 'true';
    expect(isTestOtpEnabled()).toBe(true);
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBe('123456');
    expect(getTestOtpForEmail('real.customer@mylegalteam.cv')).toBeNull();

    if (prevAllow === undefined) delete process.env.ALLOW_TEMP_PROD_TEST_OTP;
    else process.env.ALLOW_TEMP_PROD_TEST_OTP = prevAllow;

    process.env.NODE_ENV = 'test';
    process.env.TEST_OTP_ENABLED = 'false';
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBeNull();

    process.env.TEST_OTP_ENABLED = 'true';
    process.env.TEST_OTP_CODE = 'abc';
    expect(getTestOtpForEmail('test.starter@mylegalteam.cv')).toBeNull();
  });
});
