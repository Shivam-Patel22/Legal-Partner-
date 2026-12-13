import { z } from 'zod';
import { env } from '../config/env.js';
import { POSITION_LABEL_MAP } from '../models/accessRequest.model.js';

export const COMMON_PASSWORDS_DENYLIST = new Set([
  'password123!',
  'password1234!',
  'admin123456!',
  'welcome123!',
  'qwerty12345!',
  'letmein1234!',
  'legalpartner123!',
]);

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const maskedLocal = local.length > 2 ? `${local[0]}***${local[local.length - 1]}` : '***';
  return `${maskedLocal}@${domain}`;
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Invalid email address')
  .max(254, 'Email must not exceed 254 characters');

export const passwordPolicySchema = z
  .string()
  .min(10, 'Password must be at least 10 characters long')
  .refine((val) => /[a-z]/.test(val), 'Password must contain at least one lowercase letter')
  .refine((val) => /[A-Z]/.test(val), 'Password must contain at least one uppercase letter')
  .refine((val) => /[0-9]/.test(val), 'Password must contain at least one digit')
  .refine((val) => /[^A-Za-z0-9]/.test(val), 'Password must contain at least one symbol')
  .refine(
    (val) => {
      const lower = val.toLowerCase();
      if (COMMON_PASSWORDS_DENYLIST.has(lower)) return false;
      if (env.DEMO_ACCOUNT_PASSWORD && val === env.DEMO_ACCOUNT_PASSWORD) return false;
      return true;
    },
    { message: 'Password is too common or matches a reserved demo credential' }
  );

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must not exceed 80 characters')
    .regex(/^[a-zA-Z\s'.-]+$/, 'Full name may only contain letters, spaces, apostrophes, hyphens, and dots'),
  position: z.string().refine((val) => val in POSITION_LABEL_MAP, {
    message: 'Invalid position selected',
  }),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => /^\+?[0-9]{10,15}$/.test(val), {
      message: 'Phone number must be between 10 and 15 digits',
    }),
  email: emailSchema,
  password: passwordPolicySchema,
  website: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});
