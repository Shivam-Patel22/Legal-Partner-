import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../models/user.model.js';

export const VALID_PLATFORM_ROLES: readonly UserRole[] = [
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
] as const;

export function activeRoleMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    return next();
  }

  const isAdmin = req.user.role === 'SUPER_ADMIN' || req.user.role === 'PLATFORM_ADMIN';

  // Non-admins: ignore header and query completely, set req.activeRole = req.user.role
  if (!isAdmin) {
    req.activeRole = req.user.role as UserRole;
    res.setHeader('X-Effective-Role', req.activeRole || req.user.role);
    return next();
  }

  // Admins: check header first, then query parameter
  const headerVal = req.headers['x-active-role'];
  const queryVal = req.query.viewAs;

  const candidate =
    typeof headerVal === 'string' && headerVal.trim() !== ''
      ? headerVal.trim()
      : typeof queryVal === 'string' && queryVal.trim() !== ''
      ? queryVal.trim()
      : undefined;

  if (candidate) {
    if (!VALID_PLATFORM_ROLES.includes(candidate as UserRole)) {
      res.status(400).json({
        success: false,
        error: {
          message: `Invalid role scope '${candidate}'. Allowed roles: ${VALID_PLATFORM_ROLES.join(', ')}`,
          code: 'INVALID_ROLE_SCOPE',
        },
      });
      return;
    }
    req.activeRole = candidate as UserRole;
  } else {
    req.activeRole = req.user.role as UserRole;
  }

  res.setHeader('X-Effective-Role', req.activeRole || req.user.role);
  next();
}
