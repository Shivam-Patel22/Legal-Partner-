import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { hasPermission } from '../src/utils/permissions.js';
import { requirePermission } from '../src/middleware/auth.middleware.js';
import { emailSchema, passwordPolicySchema, maskEmail } from '../src/validators/auth.validator.js';

describe('RBAC permissions & requirePermission middleware', () => {
  it('grants SUPER_ADMIN override for any permission', () => {
    expect(hasPermission('SUPER_ADMIN', 'settings.manage')).toBe(true);
    expect(hasPermission('SUPER_ADMIN', 'custom.nonexistent')).toBe(true);
  });

  it('enforces role matrix strictly for non-admin roles', () => {
    expect(hasPermission('COMPLIANCE_OFFICER', 'conflicts.adjudicate')).toBe(true);
    expect(hasPermission('CANDIDATE', 'conflicts.adjudicate')).toBe(false);
    expect(hasPermission('FIRM_USER', 'users.delete')).toBe(false);
  });

  it('blocks unauthenticated requests with 401 and missing permissions with 403', () => {
    const nextUnauth = vi.fn() as unknown as NextFunction;
    requirePermission('users.read')({} as Request, {} as Response, nextUnauth);
    expect((nextUnauth as ReturnType<typeof vi.fn>).mock.calls[0][0].statusCode).toBe(401);

    const nextForbidden = vi.fn() as unknown as NextFunction;
    requirePermission('users.delete')(
      { user: { id: 'u1', email: 'c@test.local', role: 'CANDIDATE', fullName: 'Test' } } as Request,
      {} as Response,
      nextForbidden
    );
    expect((nextForbidden as ReturnType<typeof vi.fn>).mock.calls[0][0].statusCode).toBe(403);

    const nextAllowed = vi.fn() as unknown as NextFunction;
    requirePermission('profile.readOwn')(
      { user: { id: 'u1', email: 'c@test.local', role: 'CANDIDATE', fullName: 'Test' } } as Request,
      {} as Response,
      nextAllowed
    );
    expect((nextAllowed as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeUndefined();
  });
});

describe('Auth validators', () => {
  it('normalizes valid emails and rejects invalid ones', () => {
    expect(emailSchema.parse('  Partner@Firm.COM ')).toBe('partner@firm.com');
    expect(emailSchema.safeParse('not-an-email').success).toBe(false);
  });

  it('enforces strong password policy and denylist', () => {
    expect(passwordPolicySchema.safeParse('Short1!').success).toBe(false);
    expect(passwordPolicySchema.safeParse('Password123!').success).toBe(false);
    expect(passwordPolicySchema.safeParse('Str0ng!Lateral#2026').success).toBe(true);
  });

  it('masks emails without leaking local part', () => {
    expect(maskEmail('alice.smith@firm.com')).toBe('a***h@firm.com');
  });
});
