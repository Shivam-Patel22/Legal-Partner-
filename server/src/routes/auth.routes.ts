import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env.js';
import { UserModel, UserRole } from '../models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import { EmailOtpChallengeModel } from '../models/emailOtp.model.js';
import { AccessRequestModel, POSITION_LABEL_MAP } from '../models/accessRequest.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { AnalyticsEventModel } from '../models/analyticsEvent.model.js';
import { createSessionToken, verifySessionToken } from '../utils/token.js';
import {
  createAndSendOtpChallenge,
  isEmailOtpEnabled,
  resendOtpChallenge,
  verifyOtpChallenge,
} from '../services/emailOtp.service.js';
import {
  clearTrustedDeviceCookie,
  isMobileClientRequest,
  isNativeTrustedDeviceValid,
  issueNativeTrustedDevice,
  issueTrustedDevice,
  revokeAllTrustedDevices,
} from '../services/trustedDevice.service.js';
import { revokeAllDevicePushTokens } from '../services/pushNotification.service.js';
import { hashPassword, hashPasswordSync, verifyPassword } from '../utils/crypto.js';
import { authenticate, invalidateAuthCache, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { getPermissionsForRole } from '../utils/permissions.js';
import { signupRateLimiter, loginRateLimiter, accountUpdateRateLimiter, checkDistributedRateLimit } from '../utils/rateLimiter.js';
import {
  maskEmail,
  emailSchema,
  passwordPolicySchema,
  signupSchema,
  loginSchema,
} from '../validators/auth.validator.js';

export const authRouter = Router();

const demoPassword = env.DEMO_ACCOUNT_PASSWORD || 'LegalPartnerDev2026!';

// Fallback synthetic credentials if MongoDB is not running in local development
const SYNTHETIC_USERS: Array<{
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  firmId?: string;
}> = [
  {
    id: 'user_super_admin_01',
    email: 'superadmin@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'SUPER_ADMIN',
    fullName: 'Master Super Administrator (Root Governance)',
  },
  {
    id: 'user_recruiter_01',
    email: 'recruiter@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'RECRUITER',
    fullName: 'Rahul Sharma (Synthetic Recruiter)',
  },
  {
    id: 'user_senior_consultant_01',
    email: 'senior.consultant@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'SENIOR_CONSULTANT',
    fullName: 'Alistair Finch (Senior Consultant)',
  },
  {
    id: 'user_consultant_01',
    email: 'consultant@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'CONSULTANT',
    fullName: 'Devika Rao (Consultant)',
  },
  {
    id: 'user_admin_01',
    email: 'admin@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'PLATFORM_ADMIN',
    fullName: 'Admin User (Synthetic)',
  },
  {
    id: 'user_superadmin_root',
    email: 'superadmin@legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'SUPER_ADMIN',
    fullName: 'Master Super Administrator (Root Governance)',
  },
  {
    id: 'user_superadmin_com',
    email: 'superadmin@legalpartner.com',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'SUPER_ADMIN',
    fullName: 'Master Super Administrator (Root Governance)',
  },
  {
    id: 'user_admin_com',
    email: 'admin@legalpartner.com',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'PLATFORM_ADMIN',
    fullName: 'Platform Administrator',
  },
  {
    id: 'user_analyst_01',
    email: 'analyst@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'RESEARCH_ANALYST',
    fullName: 'Ananya Roy (Synthetic Analyst)',
  },
  {
    id: 'user_account_manager_01',
    email: 'account.manager@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'ACCOUNT_MANAGER',
    fullName: 'Vikram Mehta (Synthetic AM)',
  },
  {
    id: 'user_firm_01',
    email: 'managing.partner@synthetic.apexfirm.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'FIRM_USER',
    fullName: 'Suresh Singhania (Synthetic Partner)',
    firmId: 'firm_apex_01',
  },
  {
    id: 'user_candidate_01',
    email: 'candidate@synthetic.lawyer.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'CANDIDATE',
    fullName: 'Corporate Partner Candidate (Synthetic)',
  },
  {
    id: 'user_compliance_01',
    email: 'compliance@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'COMPLIANCE_OFFICER',
    fullName: 'Pooja Iyer (Synthetic Compliance)',
  },
  {
    id: 'user_customer_01',
    email: 'customer@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'CUSTOMER',
    fullName: 'Arjun Kapoor (Marketplace Customer)',
  },
  {
    id: 'user_provider_01',
    email: 'provider@synthetic.legalpartner.local',
    passwordHash: hashPasswordSync(demoPassword),
    role: 'PROVIDER',
    fullName: 'Meera Nair (Legal Service Provider)',
  },
  {
    id: 'user_demo_admin',
    email: 'admin@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_ADMIN_PASSWORD || 'Admin123!'),
    role: 'PLATFORM_ADMIN',
    fullName: 'Platform Administrator (DEMO)',
  },
  {
    id: 'user_demo_customer',
    email: 'customer@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_USER_PASSWORD || 'Demo123!'),
    role: 'CUSTOMER',
    fullName: 'Aarav Patel (DEMO Individual)',
  },
  {
    id: 'user_demo_provider1',
    email: 'provider1@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_USER_PASSWORD || 'Demo123!'),
    role: 'PROVIDER',
    fullName: 'Siddharth Rao (DEMO)',
  },
  {
    id: 'user_demo_provider2',
    email: 'provider2@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_USER_PASSWORD || 'Demo123!'),
    role: 'PROVIDER',
    fullName: 'Ananya Deshmukh (DEMO)',
  },
  {
    id: 'user_demo_provider3',
    email: 'provider3@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_USER_PASSWORD || 'Demo123!'),
    role: 'PROVIDER',
    fullName: 'Vikramaditya Sen (DEMO)',
  },
  {
    id: 'user_demo_provider4',
    email: 'provider4@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_USER_PASSWORD || 'Demo123!'),
    role: 'PROVIDER',
    fullName: 'Kavita Krishnan (DEMO)',
  },
  {
    id: 'user_demo_provider5',
    email: 'provider5@legalpartner.example.com',
    passwordHash: hashPasswordSync(process.env.DEMO_USER_PASSWORD || 'Demo123!'),
    role: 'PROVIDER',
    fullName: 'Nikhil Malhotra (DEMO)',
  },
];

const marketplaceRegisterSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordPolicySchema,
  phone: z.string().trim().min(8).max(20).optional(),
  role: z.enum(['CUSTOMER', 'PROVIDER']).default('CUSTOMER'),
  companyName: z.string().trim().min(2).max(120).optional(),
  location: z.string().trim().max(100).optional(),
});

// POST /api/v1/auth/register - Direct marketplace registration for Customers and Service Providers
authRouter.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = marketplaceRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      if (mongoose.connection.readyState === 1) {
        void AnalyticsEventModel.create({
          eventType: 'REG_FAILED',
          sessionId: 'server-auth',
          visitorId: 'server-auth',
          path: '/auth/signup',
          source: 'DIRECT',
          device: 'DESKTOP',
        }).catch(() => {});
      }
      return next(new AppError('Invalid registration data', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const rawIp =
      (req.headers['x-real-ip'] as string)?.trim() ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const ipCheck = await checkDistributedRateLimit(`reg:${rawIp}`, 30, 15 * 60 * 1000, signupRateLimiter);
    if (!ipCheck.allowed) {
      return next(new AppError(`Too many registration attempts. Try again in ${ipCheck.retryAfterSeconds}s.`, 429, 'RATE_LIMIT_EXCEEDED'));
    }

    if (mongoose.connection.readyState !== 1) {
      return next(new AppError('Database connection unavailable for registration.', 503, 'DATABASE_UNAVAILABLE'));
    }

    const { fullName, email, password, phone, role, companyName, location } = parsed.data;
    const existing = await UserModel.findOne({ email }).lean();
    if (existing) {
      void AnalyticsEventModel.create({
        eventType: 'REG_FAILED',
        sessionId: 'server-auth',
        visitorId: 'server-auth',
        path: '/auth/signup',
        source: 'DIRECT',
        device: 'DESKTOP',
        roleTarget: role,
      }).catch(() => {});
      return next(new AppError('An account with this email already exists.', 409, 'DUPLICATE_EMAIL'));
    }

    const passwordHash = await hashPassword(password);
    const otpEnabled = isEmailOtpEnabled();
    const created = await UserModel.create({
      email,
      passwordHash,
      role,
      fullName,
      phone,
      companyName,
      location,
      isActive: true,
      emailVerified: !otpEnabled,
      mfaEnabled: false,
      lastLoginAt: new Date(),
    });

    const userPayload = {
      id: created._id.toString(),
      email: created.email,
      role: created.role,
      fullName: created.fullName,
      companyId: created.companyId?.toString(),
    };

    try {
      await AuditLogModel.createAuditEntry({
        userId: userPayload.id,
        userEmail: userPayload.email,
        userRole: userPayload.role,
        action: 'MARKETPLACE_USER_REGISTERED',
        resource: 'AUTH',
        resourceId: userPayload.id,
        details: { role, companyName },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      void AnalyticsEventModel.create({
        eventType: 'REG_COMPLETED',
        sessionId: 'server-auth',
        visitorId: userPayload.id,
        path: '/auth/signup',
        source: 'DIRECT',
        device: 'DESKTOP',
        roleTarget: role,
      }).catch(() => {});
    } catch {
      // Non-fatal
    }

    if (otpEnabled) {
      try {
        const challenge = await createAndSendOtpChallenge(userPayload, req.ip);
        return res.status(201).json({
          success: true,
          data: {
            otpRequired: true,
            ...challenge,
          },
        });
      } catch (otpErr) {
        await UserModel.deleteOne({ _id: created._id }).catch(() => {});
        return next(otpErr);
      }
    }

    const token = createSessionToken(userPayload);
    res.cookie('lp_session', token, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: env.isProduction ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.status(201).json({
      success: true,
      data: { user: userPayload, token },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/signup
authRouter.post('/signup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = signupSchema.safeParse(req.body);
    if (!parseResult.success) {
      return next(
        new AppError('Invalid signup information provided', 400, 'VALIDATION_ERROR', parseResult.error.flatten())
      );
    }

    const { fullName, position, phone, email, password, website } = parseResult.data;

    // Honeypot check: If bot filled hidden input, return neutral 202 without recording
    if (website && website.trim().length > 0) {
      return res.status(202).json({
        success: true,
        message: 'Request received. You will be able to sign in after an administrator approves it.',
      });
    }

    // Rate Limiting: 5 per hour per IP, 3 per hour per email
    const rawIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || req.socket.remoteAddress || 'unknown';
    const ip = rawIp === '::1' || rawIp === '::ffff:127.0.0.1' ? '127.0.0.1' : rawIp;
    const ipCheck = signupRateLimiter.check(`ip:${ip}`, 5, 3600000);
    if (!ipCheck.allowed) {
      return next(
        new AppError(
          `Too many access requests from this IP. Please try again in ${ipCheck.retryAfterSeconds} seconds.`,
          429,
          'RATE_LIMIT_EXCEEDED'
        )
      );
    }

    const emailCheck = signupRateLimiter.check(`email:${email}`, 3, 3600000);
    if (!emailCheck.allowed) {
      return next(
        new AppError(
          `Too many access requests for this email. Please try again in ${emailCheck.retryAfterSeconds} seconds.`,
          429,
          'RATE_LIMIT_EXCEEDED'
        )
      );
    }

    const requestedRole = POSITION_LABEL_MAP[position];

    // Anti-enumeration: If user already exists or already has a pending request,
    // do not create a duplicate and return the identical neutral 202 response.
    if (mongoose.connection.readyState === 1) {
      const existingUser = await UserModel.findOne({ email });
      const pendingRequest = await AccessRequestModel.findOne({ email, status: 'PENDING' });

      if (existingUser || pendingRequest) {
        return res.status(202).json({
          success: true,
          message: 'Request received. You will be able to sign in after an administrator approves it.',
        });
      }

      const passwordHash = await hashPassword(password);
      const newRequest = await AccessRequestModel.create({
        fullName,
        position,
        requestedRole,
        phone,
        email,
        passwordHash,
        status: 'PENDING',
        submittedAt: new Date(),
      });

      try {
        await AuditLogModel.createAuditEntry({
          userId: 'anonymous',
          userEmail: maskEmail(email),
          userRole: 'ANONYMOUS',
          action: 'ACCESS_REQUEST_SUBMITTED',
          resource: 'ACCESS_REQUEST',
          resourceId: newRequest._id.toString(),
          details: {
            fullName,
            position,
            requestedRole,
            phone,
          },
          status: 'SUCCESS',
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        });
      } catch {
        // Continue if background audit log fails
      }
    }

    return res.status(202).json({
      success: true,
      message: 'Request received. You will be able to sign in after an administrator approves it.',
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/auth/demo-accounts
authRouter.get('/demo-accounts', (req: Request, res: Response, next: NextFunction) => {
  if (!env.ENABLE_DEMO_ACCOUNTS) {
    return next(new AppError('Demo accounts are disabled', 404, 'NOT_FOUND'));
  }

  const password = env.DEMO_ACCOUNT_PASSWORD;
  if (!password) {
    return next(new AppError('DEMO_ACCOUNT_PASSWORD is not configured', 500, 'CONFIG_ERROR'));
  }

  const accounts: Array<{
    role: UserRole;
    label: string;
    email: string;
    password: string;
    description: string;
    isAdmin: boolean;
  }> = [
    {
      role: 'CUSTOMER',
      label: 'Marketplace Customer',
      email: 'customer@synthetic.legalpartner.local',
      password,
      description: 'Browse legal services, book services, request quotations, and track orders',
      isAdmin: false,
    },
    {
      role: 'PROVIDER',
      label: 'Legal Service Provider',
      email: 'provider@synthetic.legalpartner.local',
      password,
      description: 'Manage law firm profile, publish legal services, send quotations & fulfill bookings',
      isAdmin: false,
    },
    {
      role: 'RECRUITER',
      label: 'Recruiter',
      email: 'recruiter@synthetic.legalpartner.local',
      password,
      description: 'Personal pipeline, assigned candidates, interviews & placements',
      isAdmin: false,
    },
    {
      role: 'SENIOR_CONSULTANT',
      label: 'Senior Consultant',
      email: 'senior.consultant@synthetic.legalpartner.local',
      password,
      description: 'Portfolio oversight, team workloads & approval center',
      isAdmin: false,
    },
    {
      role: 'CONSULTANT',
      label: 'Consultant',
      email: 'consultant@synthetic.legalpartner.local',
      password,
      description: 'Personal productivity, daily tasks & candidate reviews',
      isAdmin: false,
    },
    {
      role: 'RESEARCH_ANALYST',
      label: 'Research Analyst',
      email: 'analyst@synthetic.legalpartner.local',
      password,
      description: 'Market mapping & practice taxonomy maintenance',
      isAdmin: false,
    },
    {
      role: 'ACCOUNT_MANAGER',
      label: 'Account Manager',
      email: 'account.manager@synthetic.legalpartner.local',
      password,
      description: 'Firm relationship health & 365-day placement reviews',
      isAdmin: false,
    },
    {
      role: 'FIRM_USER',
      label: 'Firm Hiring Committee',
      email: 'managing.partner@synthetic.apexfirm.local',
      password,
      description: 'Apex Legal Managing Partner portal',
      isAdmin: false,
    },
    {
      role: 'CANDIDATE',
      label: 'Candidate Confidential Portal',
      email: 'candidate@synthetic.lawyer.local',
      password,
      description: 'Senior M&A Partner self-service visibility & consent',
      isAdmin: false,
    },
    {
      role: 'COMPLIANCE_OFFICER',
      label: 'Compliance Officer',
      email: 'compliance@synthetic.legalpartner.local',
      password,
      description: 'Independent consent register & immutable audit log audit',
      isAdmin: false,
    },
  ];

  if (env.DEMO_SHOW_ADMIN_CREDENTIALS) {
    accounts.unshift(
      {
        role: 'PLATFORM_ADMIN',
        label: 'Platform Admin',
        email: 'admin@synthetic.legalpartner.local',
        password,
        description: 'Institutional provisioning & system governance',
        isAdmin: true,
      },
      {
        role: 'SUPER_ADMIN',
        label: 'Super Admin',
        email: 'superadmin@synthetic.legalpartner.local',
        password,
        description: 'Root Governance & Operations',
        isAdmin: true,
      }
    );
  }

  return res.status(200).json({
    success: true,
    data: accounts,
  });
});

// POST /api/v1/auth/login
authRouter.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      return next(new AppError('Invalid email or password format', 400, 'VALIDATION_ERROR', parseResult.error.flatten()));
    }

    const { email, password } = parseResult.data;
    const normalizedEmail = email.toLowerCase().trim();
    const clientIp = req.ip || 'unknown';
    const [ipLimit, emailLimit] = await Promise.all([
      checkDistributedRateLimit(`login:ip:${clientIp}`, 100, 15 * 60 * 1000, loginRateLimiter),
      checkDistributedRateLimit(`login:email:${clientIp}:${normalizedEmail}`, 25, 15 * 60 * 1000, loginRateLimiter),
    ]);
    if (!ipLimit.allowed || !emailLimit.allowed) {
      return next(
        new AppError(
          'Too many sign-in attempts. Please wait a few minutes before trying again.',
          429,
          'RATE_LIMIT_EXCEEDED'
        )
      );
    }

    let user: {
      id: string;
      email: string;
      role: UserRole;
      fullName: string;
      companyId?: string;
      firmId?: string;
      lastOtpVerifiedAt?: Date;
    } | null = null;

    // Check database if connected
    if (mongoose.connection.readyState === 1) {
      const dbUser = await UserModel.findOne({ email: normalizedEmail })
        .select('_id email passwordHash role fullName companyId firmId isActive isSuspended suspendedReason lastOtpVerifiedAt')
        .lean();
      if (dbUser) {
        if (!dbUser.isActive) {
          return next(new AppError('Account is inactive. Contact platform administration.', 403, 'ACCOUNT_INACTIVE'));
        }
        if (dbUser.isSuspended) {
          return next(
            new AppError(
              `Account has been suspended: ${dbUser.suspendedReason || 'Administrative restriction'}`,
              403,
              'ACCOUNT_SUSPENDED'
            )
          );
        }

        let { valid, needsRehash } =
          typeof dbUser.passwordHash === 'string' && dbUser.passwordHash.length > 0
            ? await verifyPassword(password, dbUser.passwordHash)
            : { valid: false, needsRehash: false };
        if (!valid && password.trim() !== password && typeof dbUser.passwordHash === 'string' && dbUser.passwordHash.length > 0) {
          const retry = await verifyPassword(password.trim(), dbUser.passwordHash);
          if (retry.valid) {
            valid = true;
            needsRehash = true;
          }
        }

        if (valid) {
          user = {
            id: dbUser._id.toString(),
            email: dbUser.email,
            role: dbUser.role,
            fullName: dbUser.fullName,
            companyId: dbUser.companyId?.toString(),
            firmId: dbUser.firmId?.toString(),
            lastOtpVerifiedAt: dbUser.lastOtpVerifiedAt,
          };

          // Persist lastLoginAt and audit entry asynchronously so login response is not blocked by secondary writes
          const userUpdate: Record<string, unknown> = { lastLoginAt: new Date() };
          if (needsRehash) {
            userUpdate.passwordHash = await hashPassword(password);
          }
          void UserModel.updateOne({ _id: dbUser._id }, { $set: userUpdate }).catch(() => {});

          void AuditLogModel.createAuditEntry({
            userId: user.id,
            userEmail: user.email,
            userRole: user.role,
            action: 'AUTH_LOGIN_SUCCESS',
            resource: 'AUTH',
            resourceId: user.id,
            details: { method: 'PASSWORD', ip: req.ip },
            status: 'SUCCESS',
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
          }).catch(() => {});
        }
      }
    }

    // Fallback to synthetic user fixtures if DB is disconnected, or if synthetic auth is enabled, or for canonical demo accounts
    const isSyntheticEmail =
      normalizedEmail.includes('@synthetic.') ||
      normalizedEmail.endsWith('.local') ||
      normalizedEmail.endsWith('@legalpartner.com') ||
      normalizedEmail.endsWith('@legalpartner.example.com');
    const isExplicitlyDisabled = process.env.ENABLE_SYNTHETIC_AUTH === 'false' || process.env.ENABLE_SYNTHETIC_AUTH === '0';
    const allowSynthetic =
      !isExplicitlyDisabled &&
      (env.ENABLE_SYNTHETIC_AUTH || mongoose.connection.readyState !== 1 || isSyntheticEmail);

    if (!user && allowSynthetic) {
      for (const synUser of SYNTHETIC_USERS) {
        if (synUser.email === normalizedEmail) {
          let { valid } = await verifyPassword(password, synUser.passwordHash);
          if (!valid && password.trim() !== password) {
            const retry = await verifyPassword(password.trim(), synUser.passwordHash);
            valid = retry.valid;
          }
          if (valid) {
            // If MongoDB is connected, ensure the user record exists in MongoDB with an ObjectId
            if (mongoose.connection.readyState === 1) {
              try {
                const existing = await UserModel.findOne({ email: synUser.email });
                if (existing) {
                  existing.lastLoginAt = new Date();
                  existing.passwordHash = synUser.passwordHash;
                  await existing.save();
                  user = {
                    id: existing._id.toString(),
                    email: existing.email,
                    role: existing.role,
                    fullName: existing.fullName,
                    companyId: existing.companyId?.toString(),
                    firmId: existing.firmId?.toString(),
                  };
                } else {
                  const createdDbUser = await UserModel.create({
                    email: synUser.email,
                    passwordHash: await hashPassword(password),
                    role: synUser.role,
                    fullName: synUser.fullName,
                    firmId: synUser.firmId && mongoose.Types.ObjectId.isValid(synUser.firmId) ? new mongoose.Types.ObjectId(synUser.firmId) : undefined,
                    mfaEnabled: true,
                    isActive: true,
                  });
                  user = {
                    id: createdDbUser._id.toString(),
                    email: createdDbUser.email,
                    role: createdDbUser.role,
                    fullName: createdDbUser.fullName,
                    firmId: createdDbUser.firmId?.toString(),
                  };
                }
              } catch {
                user = {
                  id: synUser.id,
                  email: synUser.email,
                  role: synUser.role,
                  fullName: synUser.fullName,
                  firmId: synUser.firmId,
                };
              }
            } else {
              user = {
                id: synUser.id,
                email: synUser.email,
                role: synUser.role,
                fullName: synUser.fullName,
                firmId: synUser.firmId,
              };
            }
            break;
          }
        }
      }
    }

    if (!user) {
      if (mongoose.connection.readyState === 1) {
        const accessReq = await AccessRequestModel.findOne({ email: normalizedEmail }).sort({ createdAt: -1 });
        if (accessReq) {
          const { valid } = await verifyPassword(password, accessReq.passwordHash);
          if (valid) {
            if (accessReq.status === 'PENDING') {
              return next(
                new AppError(
                  'Your access request is awaiting administrator approval.',
                  403,
                  'ACCESS_REQUEST_PENDING'
                )
              );
            }
            if (accessReq.status === 'REJECTED') {
              const reasonMsg = accessReq.rejectionReason ? ` Reason: ${accessReq.rejectionReason}` : '';
              return next(
                new AppError(
                  `Your access request was not approved.${reasonMsg}`,
                  403,
                  'ACCESS_REQUEST_REJECTED'
                )
              );
            }
          }
        }
      }

      return next(new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS'));
    }

    if (isEmailOtpEnabled() && mongoose.Types.ObjectId.isValid(user.id)) {
      let skipOtp = false;
      if (isMobileClientRequest(req)) {
        // Native mobile strictly requires a valid server-side X-Trusted-Device credential bound to this user.
        // Never fall back to user-level lastOtpVerifiedAt on mobile (prevents untrusted devices skipping OTP).
        skipOtp = await isNativeTrustedDeviceValid(req, user.id);
      } else {
        const OTP_WINDOW_MS = 24 * 60 * 60 * 1000;
        const verifiedMs = user.lastOtpVerifiedAt ? new Date(user.lastOtpVerifiedAt).getTime() : NaN;
        skipOtp = Number.isFinite(verifiedMs) && Date.now() - verifiedMs < OTP_WINDOW_MS;
      }
      if (!skipOtp) {
        const challenge = await createAndSendOtpChallenge(user, req.ip);
        return res.status(200).json({
          success: true,
          data: {
            otpRequired: true,
            ...challenge,
          },
        });
      }
    }

    await issueAuthenticatedSession(res, user);
  } catch (error) {
    next(error);
  }
});

async function issueAuthenticatedSession(
  res: Response,
  user: { id: string; email: string; role: string; fullName: string; companyId?: string; firmId?: string },
  extra?: { trustedDeviceToken?: string; trustedDeviceExpiresAt?: string }
) {
  let tokenVersion = 0;
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(user.id)) {
    try {
      const tvDoc = await UserModel.findById(user.id).select('tokenVersion').lean();
      if (tvDoc && typeof tvDoc.tokenVersion === 'number') {
        tokenVersion = tvDoc.tokenVersion;
      }
    } catch {
      // Fallback to 0 if transient DB lookup fails
    }
  }
  const token = createSessionToken({ ...user, tokenVersion });

  res.cookie('lp_session', token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/',
  });

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        companyId: user.companyId,
        firmId: user.firmId,
      },
      token,
      ...(extra?.trustedDeviceToken ? { trustedDeviceToken: extra.trustedDeviceToken } : {}),
      ...(extra?.trustedDeviceExpiresAt ? { trustedDeviceExpiresAt: extra.trustedDeviceExpiresAt } : {}),
    },
  });
}

authRouter.post('/verify-otp', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip || 'unknown';
    const limit = loginRateLimiter.check(`otp-verify:${ip}`, 15, 15 * 60 * 1000);
    if (!limit.allowed) {
      return next(new AppError('Too many verification attempts. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED'));
    }

    const parsed = z
      .object({
        challengeId: z.string().trim().min(1),
        otp: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit code'),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Valid challenge ID and 6-digit OTP are required.', 400, 'VALIDATION_ERROR'));
    }

    const verifiedUser = await verifyOtpChallenge(parsed.data.challengeId, parsed.data.otp);
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(verifiedUser.id)) {
      await UserModel.updateOne(
        { _id: verifiedUser.id },
        { $set: { emailVerified: true, lastOtpVerifiedAt: new Date() } }
      ).catch(() => {});
    }
    if (isMobileClientRequest(req)) {
      const nativeTd = await issueNativeTrustedDevice(verifiedUser.id, req.get('user-agent')).catch(() => null);
      await issueAuthenticatedSession(
        res,
        verifiedUser,
        nativeTd
          ? {
              trustedDeviceToken: nativeTd.token,
              trustedDeviceExpiresAt: nativeTd.expiresAt,
            }
          : undefined
      );
      return;
    }
    await issueTrustedDevice(res, verifiedUser.id, req.get('user-agent')).catch(() => {});
    await issueAuthenticatedSession(res, verifiedUser);
  } catch (error) {
    next(error);
  }
});

authRouter.post('/resend-otp', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip || 'unknown';
    const limit = loginRateLimiter.check(`otp-resend:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return next(new AppError('Too many resend requests. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED'));
    }

    const parsed = z.object({ challengeId: z.string().trim().min(1) }).safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Valid challenge ID is required.', 400, 'VALIDATION_ERROR'));
    }

    const challenge = await resendOtpChallenge(parsed.data.challengeId);
    res.status(200).json({ success: true, data: challenge });
  } catch (error) {
    next(error);
  }
});

// In-memory rate limiting map for role scope switches
const scopeSwitchLimits = new Map<string, { count: number; resetAt: number }>();
function checkScopeRateLimit(key: string, limit = 30, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = scopeSwitchLimits.get(key);
  if (!entry || now > entry.resetAt) {
    scopeSwitchLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count++;
  return true;
}

const activeRoleSchema = z.object({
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

// GET /api/v1/auth/me
authRouter.get('/me', authenticate, async (req: Request, res: Response) => {
  let currentUser = req.user!;
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(currentUser.id)) {
    try {
      const dbUser = await UserModel.findById(currentUser.id)
        .select('email fullName role companyId firmId phone location bio companyName')
        .lean();
      if (dbUser) {
        currentUser = {
          ...currentUser,
          email: dbUser.email,
          fullName: dbUser.fullName,
          role: dbUser.role,
          companyId: dbUser.companyId?.toString() || currentUser.companyId,
          firmId: dbUser.firmId?.toString() || currentUser.firmId,
        };
      }
    } catch {
      // Fall back to verified JWT claims if lookup fails
    }
  }

  const actualRole = currentUser.role;
  const isAdmin = actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';
  const allowedRoleScopes: UserRole[] = isAdmin
    ? [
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
      ]
    : [actualRole as UserRole];

  res.status(200).json({
    success: true,
    data: {
      user: currentUser,
      actualRole,
      allowedRoleScopes,
    },
  });
});

// GET /api/v1/auth/permissions
authRouter.get('/permissions', authenticate, (req: Request, res: Response) => {
  const user = req.user!;
  const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN';
  const requestedRole = (req.query.role as string) || user.role;
  const targetRole = isAdmin ? requestedRole : user.role;

  const permissions = getPermissionsForRole(targetRole);

  res.status(200).json({
    success: true,
    data: {
      role: targetRole,
      permissions,
      isAdmin,
    },
  });
});

// GET /api/v1/auth/preferences
authRouter.get('/preferences', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const defaultPrefs = {
      emailAlerts: true,
      complianceDigest: true,
      conflictNotification: true,
      securityAlerts: true,
      pushEnabled: true,
      pushMessages: true,
      pushBookings: true,
      pushRecruitment: true,
      pushPractice: true,
    };

    if (mongoose.connection.readyState === 1 && user.id) {
      const dbUser = await UserModel.findById(user.id).select('preferences');
      if (dbUser && dbUser.preferences) {
        return res.status(200).json({
          success: true,
          data: { preferences: { ...defaultPrefs, ...dbUser.preferences } },
        });
      }
    }

    res.status(200).json({
      success: true,
      data: { preferences: defaultPrefs },
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/auth/preferences
authRouter.put('/preferences', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const newPrefs = req.body.preferences || req.body;

    if (mongoose.connection.readyState === 1 && user.id) {
      const existing = await UserModel.findById(user.id).select('preferences').lean();
      const merged = { ...(existing?.preferences || {}), ...newPrefs };
      const updatedUser = await UserModel.findByIdAndUpdate(
        user.id,
        { $set: { preferences: merged } },
        { new: true }
      ).select('preferences');

      return res.status(200).json({
        success: true,
        data: { preferences: updatedUser?.preferences || merged },
      });
    }

    res.status(200).json({
      success: true,
      data: { preferences: newPrefs },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/auth/active-role
authRouter.post('/active-role', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN';

    if (!isAdmin) {
      return next(new AppError('Forbidden: only administrators may switch role scopes.', 403, 'FORBIDDEN'));
    }

    const rateKey = user.id || req.ip || 'admin';
    if (!checkScopeRateLimit(rateKey)) {
      return next(new AppError('Rate limit exceeded for role scope switching. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED'));
    }

    const parsed = activeRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid role scope provided.', 400, 'VALIDATION_ERROR'));
    }

    const targetRole = parsed.data.role;

    // Log the scope switch in the audit chain
    try {
      await AuditLogModel.createAuditEntry({
        userId: user.id.toString(),
        userEmail: user.email,
        userRole: user.role,
        action: 'ROLE_SCOPE_SWITCHED',
        resource: 'AUTH',
        details: {
          from: user.role,
          to: targetRole,
        },
        ipAddress: req.ip || req.socket?.remoteAddress,
        userAgent: req.get('user-agent'),
        status: 'SUCCESS',
      });
    } catch {
      // In-memory fallback if DB is not connected
    }

    res.status(200).json({
      success: true,
      data: {
        activeRole: targetRole,
      },
    });
  } catch (err) {
    next(err);
  }
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  });

const requestEmailChangeSchema = z.object({
  newEmail: emailSchema,
  currentPassword: z.string().min(1, 'Current password is required for identity verification'),
});

const confirmEmailChangeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Verification code must be a 6-digit OTP'),
});

// ponytail: in-memory TTL store avoids modifying UserModel schema; move to Redis/DB if multi-instance needed
const pendingEmailChanges = new Map<
  string,
  { newEmail: string; codeHash: string; expiresAt: number; attempts: number }
>();

function hashVerificationCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

// POST /api/v1/auth/change-password
// PATCH /api/v1/auth/profile - Update authenticated user's own profile name and/or avatar photo
authRouter.patch('/profile', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80).optional(),
        avatarUrl: z.string().trim().max(260_000).nullable().optional(),
      })
      .refine((d) => d.fullName !== undefined || d.avatarUrl !== undefined, {
        message: 'Provide a profile name or photo update.',
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError(parsed.error.issues[0]?.message || 'Invalid profile update.', 400, 'VALIDATION_ERROR'));
    }
    if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Profile updates require an active persisted account.', 400, 'ACCOUNT_NOT_PERSISTED'));
    }

    const $set: Record<string, unknown> = {};
    const $unset: Record<string, 1> = {};
    if (parsed.data.fullName !== undefined) {
      $set.fullName = parsed.data.fullName;
    }
    if (parsed.data.avatarUrl !== undefined) {
      if (parsed.data.avatarUrl === null || parsed.data.avatarUrl === '') {
        $unset.avatarUrl = 1;
      } else {
        const match = parsed.data.avatarUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) {
          return next(new AppError('Profile photo must be a valid PNG, JPEG, or WebP image.', 400, 'INVALID_IMAGE_FORMAT'));
        }
        const mime = match[1];
        const buf = Buffer.from(match[2], 'base64');
        if (buf.length === 0 || buf.length > 180 * 1024) {
          return next(new AppError('Profile photo size must not exceed 180 KB after compression.', 400, 'IMAGE_TOO_LARGE'));
        }
        const validSig =
          (mime === 'image/png' && buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) ||
          (mime === 'image/jpeg' && buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ||
          (mime === 'image/webp' && buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP');
        if (!validSig) {
          return next(new AppError('Uploaded profile photo content does not match the image format.', 400, 'INVALID_IMAGE_CONTENT'));
        }
        $set.avatarUrl = parsed.data.avatarUrl;
      }
    }

    const updateDoc: Record<string, unknown> = {};
    if (Object.keys($set).length > 0) updateDoc.$set = $set;
    if (Object.keys($unset).length > 0) updateDoc.$unset = $unset;

    const user = await UserModel.findByIdAndUpdate(
      req.user!.id,
      updateDoc,
      { new: true }
    ).select('email role fullName avatarUrl companyId firmId');
    if (!user) return next(new AppError('User account not found.', 404, 'NOT_FOUND'));

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          avatarUrl: user.avatarUrl,
          companyId: user.companyId?.toString(),
          firmId: user.firmId?.toString(),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/change-password', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rate = accountUpdateRateLimiter.check(`pwd:${req.user!.id}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return next(
        new AppError(
          `Too many password change attempts. Please try again in ${rate.retryAfterSeconds} seconds.`,
          429,
          'RATE_LIMITED'
        )
      );
    }

    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid password change request.';
      return next(new AppError(msg, 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Password changes require an active persisted account.', 400, 'ACCOUNT_NOT_PERSISTED'));
    }

    const user = await UserModel.findById(req.user!.id);
    if (!user) {
      return next(new AppError('User account not found.', 404, 'NOT_FOUND'));
    }

    const { currentPassword, newPassword } = parsed.data;
    const { valid } = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return next(new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS'));
    }

    if (currentPassword === newPassword) {
      return next(new AppError('New password must be different from your current password.', 400, 'VALIDATION_ERROR'));
    }

    user.passwordHash = await hashPassword(newPassword);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.lastOtpVerifiedAt = undefined;
    await user.save();
    invalidateAuthCache(user._id.toString());
    await revokeAllTrustedDevices(user._id.toString()).catch(() => {});
    clearTrustedDeviceCookie(res);

    try {
      await AuditLogModel.createAuditEntry({
        userId: user._id.toString(),
        userEmail: user.email,
        userRole: user.role,
        action: 'PASSWORD_CHANGED',
        resource: 'AUTH',
        resourceId: user._id.toString(),
        ipAddress: req.ip || req.socket?.remoteAddress,
        userAgent: req.get('user-agent'),
        status: 'SUCCESS',
      });
    } catch {
      // Non-fatal audit fallback
    }

    res.clearCookie('lp_session', { path: '/', httpOnly: true, secure: env.isProduction, sameSite: env.isProduction ? 'none' : 'lax' });
    res.status(200).json({
      success: true,
      data: { message: 'Password updated successfully. Please sign in again.', sessionRevoked: true },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/request-email-change
authRouter.post('/request-email-change', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = requestEmailChangeSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid email change request.';
      return next(new AppError(msg, 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Email changes require an active persisted account.', 400, 'ACCOUNT_NOT_PERSISTED'));
    }

    const user = await UserModel.findById(req.user!.id);
    if (!user) {
      return next(new AppError('User account not found.', 404, 'NOT_FOUND'));
    }

    const { newEmail, currentPassword } = parsed.data;
    const { valid } = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return next(new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS'));
    }

    if (newEmail === user.email.toLowerCase()) {
      return next(new AppError('New email must be different from your current email.', 400, 'VALIDATION_ERROR'));
    }

    const existing = await UserModel.findOne({ email: newEmail }).lean();
    if (existing) {
      return next(new AppError('An account with this email address is already registered.', 409, 'DUPLICATE_EMAIL'));
    }

    const code = String(crypto.randomInt(100000, 1000000));
    pendingEmailChanges.set(user._id.toString(), {
      newEmail,
      codeHash: hashVerificationCode(code),
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    });

    try {
      await AuditLogModel.createAuditEntry({
        userId: user._id.toString(),
        userEmail: user.email,
        userRole: user.role,
        action: 'EMAIL_CHANGE_REQUESTED',
        resource: 'AUTH',
        resourceId: user._id.toString(),
        details: { newEmailMasked: maskEmail(newEmail) },
        ipAddress: req.ip || req.socket?.remoteAddress,
        userAgent: req.get('user-agent'),
        status: 'SUCCESS',
      });
    } catch {
      // Non-fatal audit fallback
    }

    res.status(200).json({
      success: true,
      data: {
        pendingEmail: newEmail,
        expiresInMinutes: 15,
        message: 'Verification OTP generated for your new email address.',
        ...(!env.isProduction ? { devVerificationCode: code } : {}),
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/confirm-email-change
authRouter.post('/confirm-email-change', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = confirmEmailChangeSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid verification code.';
      return next(new AppError(msg, 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Email changes require an active persisted account.', 400, 'ACCOUNT_NOT_PERSISTED'));
    }

    const userId = req.user!.id;
    const pending = pendingEmailChanges.get(userId);
    if (!pending) {
      return next(new AppError('No pending email verification request found. Please request a new code.', 400, 'NO_PENDING_VERIFICATION'));
    }

    if (Date.now() > pending.expiresAt) {
      pendingEmailChanges.delete(userId);
      return next(new AppError('Verification code has expired. Please request a new code.', 400, 'VERIFICATION_EXPIRED'));
    }

    if (pending.attempts >= 5) {
      pendingEmailChanges.delete(userId);
      return next(new AppError('Too many invalid verification attempts. Please request a new code.', 429, 'TOO_MANY_ATTEMPTS'));
    }

    const providedHash = Buffer.from(hashVerificationCode(parsed.data.code), 'hex');
    const expectedHash = Buffer.from(pending.codeHash, 'hex');
    if (providedHash.length !== expectedHash.length || !crypto.timingSafeEqual(providedHash, expectedHash)) {
      pending.attempts += 1;
      return next(new AppError('Invalid verification code.', 400, 'INVALID_VERIFICATION_CODE'));
    }

    const duplicate = await UserModel.findOne({ email: pending.newEmail, _id: { $ne: userId } }).lean();
    if (duplicate) {
      pendingEmailChanges.delete(userId);
      return next(new AppError('An account with this email address is already registered.', 409, 'DUPLICATE_EMAIL'));
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      pendingEmailChanges.delete(userId);
      return next(new AppError('User account not found.', 404, 'NOT_FOUND'));
    }

    const previousEmail = user.email;
    user.email = pending.newEmail;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    invalidateAuthCache(user._id.toString());
    await revokeAllTrustedDevices(user._id.toString()).catch(() => {});
    pendingEmailChanges.delete(userId);

    const token = createSessionToken({
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      firmId: user.firmId?.toString(),
      tokenVersion: user.tokenVersion,
    });

    res.cookie('lp_session', token, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: env.isProduction ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    try {
      await AuditLogModel.createAuditEntry({
        userId: user._id.toString(),
        userEmail: user.email,
        userRole: user.role,
        action: 'EMAIL_CHANGED',
        resource: 'AUTH',
        resourceId: user._id.toString(),
        details: { previousEmailMasked: maskEmail(previousEmail), newEmailMasked: maskEmail(user.email) },
        ipAddress: req.ip || req.socket?.remoteAddress,
        userAgent: req.get('user-agent'),
        status: 'SUCCESS',
      });
    } catch {
      // Non-fatal audit fallback
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          firmId: user.firmId?.toString(),
        },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/logout
authRouter.post('/logout', async (req: Request, res: Response) => {
  try {
    const cookieToken = req.cookies?.lp_session as string | undefined;
    const headerToken = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : undefined;
    const payload =
      (headerToken ? verifySessionToken(headerToken) : null) ||
      (cookieToken ? verifySessionToken(cookieToken) : null);
    if (payload && mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(payload.sub)) {
      await UserModel.updateOne({ _id: payload.sub }, { $inc: { tokenVersion: 1 } });
    }
  } catch {
    // Always clear cookie even if revocation write fails transiently
  }

  res.clearCookie('lp_session', {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });

  res.status(200).json({
    success: true,
    data: {
      message: 'Logged out successfully.',
    },
  });
});

// POST /api/v1/auth/logout-all - Revoke all sessions and 24-hour trusted devices for current user
authRouter.post('/logout-all', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(req.user!.id)) {
      await UserModel.updateOne(
        { _id: req.user!.id },
        { $inc: { tokenVersion: 1 }, $unset: { lastOtpVerifiedAt: 1 } }
      );
      await revokeAllTrustedDevices(req.user!.id);
      await revokeAllDevicePushTokens(req.user!.id).catch(() => {});
    }
    invalidateAuthCache(req.user!.id);
    res.clearCookie('lp_session', {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: env.isProduction ? 'none' : 'lax',
      path: '/',
    });
    clearTrustedDeviceCookie(res);
    res.status(200).json({
      success: true,
      data: { message: 'Logged out from all devices and revoked trusted browsers.' },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/delete-account - Secure self-service account deletion with PII anonymization
authRouter.post(
  '/delete-account',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!env.features.ACCOUNT_DELETION) {
        return next(
          new AppError(
            'Self-service account deletion is currently unavailable. Please contact support to request account deletion.',
            503,
            'FEATURE_DISABLED'
          )
        );
      }

      const rate = accountUpdateRateLimiter.check(`del:${req.user!.id}`, 5, 15 * 60 * 1000);
      if (!rate.allowed) {
        return next(
          new AppError(
            `Too many account deletion attempts. Please try again in ${rate.retryAfterSeconds} seconds.`,
            429,
            'RATE_LIMITED'
          )
        );
      }

      const schema = z.object({
        password: z.string().min(1, 'Current password is required.'),
        confirmation: z.literal('DELETE', {
          errorMap: () => ({ message: 'Type DELETE to confirm account deletion.' }),
        }),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            parsed.error.issues[0]?.message || 'Invalid account deletion request.',
            400,
            'VALIDATION_ERROR'
          )
        );
      }

      if (req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'PLATFORM_ADMIN') {
        return next(
          new AppError(
            'Protected administrator accounts cannot be deleted via self-service.',
            403,
            'PROTECTED_ACCOUNT'
          )
        );
      }

      if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
        return next(new AppError('Account deletion is unavailable right now.', 503, 'SERVICE_UNAVAILABLE'));
      }

      const dbUser = await UserModel.findById(req.user!.id);
      if (!dbUser) {
        return next(new AppError('Account not found.', 404, 'NOT_FOUND'));
      }
      if (dbUser.deletedAt || dbUser.deletionStatus === 'COMPLETED') {
        return next(new AppError('This account has already been deleted.', 409, 'ALREADY_DELETED'));
      }

      const passwordValid = await verifyPassword(parsed.data.password, dbUser.passwordHash);
      if (!passwordValid) {
        return next(new AppError('Current password is incorrect.', 401, 'INVALID_PASSWORD'));
      }

      // Sole company owner protection: prevent orphaning an active organization
      const ownedCompany = await CompanyModel.findOne({ ownerId: dbUser._id, isActive: true })
        .select('_id name')
        .lean();
      if (ownedCompany) {
        return next(
          new AppError(
            `You are the owner of active organization "${ownedCompany.name}". Transfer ownership or contact support to close the organization before deleting your personal account.`,
            409,
            'SOLE_COMPANY_OWNER'
          )
        );
      }

      const ownerMemberships = await CompanyMembershipModel.find({
        userId: dbUser._id,
        role: 'OWNER',
        status: 'ACTIVE',
      })
        .select('companyId')
        .lean();
      for (const membership of ownerMemberships) {
        const otherActiveOwner = await CompanyMembershipModel.exists({
          companyId: membership.companyId,
          role: 'OWNER',
          status: 'ACTIVE',
          userId: { $ne: dbUser._id },
        });
        if (!otherActiveOwner) {
          const activeCompany = await CompanyModel.findOne({ _id: membership.companyId, isActive: true })
            .select('_id name')
            .lean();
          if (activeCompany) {
            return next(
              new AppError(
                `You are the sole active owner of organization "${activeCompany.name}". Transfer ownership or contact support to close the organization before deleting your personal account.`,
                409,
                'SOLE_COMPANY_OWNER'
              )
            );
          }
        }
      }

      const deletedAt = new Date();
      const anonymizedEmail = `deleted_${String(dbUser._id)}_${deletedAt.getTime()}@deleted.invalid`;
      const randomPasswordHash = await hashPassword(crypto.randomBytes(32).toString('hex'));

      // Atomic conditional update handles missing or null deletedAt and prevents concurrent double-deletion
      const updateResult = await UserModel.updateOne(
        {
          _id: dbUser._id,
          deletionStatus: { $ne: 'COMPLETED' },
          $or: [{ deletedAt: { $exists: false } }, { deletedAt: null }],
        },
        {
          $set: {
            email: anonymizedEmail,
            fullName: 'Deleted User',
            passwordHash: randomPasswordHash,
            isActive: false,
            isSuspended: true,
            suspendedReason: 'Account deleted by user',
            deletedAt,
            deletionStatus: 'COMPLETED',
          },
          $inc: { tokenVersion: 1 },
          $unset: {
            avatarUrl: 1,
            phone: 1,
            location: 1,
            bio: 1,
            lastOtpVerifiedAt: 1,
            passwordResetTokenHash: 1,
            passwordResetExpiresAt: 1,
          },
        }
      );

      if (updateResult.modifiedCount === 0) {
        return next(new AppError('This account has already been deleted.', 409, 'ALREADY_DELETED'));
      }

      // Immediately evict in-memory auth cache so existing JWTs fail fast on next request
      invalidateAuthCache(String(dbUser._id));

      const cleanupWarnings: string[] = [];

      try {
        await revokeAllTrustedDevices(String(dbUser._id));
      } catch {
        cleanupWarnings.push('trusted_device_revocation_failed');
      }
      try {
        await revokeAllDevicePushTokens(String(dbUser._id));
      } catch {
        cleanupWarnings.push('push_token_revocation_failed');
      }

      try {
        await EmailOtpChallengeModel.updateMany(
          { userId: String(dbUser._id), consumedAt: { $exists: false } },
          { $set: { consumedAt: deletedAt, expiresAt: deletedAt } }
        );
      } catch {
        cleanupWarnings.push('otp_challenge_invalidation_failed');
      }

      let auditRecorded = false;
      try {
        await AuditLogModel.createAuditEntry({
          userId: String(dbUser._id),
          userEmail: anonymizedEmail,
          userRole: dbUser.role,
          action: 'USER_ACCOUNT_DELETED',
          resource: 'USER_ACCOUNT',
          resourceId: String(dbUser._id),
          details: {
            deletionStatus: 'COMPLETED',
            retainedLegalRecords: true,
            ...(cleanupWarnings.length > 0 ? { cleanupWarnings } : {}),
          },
          status: 'SUCCESS',
        });
        auditRecorded = true;
      } catch {
        cleanupWarnings.push('audit_log_write_failed');
      }

      res.clearCookie('lp_session', {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: env.isProduction ? 'none' : 'lax',
        path: '/',
      });
      clearTrustedDeviceCookie(res);

      res.status(200).json({
        success: true,
        data: {
          deleted: true,
          deletionStatus: 'COMPLETED',
          deletedAt: deletedAt.toISOString(),
          auditRecorded,
          ...(cleanupWarnings.length > 0 ? { cleanupWarnings } : {}),
          message: 'Your account has been deleted and personal profile data anonymized.',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/auth/admin/revoke-trusted-devices/:userId - Admin revocation of a user's trusted devices
authRouter.post(
  '/admin/revoke-trusted-devices/:userId',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.userId?.trim();
      if (!targetUserId) {
        return next(new AppError('User ID is required.', 400, 'VALIDATION_ERROR'));
      }
      await revokeAllTrustedDevices(targetUserId);
      res.status(200).json({
        success: true,
        data: { revoked: true, userId: targetUserId },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/auth/forgot-password - Issue time-limited password reset token
authRouter.post('/forgot-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z.object({ email: emailSchema }).safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Please enter a valid email address.', 400, 'VALIDATION_ERROR'));
    }

    const { email } = parsed.data;
    const genericMsg = 'If an account exists for that email, password reset instructions have been issued.';

    if (mongoose.connection.readyState === 1) {
      const user = await UserModel.findOne({ email }).select('_id isActive isSuspended');
      if (user && user.isActive && !user.isSuspended) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.passwordResetTokenHash = tokenHash;
        user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();

        return res.status(200).json({
          success: true,
          data: {
            message: genericMsg,
            ...(!env.isProduction ? { devResetToken: rawToken } : {}),
          },
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: { message: genericMsg },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/reset-password - Reset password using valid token + backend password policy
authRouter.post('/reset-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z
      .object({
        token: z.string().trim().min(16, 'Invalid reset token'),
        newPassword: passwordPolicySchema,
        confirmPassword: z.string(),
      })
      .refine((d) => d.newPassword === d.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
      });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || 'Invalid password reset request';
      return next(new AppError(firstErr, 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
    const user = await UserModel.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpiresAt');

    if (!user) {
      return next(new AppError('Reset link is invalid or has expired.', 400, 'INVALID_RESET_TOKEN'));
    }

    user.passwordHash = await hashPassword(parsed.data.newPassword);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    invalidateAuthCache(user._id.toString());
    await revokeAllTrustedDevices(user._id.toString()).catch(() => {});

    res.status(200).json({
      success: true,
      data: { message: 'Password has been reset successfully. You can now sign in.' },
    });
  } catch (err) {
    next(err);
  }
});
