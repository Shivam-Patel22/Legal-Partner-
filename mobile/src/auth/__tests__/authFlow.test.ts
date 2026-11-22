import { describe, it, expect, beforeEach } from 'vitest';
import { secureAuthStorage } from '../secureStore';
import { signupSchema } from '../../shared/schemas';

describe('Auth Flow & Validation', () => {
  beforeEach(async () => {
    await secureAuthStorage.clearAllSession();
    await secureAuthStorage.setBiometricEnabled(false);
  });

  describe('Biometric Preference Storage', () => {
    it('defaults to disabled (false)', async () => {
      const enabled = await secureAuthStorage.isBiometricEnabled();
      expect(enabled).toBe(false);
    });

    it('enables and disables biometrics flag securely', async () => {
      await secureAuthStorage.setBiometricEnabled(true);
      expect(await secureAuthStorage.isBiometricEnabled()).toBe(true);

      await secureAuthStorage.setBiometricEnabled(false);
      expect(await secureAuthStorage.isBiometricEnabled()).toBe(false);
    });
  });

  describe('Signup Form Validation (Zod Schema)', () => {
    it('accepts valid signup access request payload', () => {
      const valid = {
        fullName: 'Alexander Wright',
        email: 'alexander.wright@freshfields-example.com',
        phone: '+44 20 7946 0912',
        position: 'Recruiter',
        password: 'SecurePassword123!',
      };

      const result = signupSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects password without required complexity', () => {
      const invalid = {
        fullName: 'Alexander Wright',
        email: 'alexander.wright@freshfields-example.com',
        phone: '+44 20 7946 0912',
        position: 'Recruiter',
        password: 'weakpassword', // missing uppercase, number, symbol
      };

      const result = signupSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((i) => i.path.includes('password'))).toBe(true);
      }
    });

    it('rejects invalid email formats', () => {
      const invalid = {
        fullName: 'Alexander Wright',
        email: 'not-an-email',
        phone: '+44 20 7946 0912',
        position: 'Recruiter',
        password: 'SecurePassword123!',
      };

      const result = signupSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });
});
