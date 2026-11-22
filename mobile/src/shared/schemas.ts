// @mirror: server/src/routes/auth.routes.ts, interview.routes.ts, admin.routes.ts
import { z } from 'zod';

export const POSITION_LABEL_MAP: Record<string, string> = {
  'Recruiter': 'RECRUITER',
  'Senior Consultant': 'SENIOR_CONSULTANT',
  'Consultant': 'CONSULTANT',
  'Research Analyst': 'RESEARCH_ANALYST',
  'Account Manager': 'ACCOUNT_MANAGER',
  'Firm Hiring Committee Member': 'FIRM_USER',
  'Candidate': 'CANDIDATE',
  'Compliance and Ethics Officer': 'COMPLIANCE_OFFICER',
};

export const COMMON_PASSWORDS_DENYLIST = new Set([
  'password123!',
  'password1234!',
  'admin123456!',
  'welcome123!',
  'qwerty12345!',
  'letmein1234!',
  'legalpartner123!',
]);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must not exceed 80 characters')
    .regex(/^[a-zA-Z\s'.-]+$/, 'Name may only contain letters, spaces, apostrophes, hyphens, and dots'),
  position: z.string().refine((val) => val in POSITION_LABEL_MAP, {
    message: 'Please select a valid platform position',
  }),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => /^\+?[0-9]{10,15}$/.test(val), {
      message: 'Phone number must be between 10 and 15 digits',
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Invalid email address')
    .max(254, 'Email must not exceed 254 characters'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters long')
    .refine((val) => /[a-z]/.test(val), 'Must contain at least one lowercase letter')
    .refine((val) => /[A-Z]/.test(val), 'Must contain at least one uppercase letter')
    .refine((val) => /[0-9]/.test(val), 'Must contain at least one digit')
    .refine((val) => /[^A-Za-z0-9]/.test(val), 'Must contain at least one special character')
    .refine(
      (val) => !COMMON_PASSWORDS_DENYLIST.has(val.toLowerCase()),
      'Password is too common; please choose a stronger passphrase'
    ),
  website: z.string().optional(), // Honeypot field
});

export type SignupInput = z.infer<typeof signupSchema>;

export const activeRoleSchema = z.object({
  role: z.enum([
    'SUPER_ADMIN',
    'PLATFORM_ADMIN',
    'RECRUITER',
    'SENIOR_CONSULTANT',
    'CONSULTANT',
    'RESEARCH_ANALYST',
    'ACCOUNT_MANAGER',
    'FIRM_USER',
    'CANDIDATE',
    'COMPLIANCE_OFFICER',
  ]),
});
