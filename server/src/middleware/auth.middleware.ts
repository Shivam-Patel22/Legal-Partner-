import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { verifySessionToken } from '../utils/token.js';
import { AppError } from './errorHandler.js';
import { UserModel, UserRole } from '../models/user.model.js';
import { hasPermission } from '../utils/permissions.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  fullName: string;
  companyId?: string;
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

interface CachedAuthUser {
  isActive: boolean;
  isSuspended?: boolean;
  role: string;
  companyId?: mongoose.Types.ObjectId | string | null;
  tokenVersion?: number;
  expiresAt: number;
}

const AUTH_USER_CACHE_TTL_MS = 10_000;
const AUTH_USER_CACHE_MAX = 500;
const authUserCache = new Map<string, CachedAuthUser>();

export function invalidateAuthCache(userId?: string): void {
  if (userId) {
    authUserCache.delete(userId);
  } else {
    authUserCache.clear();
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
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

  let effectiveRole = payload.role;
  let companyId = (payload as { companyId?: string }).companyId;
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(payload.sub)) {
    try {
      const now = Date.now();
      let dbUser: CachedAuthUser | null = null;
      const cached = authUserCache.get(payload.sub);
      if (cached && cached.expiresAt > now) {
        dbUser = cached;
      } else {
        const fetched = await UserModel.findById(payload.sub)
          .select('isActive isSuspended role companyId tokenVersion')
          .lean();
        if (fetched) {
          dbUser = {
            isActive: Boolean(fetched.isActive),
            isSuspended: Boolean(fetched.isSuspended),
            role: fetched.role,
            companyId: fetched.companyId ? String(fetched.companyId) : null,
            tokenVersion: fetched.tokenVersion ?? 0,
            expiresAt: now + AUTH_USER_CACHE_TTL_MS,
          };
          if (authUserCache.size >= AUTH_USER_CACHE_MAX) {
            const firstKey = authUserCache.keys().next().value;
            if (firstKey) authUserCache.delete(firstKey);
          }
          authUserCache.set(payload.sub, dbUser);
        }
      }
      if (dbUser) {
        if (!dbUser.isActive || dbUser.isSuspended) {
          return next(
            new AppError(
              'Your account is inactive or pending approval. Please contact platform administration.',
              403,
              'ACCOUNT_INACTIVE'
            )
          );
        }
        if (typeof payload.tv === 'number' && payload.tv !== (dbUser.tokenVersion ?? 0)) {
          return next(new AppError('Session has been revoked. Please log in again.', 401, 'SESSION_EXPIRED'));
        }
        effectiveRole = dbUser.role;
        if (dbUser.companyId) {
          companyId = String(dbUser.companyId);
        }
      }
    } catch {
      // Preserve token-verified flow if transient DB lookup fails
    }
  }

  req.user = {
    id: payload.sub,
    email: payload.email,
    role: effectiveRole,
    fullName: payload.fullName,
    companyId,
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

/**
 * Centralized permission-based access control backed by ROLE_PERMISSIONS_MATRIX.
 * Passes if the authenticated user's role grants at least one of the required permissions.
 */
export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }

    const effectiveRole = req.activeRole || req.user.role;
    const allowed = requiredPermissions.some((perm) => hasPermission(effectiveRole, perm));
    if (!allowed) {
      return next(
        new AppError(
          `Access denied for role '${effectiveRole}'. Missing permission: ${requiredPermissions.join(' or ')}`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
}
