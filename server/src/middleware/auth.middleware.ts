import { Request, Response, NextFunction } from 'express';
import { verifySessionToken } from '../utils/token.js';
import { AppError } from './errorHandler.js';
import { UserRole } from '../models/user.model.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  fullName: string;
  firmId?: string;
  candidateId?: string;
  candidateRef?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      activeRole?: UserRole;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.lp_session as string | undefined;
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : undefined;

  if (!cookieToken && !headerToken) {
    return next(new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED'));
  }

  // Prefer explicit Authorization header when valid; fall back to httpOnly cookie so a stale cookie never shadows a fresh Bearer token
  const payload =
    (headerToken ? verifySessionToken(headerToken) : null) ||
    (cookieToken ? verifySessionToken(cookieToken) : null);

  if (!payload) {
    return next(new AppError('Invalid or expired session. Please log in again.', 401, 'SESSION_EXPIRED'));
  }

  req.user = {
    id: payload.sub,
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
    firmId: payload.firmId,
  };

  next();
}

export function requireRole(...allowedRoles: (string | string[])[]) {
  const flatRoles = allowedRoles.flat();
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }

    // SUPER_ADMIN has global overriding privilege across all roles unless explicitly restricted
    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }

    if (!flatRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied for role '${req.user.role}'. Required: ${flatRoles.join(', ')}`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  return requireRole('SUPER_ADMIN', 'PLATFORM_ADMIN')(req, res, next);
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  return requireRole('SUPER_ADMIN')(req, res, next);
}
