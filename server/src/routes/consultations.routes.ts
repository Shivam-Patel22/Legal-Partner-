import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import {
  ConsultationSessionModel,
  ProviderConsultationScheduleModel,
  type IConsultationSession,
} from '../models/consultationSession.model.js';
import { CompanyModel } from '../models/company.model.js';
import { UserModel } from '../models/user.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitToUsers } from '../services/realtime.service.js';
import { sendBrevoEmail } from '../services/brevoEmail.service.js';
import { notifyAdmins } from '../services/adminNotification.service.js';

export const consultationsRouter = Router();

const WEBRTC_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

async function assertSessionParticipant(sessionId: string, userId: string) {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    throw new AppError('Invalid consultation session ID', 400, 'INVALID_ID');
  }
  const session = await ConsultationSessionModel.findById(sessionId);
  if (!session) {
    throw new AppError('Consultation session not found', 404, 'NOT_FOUND');
  }
  const isCustomer = String(session.customerId) === userId;
  const isProvider = String(session.providerUserId) === userId;
  if (!isCustomer && !isProvider) {
    throw new AppError('You are not an authorized participant of this consultation', 403, 'FORBIDDEN');
  }
  return { session, isCustomer, isProvider };
}

function sanitizeSessionForUser(session: IConsultationSession | Record<string, unknown>, isCustomer: boolean) {
  const obj = typeof (session as IConsultationSession).toObject === 'function'
    ? (session as IConsultationSession).toObject()
    : { ...(session as Record<string, unknown>) };

  const summary = obj.summary as { isPublishedToCustomer?: boolean } | undefined;
  if (isCustomer && summary && !summary.isPublishedToCustomer) {
    delete obj.summary;
  }
  return obj;
}

// ── Availability Management ───────────────────────────────────────────────────
consultationsRouter.get(
  '/availability/:companyId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.companyId)) {
        return next(new AppError('Invalid provider ID', 400, 'INVALID_ID'));
      }
      const company = await CompanyModel.findById(req.params.companyId).select('ownerId name').lean();
      if (!company) {
        return next(new AppError('Provider not found', 404, 'NOT_FOUND'));
      }
      const schedule = await ProviderConsultationScheduleModel.findOne({ userId: company.ownerId }).lean();
      res.json({
        success: true,
        data: schedule ?? {
          meetingDurationMinutes: 30,
          breakMinutes: 10,
          timezone: 'Asia/Kolkata',
          weeklySlots: [1, 2, 3, 4, 5].map((d) => ({
            dayOfWeek: d,
            startTime: '10:00',
            endTime: '18:00',
            enabled: true,
          })),
          blockedDates: [],
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

consultationsRouter.put('/availability', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      meetingDurationMinutes: z.number().int().min(15).max(120).default(30),
      breakMinutes: z.number().int().min(0).max(60).default(10),
      timezone: z.string().trim().min(2).max(64).default('Asia/Kolkata'),
      weeklySlots: z
        .array(
          z.object({
            dayOfWeek: z.number().int().min(0).max(6),
            startTime: z.string().regex(/^\d{2}:\d{2}$/),
            endTime: z.string().regex(/^\d{2}:\d{2}$/),
            enabled: z.boolean(),
          })
        )
        .max(7),
      blockedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(90).default([]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid consultation schedule', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const schedule = await ProviderConsultationScheduleModel.findOneAndUpdate(
      { userId: req.user!.id },
      {
        $set: {
          ...parsed.data,
          userId: req.user!.id,
          companyId: req.user!.companyId || undefined,
        },
      },
      { upsert: true, new: true }
    ).lean();

    res.json({ success: true, data: schedule });
  } catch (err) {
    next(err);
  }
});

// ── Book & Manage Consultation Sessions ───────────────────────────────────────
consultationsRouter.post('/sessions', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      companyId: z.string().min(1),
      scheduledAt: z.string().min(1),
      durationMinutes: z.number().int().min(15).max(180).default(30),
      timezone: z.string().trim().max(64).default('Asia/Kolkata'),
      topic: z.string().trim().min(5).max(300),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.companyId)) {
      return next(new AppError('Invalid consultation booking details', 400, 'VALIDATION_ERROR'));
    }

    const scheduledDate = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() < Date.now() - 5 * 60_000) {
      return next(new AppError('Consultation time must be in the future', 400, 'INVALID_TIME'));
    }

    const company = await CompanyModel.findById(parsed.data.companyId)
      .select('ownerId name verificationStatus isActive')
      .lean();
    if (!company || company.verificationStatus !== 'VERIFIED' || !company.isActive) {
      return next(new AppError('Verified active provider not found', 404, 'PROVIDER_UNAVAILABLE'));
    }

    const schedule = await ProviderConsultationScheduleModel.findOne({ userId: company.ownerId }).lean();
    const dateIso = scheduledDate.toISOString().slice(0, 10);
    if (schedule?.blockedDates?.includes(dateIso)) {
      return next(new AppError('Provider is unavailable on the selected date', 409, 'DATE_BLOCKED'));
    }

    // Check overlapping active session
    const windowEnd = new Date(scheduledDate.getTime() + parsed.data.durationMinutes * 60_000);
    const conflict = await ConsultationSessionModel.findOne({
      providerUserId: company.ownerId,
      status: { $in: ['SCHEDULED', 'WAITING', 'LIVE'] },
      scheduledAt: {
        $gte: new Date(scheduledDate.getTime() - 60 * 60_000),
        $lt: windowEnd,
      },
    }).lean();
    if (conflict) {
      return next(new AppError('Selected consultation slot is already booked', 409, 'SLOT_UNAVAILABLE'));
    }

    const sessionCode = `CSN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const roomToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(windowEnd.getTime() + 4 * 60 * 60_000);

    const session = await ConsultationSessionModel.create({
      sessionCode,
      roomToken,
      sourceType: 'COMPANY_PROVIDER',
      companyId: company._id,
      customerId: req.user!.id,
      providerUserId: company.ownerId,
      scheduledAt: scheduledDate,
      durationMinutes: parsed.data.durationMinutes,
      timezone: parsed.data.timezone,
      topic: parsed.data.topic,
      status: 'SCHEDULED',
      waitingRoomEnabled: true,
      recordingEnabled: false,
      expiresAt,
    });

    await NotificationModel.insertMany([
      {
        userId: req.user!.id,
        type: 'CONSULTATION_BOOKED',
        title: 'Virtual Consultation Confirmed',
        message: `Consultation ${sessionCode} with ${company.name} scheduled for ${scheduledDate.toISOString()}.`,
        link: `/consultations/${String(session._id)}`,
      },
      {
        userId: company.ownerId,
        type: 'CONSULTATION_BOOKED',
        title: 'New Virtual Consultation Scheduled',
        message: `${req.user!.fullName} booked consultation ${sessionCode} (${parsed.data.topic}).`,
        link: `/consultations/${String(session._id)}`,
      },
    ]);

    try {
      const providerUser = await UserModel.findById(company.ownerId).select('email fullName').lean();
      if (req.user!.email) {
        await sendBrevoEmail({
          to: req.user!.email,
          subject: `Virtual Consultation Confirmed (${sessionCode})`,
          htmlContent: `<p>Your virtual consultation with <strong>${company.name}</strong> (${sessionCode}) is confirmed for <strong>${scheduledDate.toISOString()}</strong>.</p>`,
        });
      }
      if (providerUser?.email) {
        await sendBrevoEmail({
          to: providerUser.email,
          subject: `New Consultation Scheduled (${sessionCode})`,
          htmlContent: `<p>${req.user!.fullName} scheduled a virtual consultation (${sessionCode}) for <strong>${scheduledDate.toISOString()}</strong>.</p>`,
        });
      }
    } catch {
      // Best-effort email
    }

    res.status(201).json({ success: true, data: session });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.get('/sessions', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const uid = req.user!.id;
    const isCustomerRole = req.user!.role === 'CUSTOMER' || req.user!.role === 'CANDIDATE';
    const filter = isCustomerRole ? { customerId: uid } : { $or: [{ customerId: uid }, { providerUserId: uid }] };

    const items = await ConsultationSessionModel.find(filter)
      .populate('customerId', 'fullName email')
      .populate('providerUserId', 'fullName email')
      .populate('companyId', 'name slug city')
      .sort({ scheduledAt: -1 })
      .limit(100)
      .lean();

    res.json({
      success: true,
      data: items.map((s) => sanitizeSessionForUser(s, String((s.customerId as { _id?: unknown })?._id || s.customerId) === uid)),
    });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.get('/sessions/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { isCustomer } = await assertSessionParticipant(req.params.id, req.user!.id);
    const populated = await ConsultationSessionModel.findById(req.params.id)
      .populate('customerId', 'fullName email')
      .populate('providerUserId', 'fullName email')
      .populate('companyId', 'name slug city')
      .populate('documentIds', 'fileName mimeType sizeBytes createdAt')
      .lean();
    res.json({
      success: true,
      data: sanitizeSessionForUser(populated!, isCustomer),
    });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/join', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session, isCustomer } = await assertSessionParticipant(req.params.id, req.user!.id);
    if (session.status === 'CANCELLED' || session.status === 'COMPLETED') {
      return next(new AppError(`Consultation is already ${session.status.toLowerCase()}`, 400, 'SESSION_CLOSED'));
    }
    if (session.expiresAt.getTime() < Date.now()) {
      return next(new AppError('Consultation room link has expired', 410, 'SESSION_EXPIRED'));
    }

    const tokenParam = typeof req.body?.roomToken === 'string' ? req.body.roomToken.trim() : '';
    if (tokenParam && tokenParam !== session.roomToken) {
      return next(new AppError('Invalid consultation room token', 403, 'INVALID_ROOM_TOKEN'));
    }

    session.participantsJoined.push({
      userId: new mongoose.Types.ObjectId(req.user!.id),
      role: req.user!.role,
      joinedAt: new Date(),
    });
    if (session.status === 'SCHEDULED' || session.status === 'WAITING') {
      const uniqueUsers = new Set(session.participantsJoined.map((p) => String(p.userId)));
      session.status = uniqueUsers.size >= 2 ? 'LIVE' : 'WAITING';
      if (session.status === 'LIVE' && !session.startedAt) {
        session.startedAt = new Date();
      }
    }
    await session.save();

    const peerUserId = isCustomer ? String(session.providerUserId) : String(session.customerId);
    emitToUsers([peerUserId], 'consultation:signal', {
      sessionId: String(session._id),
      fromUserId: req.user!.id,
      signalType: 'peer-joined',
      status: session.status,
    });

    res.json({
      success: true,
      data: {
        session: sanitizeSessionForUser(session, isCustomer),
        peerUserId,
        iceServers: WEBRTC_ICE_SERVERS,
      },
    });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/signal', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session, isCustomer } = await assertSessionParticipant(req.params.id, req.user!.id);
    const schema = z.object({
      signalType: z.enum(['offer', 'answer', 'ice-candidate', 'leave', 'media-state']),
      payload: z.record(z.unknown()).default({}),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid WebRTC signal payload', 400, 'VALIDATION_ERROR'));
    }

    const peerUserId = isCustomer ? String(session.providerUserId) : String(session.customerId);
    emitToUsers([peerUserId], 'consultation:signal', {
      sessionId: String(session._id),
      fromUserId: req.user!.id,
      signalType: parsed.data.signalType,
      payload: parsed.data.payload,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/end', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session, isCustomer } = await assertSessionParticipant(req.params.id, req.user!.id);
    session.status = 'COMPLETED';
    session.endedAt = new Date();
    await session.save();

    const peerUserId = isCustomer ? String(session.providerUserId) : String(session.customerId);
    emitToUsers([peerUserId], 'consultation:signal', {
      sessionId: String(session._id),
      fromUserId: req.user!.id,
      signalType: 'session-ended',
    });

    res.json({ success: true, data: session });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.patch('/sessions/:id/reschedule', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session, isCustomer } = await assertSessionParticipant(req.params.id, req.user!.id);
    if (session.status === 'COMPLETED' || session.status === 'CANCELLED') {
      return next(new AppError('Cannot reschedule a closed consultation', 400, 'INVALID_STATE'));
    }
    const schema = z.object({
      scheduledAt: z.string().min(1),
      reason: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid reschedule payload', 400, 'VALIDATION_ERROR'));
    }
    const nextDate = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(nextDate.getTime()) || nextDate.getTime() < Date.now()) {
      return next(new AppError('New consultation time must be in the future', 400, 'INVALID_TIME'));
    }

    session.scheduledAt = nextDate;
    session.rescheduleReason = parsed.data.reason;
    session.expiresAt = new Date(nextDate.getTime() + (session.durationMinutes + 240) * 60_000);
    await session.save();

    const peerUserId = isCustomer ? String(session.providerUserId) : String(session.customerId);
    await NotificationModel.create({
      userId: peerUserId,
      type: 'CONSULTATION_RESCHEDULED',
      title: 'Consultation Rescheduled',
      message: `Consultation ${session.sessionCode} moved to ${nextDate.toISOString()}.`,
      link: `/consultations/${String(session._id)}`,
    });

    res.json({ success: true, data: session });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/cancel', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session, isCustomer } = await assertSessionParticipant(req.params.id, req.user!.id);
    const schema = z.object({ reason: z.string().trim().min(3).max(500) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Cancellation reason required', 400, 'VALIDATION_ERROR'));
    }
    session.status = 'CANCELLED';
    session.cancellationReason = parsed.data.reason;
    await session.save();

    const peerUserId = isCustomer ? String(session.providerUserId) : String(session.customerId);
    await NotificationModel.create({
      userId: peerUserId,
      type: 'CONSULTATION_CANCELLED',
      title: 'Consultation Cancelled',
      message: `Consultation ${session.sessionCode} was cancelled: ${parsed.data.reason}`,
      link: '/workspace?tab=consultations',
    });

    res.json({ success: true, data: session });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/documents', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session } = await assertSessionParticipant(req.params.id, req.user!.id);
    const schema = z.object({ documentId: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.documentId)) {
      return next(new AppError('Invalid document ID', 400, 'INVALID_ID'));
    }
    const doc = await MarketplaceDocumentModel.findById(parsed.data.documentId);
    if (!doc || String(doc.ownerId) !== req.user!.id) {
      return next(new AppError('Document not found or not owned by you', 404, 'NOT_FOUND'));
    }
    if (!session.documentIds.some((id) => String(id) === String(doc._id))) {
      session.documentIds.push(doc._id as mongoose.Types.ObjectId);
      await session.save();
    }
    res.json({ success: true, data: session.documentIds });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/summary', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session, isProvider } = await assertSessionParticipant(req.params.id, req.user!.id);
    if (!isProvider) {
      return next(new AppError('Only the legal professional can submit the consultation summary', 403, 'FORBIDDEN'));
    }
    const schema = z.object({
      mainDiscussionPoints: z.string().trim().min(5).max(4000),
      customerRequirement: z.string().trim().min(3).max(2000),
      documentsRequested: z.array(z.string().trim().max(300)).max(20).default([]),
      recommendedNextSteps: z.string().trim().min(5).max(3000),
      followUpRecommendations: z.string().trim().max(2000).optional(),
      isPublishedToCustomer: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid consultation summary', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    session.summary = {
      ...parsed.data,
      submittedBy: new mongoose.Types.ObjectId(req.user!.id),
      submittedAt: new Date(),
    };
    await session.save();

    if (parsed.data.isPublishedToCustomer) {
      await NotificationModel.create({
        userId: session.customerId,
        type: 'CONSULTATION_SUMMARY_READY',
        title: 'Consultation Summary Available',
        message: `Your consultation summary for ${session.sessionCode} has been published.`,
        link: `/consultations/${String(session._id)}`,
      });
    }

    res.json({ success: true, data: session.summary });
  } catch (err) {
    next(err);
  }
});

consultationsRouter.post('/sessions/:id/report', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session } = await assertSessionParticipant(req.params.id, req.user!.id);
    const schema = z.object({ reason: z.string().trim().min(5).max(1000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Report reason required', 400, 'VALIDATION_ERROR'));
    }
    session.reportedBy = new mongoose.Types.ObjectId(req.user!.id);
    session.reportReason = parsed.data.reason;
    await session.save();

    await notifyAdmins({
      category: 'REQUEST',
      priority: 'HIGH',
      title: 'Consultation Session Reported',
      description: `Consultation ${session.sessionCode} was reported: ${parsed.data.reason}`,
      entityType: 'ConsultationSession',
      entityId: String(session._id),
      destinationTab: 'governance',
    });

    await AuditLogModel.createAuditEntry({
      userId: req.user!.id,
      userEmail: req.user!.email,
      userRole: req.user!.role,
      action: 'CONSULTATION_REPORTED',
      resource: 'ConsultationSession',
      resourceId: String(session._id),
      details: { sessionCode: session.sessionCode, reason: parsed.data.reason },
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Admin metadata-only monitoring (does not expose confidential summaries or private docs)
consultationsRouter.get('/admin/monitoring', authenticate, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sessions = await ConsultationSessionModel.find()
      .select('sessionCode sourceType status scheduledAt durationMinutes reportedBy reportReason createdAt')
      .populate('customerId', 'fullName email')
      .populate('providerUserId', 'fullName email')
      .sort({ scheduledAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: sessions });
  } catch (err) {
    next(err);
  }
});
