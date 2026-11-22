import { describe, it, expect } from 'vitest';
import { loginSchema, signupSchema } from '../schemas';

describe('Validation Schemas', () => {
  describe('loginSchema', () => {
    it('validates correct email and password', () => {
      const valid = loginSchema.safeParse({
        email: 'recruiter@legalpartner.com',
        password: 'SecurePassword123!',
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid email formats', () => {
      const invalid = loginSchema.safeParse({
        email: 'not-an-email',
        password: 'SecurePassword123!',
      });
      expect(invalid.success).toBe(false);
    });

    it('rejects empty passwords', () => {
      const invalid = loginSchema.safeParse({
        email: 'recruiter@legalpartner.com',
        password: '',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('signupSchema', () => {
    const validPayload = {
      fullName: 'Eleanor Vance',
      position: 'Recruiter',
      phone: '+44 20 7946 0912',
      email: 'eleanor@searchfirm.com',
      password: 'StrongPassword123!',
      website: '',
    };

    it('validates a correct access request', () => {
      const res = signupSchema.safeParse(validPayload);
      expect(res.success).toBe(true);
    });

    it('rejects common denylisted passwords', () => {
      const res = signupSchema.safeParse({
        ...validPayload,
        password: 'password123!',
      });
      expect(res.success).toBe(false);
    });

    it('rejects passwords under 10 characters', () => {
      const res = signupSchema.safeParse({
        ...validPayload,
        password: 'Short1!',
      });
      expect(res.success).toBe(false);
    });

    it('rejects invalid phone numbers with under 10 digits', () => {
      const res = signupSchema.safeParse({
        ...validPayload,
        phone: '12345',
      });
      expect(res.success).toBe(false);
    });
  });
});
