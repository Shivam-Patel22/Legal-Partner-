import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticate, invalidateAuthCache, requireAdmin, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import {
  ConsultantBookingModel,
  ConsultantProfileModel,
  type IConsultantBooking,
  type IConsultantProfile,
} from '../models/consultant.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { UserModel } from '../models/user.model.js';
import { sendBrevoEmail } from '../services/brevoEmail.service.js';
import { createAndSendOtpChallenge, isEmailOtpEnabled } from '../services/emailOtp.service.js';
import {
  createRazorpayOrder,
  createRazorpayRefund,
  getRazorpayConfigAsync,
  verifyRazorpayPaymentSignature,
} from '../services/razorpay.service.js';
import { hashPassword } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';
import { checkDistributedRateLimit, signupRateLimiter } from '../utils/rateLimiter.js';
import { createSessionToken } from '../utils/token.js';
import { emailSchema, passwordPolicySchema } from '../validators/auth.validator.js';

export const consultantsRouter = Router();

const ALLOWED_DOC_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const MAX_DOC_BYTES = 2 * 1024 * 1024; // 2 MB

function matchesFileSignature(mimeType: string, buffer: Buffer): boolean {
  if (mimeType === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  return true;
}

const registerConsultantSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: emailSchema,
  phone: z.string().trim().min(8, 'Phone number must be 8-20 characters.').max(20),
  password: passwordPolicySchema,
  expertise: z
    .union([z.array(z.string().trim().min(2).max(80)).min(1), z.string().trim().min(2).max(400)])
    .transform((val) =>
      Array.isArray(val)
        ? val.map((s) => s.trim()).filter(Boolean)
        : val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    )
    .refine((arr) => arr.length >= 1 && arr.length <= 12, 'Provide 1 to 12 expertise areas.'),
  yearsOfExperience: z.coerce.number().min(0).max(80),
  bio: z.string().trim().min(20, 'Bio must be at least 20 characters.').max(3000),
  hourlyRate: z.coerce.number().min(100, 'Hourly rate must be at least INR 100.').max(500000),
  document: z.object({
    fileName: z.string().trim().min(1).max(200),
    mimeType: z.string().trim().min(1),
    contentBase64: z.string().min(4),
  }),
});

const reviewApplicationSchema = z
  .object({
    status: z.enum(['approved', 'rejected', 'suspended']),
    rejectionReason: z.string().trim().max(1000).optional(),
  })
  .refine(
    (d) => d.status !== 'rejected' || Boolean(d.rejectionReason && d.rejectionReason.trim().length >= 3),
    {
      message: 'Rejection reason is required when rejecting an application.',
      path: ['rejectionReason'],
    }
  );

/**
 * Server-side gate: only approved LEGAL_CONSULTANT accounts may access consultant dashboard APIs.
 */
export async function requireApprovedConsultant(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.id) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (req.user.role !== 'LEGAL_CONSULTANT') {
      return next(new AppError('Consultant role required.', 403, 'FORBIDDEN'));
    }
    const profile = await ConsultantProfileModel.findOne({ userId: req.user.id });
    if (!profile) {
      return next(new AppError('Consultant profile not found.', 404, 'CONSULTANT_PROFILE_NOT_FOUND'));
    }
    if (profile.status !== 'approved') {
      return next(
        new AppError(
          profile.status === 'pending'
            ? 'Your consultant application is pending administrator approval.'
            : profile.status === 'rejected'
              ? `Your consultant application was rejected.${profile.rejectionReason ? ` Reason: ${profile.rejectionReason}` : ''}`
              : 'Your consultant account is currently suspended.',
          403,
          'CONSULTANT_NOT_APPROVED',
          { status: profile.status, rejectionReason: profile.rejectionReason || null }
        )
      );
    }
    (req as Request & { consultantProfile?: IConsultantProfile }).consultantProfile = profile;
    next();
  } catch (err) {
    next(err);
  }
}

// POST /api/v1/consultants/register
consultantsRouter.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = registerConsultantSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError(
          parsed.error.issues[0]?.message || 'Invalid consultant registration data.',
          400,
          'VALIDATION_ERROR',
          parsed.error.flatten()
        )
      );
    }

    const rawIp =
      (req.headers['x-real-ip'] as string)?.trim() ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const ipCheck = await checkDistributedRateLimit(`consultant-reg:${rawIp}`, 20, 15 * 60 * 1000, signupRateLimiter);
    if (!ipCheck.allowed) {
      return next(
        new AppError(
          `Too many registration attempts. Try again in ${ipCheck.retryAfterSeconds}s.`,
          429,
          'RATE_LIMIT_EXCEEDED'
        )
      );
    }

    if (mongoose.connection.readyState !== 1) {
      return next(new AppError('Database connection unavailable.', 503, 'DATABASE_UNAVAILABLE'));
    }

    const { name, email, phone, password, expertise, yearsOfExperience, bio, hourlyRate, document } = parsed.data;

    if (!ALLOWED_DOC_MIME_TYPES.has(document.mimeType)) {
      return next(
        new AppError(
          'Unsupported document format. Allowed: PDF, PNG, JPG, DOC, DOCX.',
          400,
          'UNSUPPORTED_FILE_TYPE'
        )
      );
    }

    const base64Clean = document.contentBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_DOC_BYTES) {
      return next(new AppError('Document size must be between 1 byte and 2 MB.', 400, 'FILE_TOO_LARGE'));
    }
    if (!matchesFileSignature(document.mimeType, buffer)) {
      return next(
        new AppError('Uploaded document content does not match the declared file type.', 400, 'INVALID_FILE_CONTENT')
      );
    }

    const existing = await UserModel.findOne({ email }).select('_id').lean();
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409, 'DUPLICATE_EMAIL'));
    }

    const passwordHash = await hashPassword(password);
    const otpEnabled = isEmailOtpEnabled();

    const user = await UserModel.create({
      email,
      passwordHash,
      role: 'LEGAL_CONSULTANT',
      fullName: name,
      phone,
      bio,
      isActive: true,
      mfaEnabled: false,
      lastLoginAt: new Date(),
    });

    let docId: mongoose.Types.ObjectId | null = null;
    try {
      const safeFileName = document.fileName.replace(/[\\/\r\n"]/g, '_').slice(0, 200);
      const doc = await MarketplaceDocumentModel.create({
        ownerId: user._id,
        title: `Consultant ID / Qualification — ${name}`,
        fileName: safeFileName,
        mimeType: document.mimeType,
        sizeBytes: buffer.length,
        storageKey: `consultant_doc_${crypto.randomUUID()}`,
        contentBase64: base64Clean,
        visibility: 'ADMIN_VERIFICATION',
      });
      docId = doc._id as mongoose.Types.ObjectId;

      await ConsultantProfileModel.create({
        userId: user._id,
        name,
        email,
        phone,
        expertise,
        yearsOfExperience,
        bio,
        hourlyRate,
        currency: 'INR',
        documentId: docId,
        status: 'pending',
      });
    } catch (innerErr) {
      if (docId) await MarketplaceDocumentModel.deleteOne({ _id: docId }).catch(() => {});
      await UserModel.deleteOne({ _id: user._id }).catch(() => {});
      throw innerErr;
    }

    try {
      await AuditLogModel.createAuditEntry({
        userId: String(user._id),
        userEmail: user.email,
        userRole: user.role,
        action: 'CONSULTANT_APPLICATION_SUBMITTED',
        resource: 'CONSULTANT',
        resourceId: String(user._id),
        details: { expertise, yearsOfExperience, hourlyRate },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    } catch {
      // Non-fatal
    }

    const userPayload = {
      id: String(user._id),
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    if (otpEnabled) {
      try {
        const challenge = await createAndSendOtpChallenge(userPayload, req.ip);
        return res.status(201).json({
          success: true,
          data: {
            otpRequired: true,
            status: 'pending',
            ...challenge,
          },
        });
      } catch (otpErr) {
        if (docId) await MarketplaceDocumentModel.deleteOne({ _id: docId }).catch(() => {});
        await ConsultantProfileModel.deleteOne({ userId: user._id }).catch(() => {});
        await UserModel.deleteOne({ _id: user._id }).catch(() => {});
        return next(otpErr);
      }
    }

    const token = createSessionToken({ ...userPayload, tokenVersion: 0 });
    res.cookie('lp_session', token, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: env.isProduction ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.status(201).json({
      success: true,
      data: {
        user: userPayload,
        token,
        status: 'pending',
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/consultants/me/status - Status page payload for any LEGAL_CONSULTANT
consultantsRouter.get(
  '/me/status',
  authenticate,
  requireRole('LEGAL_CONSULTANT'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await ConsultantProfileModel.findOne({ userId: req.user!.id })
        .select('name email phone expertise yearsOfExperience bio hourlyRate currency status rejectionReason reviewedAt createdAt')
        .lean();

      if (!profile) {
        return next(new AppError('Consultant profile not found.', 404, 'CONSULTANT_PROFILE_NOT_FOUND'));
      }

      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/consultants/me/access - Server-enforced gate for approved consultants only
consultantsRouter.get(
  '/me/access',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response) => {
    const profile = (req as Request & { consultantProfile?: IConsultantProfile }).consultantProfile!;
    res.json({
      success: true,
      data: { approved: true, consultantId: String(profile._id), status: profile.status },
    });
  }
);

// GET /api/v1/consultants/admin/applications - List consultant applications for Admin review
consultantsRouter.get(
  '/admin/applications',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase().trim() : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

      const filter: Record<string, unknown> = {};
      if (['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
        filter.status = status;
      }
      if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(escaped, 'i');
        filter.$or = [{ name: re }, { email: re }, { expertise: re }];
      }

      const items = await ConsultantProfileModel.find(filter)
        .populate('documentId', 'fileName mimeType sizeBytes visibility createdAt')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/consultants/admin/applications/:id/status - Approve, reject with reason, or suspend
consultantsRouter.patch(
  '/admin/applications/:id/status',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid consultant application ID.', 400, 'INVALID_ID'));
      }

      const parsed = reviewApplicationSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            parsed.error.issues[0]?.message || 'Invalid status update payload.',
            400,
            'VALIDATION_ERROR',
            parsed.error.flatten()
          )
        );
      }

      const profile = await ConsultantProfileModel.findById(req.params.id);
      if (!profile) {
        return next(new AppError('Consultant application not found.', 404, 'NOT_FOUND'));
      }

      const { status, rejectionReason } = parsed.data;
      profile.status = status;
      profile.rejectionReason = status === 'rejected' || status === 'suspended' ? rejectionReason?.trim() : undefined;
      profile.reviewedBy = req.user!.email;
      profile.reviewedAt = new Date();
      await profile.save();

      if (status === 'suspended') {
        await UserModel.updateOne({ _id: profile.userId }, { $inc: { tokenVersion: 1 } });
        invalidateAuthCache(String(profile.userId));
      }

      // Notify consultant in-app
      await NotificationModel.create({
        userId: profile.userId,
        type: `CONSULTANT_${status.toUpperCase()}`,
        title:
          status === 'approved'
            ? 'Consultant Application Approved'
            : status === 'rejected'
              ? 'Consultant Application Not Approved'
              : 'Consultant Account Suspended',
        message:
          status === 'approved'
            ? 'Congratulations! Your consultant profile is approved and you can now access your dashboard.'
            : status === 'rejected'
              ? `Your application was rejected. Reason: ${profile.rejectionReason}`
              : `Your consultant account has been suspended.${profile.rejectionReason ? ` Reason: ${profile.rejectionReason}` : ''}`,
        link: status === 'approved' ? '/workspace' : '/consultant/status',
      }).catch(() => {});

      // Email consultant on approval or rejection
      if (status === 'approved' || status === 'rejected') {
        const subject =
          status === 'approved'
            ? 'My Legal Team — Consultant Application Approved'
            : 'My Legal Team — Update on Your Consultant Application';
        const htmlContent =
          status === 'approved'
            ? `<div style="font-family:sans-serif;line-height:1.6;color:#080808;">
                <h2>Welcome to My Legal Team</h2>
                <p>Hi ${profile.name},</p>
                <p>Your application to join <strong>My Legal Team</strong> as a Legal Consultant has been <strong>approved</strong>.</p>
                <p>You can now sign in to set your weekly availability, manage bookings, and receive client consultations.</p>
              </div>`
            : `<div style="font-family:sans-serif;line-height:1.6;color:#080808;">
                <h2>Consultant Application Update</h2>
                <p>Hi ${profile.name},</p>
                <p>Thank you for applying to <strong>My Legal Team</strong>. At this time, your consultant application was not approved.</p>
                <p><strong>Reason:</strong> ${profile.rejectionReason || 'Did not meet verification criteria.'}</p>
              </div>`;

        sendBrevoEmail({ to: profile.email, subject, htmlContent }).catch((err) => {
          logger.warn('Failed to send consultant review email', {
            context: {
              consultantId: String(profile._id),
              status,
              error: err instanceof Error ? err.message : String(err),
            },
          });
        });
      }

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: `CONSULTANT_${status.toUpperCase()}`,
          resource: 'CONSULTANT',
          resourceId: String(profile._id),
          details: {
            consultantEmail: profile.email,
            status,
            rejectionReason: profile.rejectionReason || undefined,
          },
          status: 'SUCCESS',
        });
      } catch {
        // Non-fatal
      }

      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/*          PHASE 2: APPROVED CONSULTANT DASHBOARD (PROFILE, BOOKINGS, PAY)   */
/* -------------------------------------------------------------------------- */

const HHMM_RE = /^([01]\d|2[0-3]):(00|30)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function parseSlotWindow(date: string, startTime: string, durationMinutes: number) {
  const startAt = new Date(`${date}T${startTime}:00+05:30`);
  if (Number.isNaN(startAt.getTime())) {
    throw new AppError('Invalid consultation date or start time.', 400, 'VALIDATION_ERROR');
  }
  const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);
  return { startAt, endAt };
}

function isWithinAvailability(
  profile: Pick<IConsultantProfile, 'weeklyAvailability' | 'blockedDates'>,
  date: string,
  startTime: string,
  durationMinutes: number
): boolean {
  if (Array.isArray(profile.blockedDates) && profile.blockedDates.includes(date)) {
    return false;
  }
  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
  const daySlot = profile.weeklyAvailability?.find((w) => w.dayOfWeek === dayOfWeek && w.enabled);
  if (!daySlot) return false;
  const reqStart = timeToMinutes(startTime);
  const reqEnd = reqStart + durationMinutes;
  return reqStart >= timeToMinutes(daySlot.startTime) && reqEnd <= timeToMinutes(daySlot.endTime);
}

export async function expireStaleConsultantHolds(): Promise<void> {
  await ConsultantBookingModel.updateMany(
    { status: 'held', holdExpiresAt: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
}

const updateConsultantProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  expertise: z.array(z.string().trim().min(2).max(80)).min(1).max(12).optional(),
  yearsOfExperience: z.number().min(0).max(80).optional(),
  bio: z.string().trim().min(20).max(3000).optional(),
  hourlyRate: z.number().min(100).max(500000).optional(),
  weeklyAvailability: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        enabled: z.boolean(),
      })
    )
    .max(7)
    .optional(),
  blockedDates: z.array(z.string().regex(DATE_RE)).max(180).optional(),
});

// GET /api/v1/consultants/me/profile
consultantsRouter.get(
  '/me/profile',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response) => {
    const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
    res.json({ success: true, data: profile });
  }
);

// PATCH /api/v1/consultants/me/profile
consultantsRouter.patch(
  '/me/profile',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateConsultantProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            parsed.error.issues[0]?.message || 'Invalid profile update payload.',
            400,
            'VALIDATION_ERROR',
            parsed.error.flatten()
          )
        );
      }

      const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
      const d = parsed.data;
      if (d.name !== undefined) {
        profile.name = d.name;
        await UserModel.updateOne({ _id: profile.userId }, { $set: { fullName: d.name } });
      }
      if (d.phone !== undefined) profile.phone = d.phone;
      if (d.expertise !== undefined) profile.expertise = d.expertise;
      if (d.yearsOfExperience !== undefined) profile.yearsOfExperience = d.yearsOfExperience;
      if (d.bio !== undefined) profile.bio = d.bio;
      if (d.hourlyRate !== undefined) profile.hourlyRate = d.hourlyRate;
      if (d.weeklyAvailability !== undefined) profile.weeklyAvailability = d.weeklyAvailability;
      if (d.blockedDates !== undefined) profile.blockedDates = Array.from(new Set(d.blockedDates)).sort();
      await profile.save();

      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/consultants/me/bookings
consultantsRouter.get(
  '/me/bookings',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await expireStaleConsultantHolds();
      const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
      const bookings = await ConsultantBookingModel.find({ consultantId: profile._id })
        .populate('customerId', 'fullName email phone')
        .sort({ startAt: -1 })
        .limit(200)
        .lean();

      res.json({ success: true, data: bookings });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/consultants/me/bookings/:id/meeting-link
consultantsRouter.patch(
  '/me/bookings/:id/meeting-link',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid booking ID.', 400, 'INVALID_ID'));
      }
      const parsed = z
        .object({ meetingLink: z.string().trim().url('Valid meeting URL required').max(500) })
        .safeParse(req.body);
      if (!parsed.success || !/^https?:\/\//i.test(parsed.data.meetingLink)) {
        return next(new AppError('Please provide a valid HTTP/HTTPS meeting link.', 400, 'VALIDATION_ERROR'));
      }

      const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
      const booking = await ConsultantBookingModel.findOne({
        _id: req.params.id,
        consultantId: profile._id,
      });
      if (!booking) return next(new AppError('Booking not found.', 404, 'NOT_FOUND'));
      if (!['confirmed', 'completed'].includes(booking.status)) {
        return next(new AppError('Meeting links can only be added to confirmed bookings.', 400, 'INVALID_STATUS'));
      }

      booking.meetingLink = parsed.data.meetingLink;
      await booking.save();

      await NotificationModel.create({
        userId: booking.customerId,
        type: 'CONSULTATION_MEETING_LINK',
        title: `Meeting Link Ready: ${booking.bookingCode}`,
        message: `${profile.name} added a meeting link for your consultation on ${booking.date} at ${booking.startTime}.`,
        link: '/workspace',
      }).catch(() => {});

      res.json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/consultants/me/bookings/:id/complete
consultantsRouter.patch(
  '/me/bookings/:id/complete',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid booking ID.', 400, 'INVALID_ID'));
      }
      const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
      const booking = await ConsultantBookingModel.findOne({
        _id: req.params.id,
        consultantId: profile._id,
      });
      if (!booking) return next(new AppError('Booking not found.', 404, 'NOT_FOUND'));
      if (booking.status !== 'confirmed') {
        return next(new AppError('Only confirmed bookings can be marked completed.', 400, 'INVALID_STATUS'));
      }

      booking.status = 'completed';
      await booking.save();
      res.json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/consultants/me/bookings/:id/cancel - Consultant cancels -> full refund if paid
consultantsRouter.post(
  '/me/bookings/:id/cancel',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid booking ID.', 400, 'INVALID_ID'));
      }
      const reason =
        typeof req.body?.reason === 'string' && req.body.reason.trim()
          ? req.body.reason.trim().slice(0, 500)
          : 'Cancelled by consultant';

      const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
      const booking = await ConsultantBookingModel.findOne({
        _id: req.params.id,
        consultantId: profile._id,
      });
      if (!booking) return next(new AppError('Booking not found.', 404, 'NOT_FOUND'));
      if (!['held', 'confirmed'].includes(booking.status)) {
        return next(new AppError('This booking cannot be cancelled.', 400, 'INVALID_STATUS'));
      }

      if (booking.status === 'confirmed' && booking.razorpayPaymentId) {
        const refund = await createRazorpayRefund({
          paymentId: booking.razorpayPaymentId,
          amountPaise: Math.round(booking.totalAmount * 100),
          notes: { bookingCode: booking.bookingCode, cancelledBy: 'consultant' },
        });
        booking.status = 'refunded';
        booking.refundId = refund.id;
      } else {
        booking.status = 'cancelled';
      }
      booking.cancelledBy = 'consultant';
      booking.cancellationReason = reason;
      await booking.save();

      await NotificationModel.create({
        userId: booking.customerId,
        type: 'CONSULTATION_CANCELLED',
        title: `Consultation Cancelled: ${booking.bookingCode}`,
        message:
          booking.status === 'refunded'
            ? `${profile.name} cancelled your consultation. A full refund of ${booking.currency} ${booking.totalAmount.toLocaleString()} has been initiated.`
            : `${profile.name} cancelled the held consultation slot.`,
        link: '/workspace',
      }).catch(() => {});

      res.json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/consultants/me/earnings
consultantsRouter.get(
  '/me/earnings',
  authenticate,
  requireApprovedConsultant,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = (req as Request & { consultantProfile: IConsultantProfile }).consultantProfile;
      const paidBookings = await ConsultantBookingModel.find({
        consultantId: profile._id,
        status: { $in: ['confirmed', 'completed'] },
      })
        .populate('customerId', 'fullName email')
        .sort({ startAt: -1 })
        .lean();

      let grossAmount = 0;
      let commissionAmount = 0;
      let netAmount = 0;
      let paidOutAmount = 0;
      let pendingPayoutAmount = 0;

      for (const b of paidBookings) {
        grossAmount += b.totalAmount;
        commissionAmount += b.commissionAmount;
        netAmount += b.consultantAmount;
        if (b.payoutStatus === 'paid') paidOutAmount += b.consultantAmount;
        else pendingPayoutAmount += b.consultantAmount;
      }

      const round2 = (n: number) => Math.round(n * 100) / 100;
      res.json({
        success: true,
        data: {
          currency: profile.currency,
          commissionRate: env.consultantCommissionRate,
          grossAmount: round2(grossAmount),
          commissionAmount: round2(commissionAmount),
          netAmount: round2(netAmount),
          paidOutAmount: round2(paidOutAmount),
          pendingPayoutAmount: round2(pendingPayoutAmount),
          bookings: paidBookings,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/*          PHASE 3 & 4: PUBLIC DISCOVERY, SLOT HOLD, PAYMENT & ADMIN PAYOUTS */
/* -------------------------------------------------------------------------- */

// GET /api/v1/consultants/public - Approved consultants only
consultantsRouter.get('/public', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter: Record<string, unknown> = { status: 'approved' };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, 'i');
      filter.$or = [{ name: re }, { expertise: re }, { bio: re }];
    }

    const consultants = await ConsultantProfileModel.find(filter)
      .select('name expertise yearsOfExperience bio hourlyRate currency weeklyAvailability blockedDates')
      .sort({ yearsOfExperience: -1, createdAt: -1 })
      .limit(100)
      .lean();

    res.json({ success: true, data: consultants });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/consultants/public/:id/slots?date=YYYY-MM-DD
consultantsRouter.get('/public/:id/slots', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid consultant ID.', 400, 'INVALID_ID'));
    }
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    if (!DATE_RE.test(date)) {
      return next(new AppError('Valid date (YYYY-MM-DD) is required.', 400, 'VALIDATION_ERROR'));
    }

    await expireStaleConsultantHolds();
    const profile = await ConsultantProfileModel.findOne({ _id: req.params.id, status: 'approved' }).lean();
    if (!profile) {
      return next(new AppError('Approved consultant not found.', 404, 'NOT_FOUND'));
    }

    if (profile.blockedDates?.includes(date)) {
      return res.json({ success: true, data: { date, slots: [] } });
    }

    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
    const dayWin = profile.weeklyAvailability?.find((w) => w.dayOfWeek === dayOfWeek && w.enabled);
    if (!dayWin) {
      return res.json({ success: true, data: { date, slots: [] } });
    }

    const dayStart = new Date(`${date}T00:00:00+05:30`);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000);
    const activeBookings = await ConsultantBookingModel.find({
      consultantId: profile._id,
      status: { $in: ['held', 'confirmed', 'completed'] },
      startAt: { $lt: dayEnd },
      endAt: { $gt: dayStart },
    })
      .select('startAt endAt')
      .lean();

    const startMin = timeToMinutes(dayWin.startTime);
    const endMin = timeToMinutes(dayWin.endTime);
    const nowMs = Date.now();
    const slots: Array<{ startTime: string; available: boolean }> = [];

    for (let m = startMin; m + 30 <= endMin; m += 30) {
      const hhmm = minutesToTime(m);
      const { startAt, endAt } = parseSlotWindow(date, hhmm, 30);
      const isPast = startAt.getTime() <= nowMs;
      const overlaps = activeBookings.some(
        (b) => startAt.getTime() < new Date(b.endAt).getTime() && endAt.getTime() > new Date(b.startAt).getTime()
      );
      slots.push({ startTime: hhmm, available: !isPast && !overlaps });
    }

    res.json({ success: true, data: { date, hourlyRate: profile.hourlyRate, currency: profile.currency, slots } });
  } catch (err) {
    next(err);
  }
});

const holdBookingSchema = z.object({
  consultantId: z.string().min(1),
  date: z.string().regex(DATE_RE, 'Date must be YYYY-MM-DD'),
  startTime: z.string().regex(HHMM_RE, 'Start time must be HH:mm in 30-minute steps'),
  durationMinutes: z
    .number()
    .int()
    .min(30, 'Minimum duration is 30 minutes')
    .max(480, 'Maximum duration is 480 minutes')
    .refine((m) => m % 30 === 0, 'Duration must be in 30-minute steps'),
  workDetails: z.string().trim().min(10, 'Please describe your legal matter (min 10 characters).').max(4000),
});

// POST /api/v1/consultants/bookings/hold - 10-minute hold + Razorpay order
consultantsRouter.post(
  '/bookings/hold',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = holdBookingSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            parsed.error.issues[0]?.message || 'Invalid booking request.',
            400,
            'VALIDATION_ERROR',
            parsed.error.flatten()
          )
        );
      }

      const { consultantId, date, startTime, durationMinutes, workDetails } = parsed.data;
      if (!mongoose.Types.ObjectId.isValid(consultantId)) {
        return next(new AppError('Invalid consultant ID.', 400, 'INVALID_ID'));
      }

      await expireStaleConsultantHolds();

      const profile = await ConsultantProfileModel.findOne({ _id: consultantId, status: 'approved' }).lean();
      if (!profile) {
        return next(new AppError('Approved consultant not found.', 404, 'NOT_FOUND'));
      }
      if (String(profile.userId) === req.user!.id) {
        return next(new AppError('You cannot book a consultation with yourself.', 400, 'SELF_BOOKING_NOT_ALLOWED'));
      }

      const { startAt, endAt } = parseSlotWindow(date, startTime, durationMinutes);
      if (startAt.getTime() <= Date.now()) {
        return next(new AppError('Selected consultation time must be in the future.', 400, 'PAST_SLOT'));
      }
      if (!isWithinAvailability(profile, date, startTime, durationMinutes)) {
        return next(
          new AppError('Consultant is not available during the requested date/time window.', 400, 'OUTSIDE_AVAILABILITY')
        );
      }

      const conflict = await ConsultantBookingModel.findOne({
        consultantId: profile._id,
        status: { $in: ['held', 'confirmed', 'completed'] },
        startAt: { $lt: endAt },
        endAt: { $gt: startAt },
      }).lean();

      if (conflict) {
        return next(new AppError('This time slot is already held or booked.', 409, 'SLOT_UNAVAILABLE'));
      }

      const commissionRate = env.consultantCommissionRate;
      const totalAmount = Math.round(((profile.hourlyRate * durationMinutes) / 60) * 100) / 100;
      const commissionAmount = Math.round(totalAmount * commissionRate * 100) / 100;
      const consultantAmount = Math.round((totalAmount - commissionAmount) * 100) / 100;
      const bookingCode = `CNS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const holdExpiresAt = new Date(Date.now() + 10 * 60_000);

      let booking: IConsultantBooking;
      try {
        booking = await ConsultantBookingModel.create({
          bookingCode,
          consultantId: profile._id,
          consultantUserId: profile.userId,
          customerId: new mongoose.Types.ObjectId(req.user!.id),
          date,
          startTime,
          durationMinutes,
          startAt,
          endAt,
          workDetails,
          hourlyRate: profile.hourlyRate,
          totalAmount,
          commissionRate,
          commissionAmount,
          consultantAmount,
          currency: profile.currency || 'INR',
          status: 'held',
          holdExpiresAt,
          payoutStatus: 'pending',
        });
      } catch (dbErr) {
        if ((dbErr as { code?: number }).code === 11000) {
          return next(new AppError('This time slot was just reserved by another user.', 409, 'SLOT_UNAVAILABLE'));
        }
        throw dbErr;
      }

      try {
        const cfg = await getRazorpayConfigAsync();
        const { order, keyId, mode } = await createRazorpayOrder({
          amountPaise: Math.round(totalAmount * 100),
          currency: profile.currency || 'INR',
          receipt: bookingCode,
          mode: cfg.mode,
          notes: {
            bookingId: String(booking._id),
            bookingCode,
            consultantId: String(profile._id),
            customerId: req.user!.id,
          },
        });

        booking.razorpayOrderId = order.id;
        await booking.save();

        res.status(201).json({
          success: true,
          data: {
            booking,
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId,
            mode,
          },
        });
      } catch (rzpErr) {
        await ConsultantBookingModel.deleteOne({ _id: booking._id }).catch(() => {});
        throw rzpErr;
      }
    } catch (err) {
      next(err);
    }
  }
);

/**
 * Shared finalization logic for both client signature verification and Razorpay webhooks.
 * Handles expired holds: if the slot was taken after hold expiry, issues an automatic full refund.
 */
export async function finalizeConsultantBookingPayment(
  booking: IConsultantBooking,
  paymentId: string,
  webhookEventId?: string
): Promise<{ booking: IConsultantBooking; refunded: boolean }> {
  if (webhookEventId) {
    const dedup = await ConsultantBookingModel.updateOne(
      { _id: booking._id, processedWebhookEventIds: { $ne: webhookEventId } },
      { $addToSet: { processedWebhookEventIds: webhookEventId } }
    );
    if (dedup.matchedCount === 0) {
      const latest = (await ConsultantBookingModel.findById(booking._id)) || booking;
      return { booking: latest, refunded: latest.status === 'refunded' };
    }
  }

  if (booking.status === 'confirmed' || booking.status === 'completed' || booking.status === 'refunded') {
    return { booking, refunded: booking.status === 'refunded' };
  }

  const holdStillValid =
    booking.status === 'held' &&
    (!booking.holdExpiresAt || booking.holdExpiresAt.getTime() > Date.now());

  if (!holdStillValid) {
    const taken = await ConsultantBookingModel.findOne({
      _id: { $ne: booking._id },
      consultantId: booking.consultantId,
      status: { $in: ['held', 'confirmed', 'completed'] },
      startAt: { $lt: booking.endAt },
      endAt: { $gt: booking.startAt },
    }).lean();

    if (taken) {
      const refund = await createRazorpayRefund({
        paymentId,
        amountPaise: Math.round(booking.totalAmount * 100),
        notes: { bookingCode: booking.bookingCode, reason: 'hold_expired_slot_taken' },
      });
      booking.status = 'refunded';
      booking.razorpayPaymentId = paymentId;
      booking.refundId = refund.id;
      booking.cancellationReason =
        'Slot hold expired and the slot was taken by another booking; full refund issued.';
      await booking.save();
      return { booking, refunded: true };
    }
  }

  booking.status = 'confirmed';
  booking.razorpayPaymentId = paymentId;
  booking.holdExpiresAt = undefined;
  await booking.save();

  await Promise.all([
    NotificationModel.create({
      userId: booking.consultantUserId,
      type: 'CONSULTATION_CONFIRMED',
      title: `New Consultation Booked: ${booking.bookingCode}`,
      message: `Confirmed consultation on ${booking.date} at ${booking.startTime} (${booking.durationMinutes} min).`,
      link: '/workspace',
    }).catch(() => {}),
    NotificationModel.create({
      userId: booking.customerId,
      type: 'CONSULTATION_CONFIRMED',
      title: `Consultation Confirmed: ${booking.bookingCode}`,
      message: `Your consultation on ${booking.date} at ${booking.startTime} is confirmed.`,
      link: '/workspace',
    }).catch(() => {}),
  ]);

  return { booking, refunded: false };
}

// POST /api/v1/consultants/bookings/:id/verify - Verify Razorpay payment signature
consultantsRouter.post(
  '/bookings/:id/verify',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid booking ID.', 400, 'INVALID_ID'));
      }
      const parsed = z
        .object({
          razorpay_order_id: z.string().min(1),
          razorpay_payment_id: z.string().min(1),
          razorpay_signature: z.string().min(1),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid Razorpay verification payload.', 400, 'VALIDATION_ERROR'));
      }

      const booking = await ConsultantBookingModel.findById(req.params.id);
      if (!booking) return next(new AppError('Booking not found.', 404, 'NOT_FOUND'));
      if (String(booking.customerId) !== req.user!.id) {
        return next(new AppError('Access denied to this booking.', 403, 'FORBIDDEN'));
      }
      if (booking.razorpayOrderId && booking.razorpayOrderId !== parsed.data.razorpay_order_id) {
        return next(new AppError('Order ID mismatch.', 400, 'ORDER_MISMATCH'));
      }

      const validSig = await verifyRazorpayPaymentSignature({
        orderId: parsed.data.razorpay_order_id,
        paymentId: parsed.data.razorpay_payment_id,
        signature: parsed.data.razorpay_signature,
      });
      if (!validSig) {
        return next(new AppError('Invalid Razorpay payment signature.', 400, 'INVALID_SIGNATURE'));
      }

      const result = await finalizeConsultantBookingPayment(booking, parsed.data.razorpay_payment_id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/consultants/bookings/my - Customer booking history & status
consultantsRouter.get(
  '/bookings/my',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await expireStaleConsultantHolds();
      const bookings = await ConsultantBookingModel.find({ customerId: req.user!.id })
        .populate('consultantId', 'name expertise hourlyRate currency')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      res.json({ success: true, data: bookings });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/consultants/admin/bookings - Admin bookings, commission & payouts view
consultantsRouter.get(
  '/admin/bookings',
  authenticate,
  requireAdmin,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await expireStaleConsultantHolds();
      const bookings = await ConsultantBookingModel.find()
        .populate('consultantId', 'name email')
        .populate('customerId', 'fullName email')
        .sort({ createdAt: -1 })
        .limit(300)
        .lean();

      let totalGross = 0;
      let totalCommission = 0;
      let totalConsultantNet = 0;
      let payoutsDue = 0;
      let payoutsPaid = 0;

      for (const b of bookings) {
        if (b.status === 'confirmed' || b.status === 'completed') {
          totalGross += b.totalAmount;
          totalCommission += b.commissionAmount;
          totalConsultantNet += b.consultantAmount;
          if (b.payoutStatus === 'paid') payoutsPaid += b.consultantAmount;
          else payoutsDue += b.consultantAmount;
        }
      }

      const round2 = (n: number) => Math.round(n * 100) / 100;
      res.json({
        success: true,
        data: {
          summary: {
            totalGross: round2(totalGross),
            totalCommission: round2(totalCommission),
            totalConsultantNet: round2(totalConsultantNet),
            payoutsDue: round2(payoutsDue),
            payoutsPaid: round2(payoutsPaid),
          },
          bookings,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/consultants/admin/bookings/:id/payout - Mark consultant payout as paid
consultantsRouter.patch(
  '/admin/bookings/:id/payout',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid booking ID.', 400, 'INVALID_ID'));
      }
      const booking = await ConsultantBookingModel.findById(req.params.id);
      if (!booking) return next(new AppError('Booking not found.', 404, 'NOT_FOUND'));
      if (!['confirmed', 'completed'].includes(booking.status)) {
        return next(new AppError('Only confirmed or completed bookings can be marked paid out.', 400, 'INVALID_STATUS'));
      }

      booking.payoutStatus = 'paid';
      booking.payoutPaidAt = new Date();
      if (typeof req.body?.payoutReference === 'string' && req.body.payoutReference.trim()) {
        booking.payoutReference = req.body.payoutReference.trim().slice(0, 120);
      }
      await booking.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'CONSULTANT_PAYOUT_MARKED_PAID',
        resource: 'CONSULTANT_BOOKING',
        resourceId: String(booking._id),
        details: {
          bookingCode: booking.bookingCode,
          consultantAmount: booking.consultantAmount,
          payoutReference: booking.payoutReference,
        },
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }
);
