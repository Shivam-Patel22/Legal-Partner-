import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import {
  WorkshopModel,
  WorkshopRegistrationModel,
  WorkshopQuestionModel,
} from '../models/workshop.model.js';
import { CompanyModel } from '../models/company.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { authenticate, requireAdmin, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitToUsers } from '../services/realtime.service.js';
import { notifyAdmins } from '../services/adminNotification.service.js';

export const workshopsRouter = Router();

const ORGANIZER_ROLES = [
  'PROVIDER',
  'PROVIDER_ADMIN',
  'PROVIDER_MEMBER',
  'FIRM_USER',
  'LEGAL_CONSULTANT',
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
];

const WEBRTC_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

// ── Public Discovery ──────────────────────────────────────────────────────────
workshopsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const filter: Record<string, unknown> = {
      status: { $in: ['PUBLISHED', 'LIVE'] },
    };
    if (category && category !== 'ALL') filter.category = category;
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { topic: regex }, { description: regex }, { organizerName: regex }];
    }

    const items = await WorkshopModel.find(filter).sort({ scheduledAt: 1 }).limit(100).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.get('/my/registrations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const regs = await WorkshopRegistrationModel.find({
      userId: req.user!.id,
      status: { $ne: 'CANCELLED' },
    })
      .populate('workshopId')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: regs });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.get('/organizer/my', authenticate, requireRole(ORGANIZER_ROLES), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await WorkshopModel.find({ organizerUserId: req.user!.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.get('/admin/list', authenticate, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await WorkshopModel.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid workshop ID', 400, 'INVALID_ID'));
    }
    const workshop = await WorkshopModel.findById(req.params.id).lean();
    if (!workshop) {
      return next(new AppError('Workshop not found', 404, 'NOT_FOUND'));
    }
    res.json({ success: true, data: workshop });
  } catch (err) {
    next(err);
  }
});

// ── Organizer Proposal Creation ───────────────────────────────────────────────
workshopsRouter.post('/', authenticate, requireRole(ORGANIZER_ROLES), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(5).max(200),
      description: z.string().trim().min(15).max(4000),
      topic: z.string().trim().min(3).max(200),
      category: z.enum([
        'STARTUP_LAW',
        'GST_TAXATION',
        'INTELLECTUAL_PROPERTY',
        'EMPLOYMENT_LABOUR',
        'CONTRACTS',
        'DATA_PROTECTION',
        'CORPORATE_COMPLIANCE',
        'OTHER',
      ]),
      objectives: z.string().trim().max(2000).optional(),
      intendedAudience: z.string().trim().max(500).optional(),
      scheduledAt: z.string().min(1),
      durationMinutes: z.number().int().min(15).max(300).default(60),
      language: z.string().trim().max(60).default('English'),
      maxCapacity: z.number().int().min(2).max(500).default(50),
      submitForApproval: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid workshop proposal', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const scheduledDate = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() < Date.now()) {
      return next(new AppError('Workshop date must be in the future', 400, 'INVALID_TIME'));
    }

    let organizerName = req.user!.fullName;
    if (req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)) {
      const comp = await CompanyModel.findById(req.user!.companyId).select('name').lean();
      if (comp?.name) organizerName = comp.name;
    }

    const workshopCode = `WKS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}-${crypto.randomBytes(3).toString('hex')}`;
    const status = parsed.data.submitForApproval ? 'PENDING_APPROVAL' : 'DRAFT';

    const workshop = await WorkshopModel.create({
      workshopCode,
      slug,
      organizerUserId: req.user!.id,
      companyId: req.user!.companyId || undefined,
      organizerName,
      ...parsed.data,
      scheduledAt: scheduledDate,
      isPaid: false,
      feeAmount: 0,
      status,
    });

    if (status === 'PENDING_APPROVAL') {
      try {
        await notifyAdmins({
          category: 'SERVICE',
          priority: 'NORMAL',
          title: 'New Legal Workshop Proposal',
          description: `"${workshop.title}" submitted by ${organizerName} for administrative review.`,
          entityType: 'Workshop',
          entityId: String(workshop._id),
          destinationTab: 'governance',
        });
      } catch {
        // Non-fatal
      }
    }

    res.status(201).json({ success: true, data: workshop });
  } catch (err) {
    next(err);
  }
});

// ── Admin Approval Workflow ───────────────────────────────────────────────────
workshopsRouter.post('/:id/admin-review', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid workshop ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      decision: z.enum(['APPROVE_AND_PUBLISH', 'REJECT', 'REQUEST_CHANGES', 'SUSPEND']),
      notes: z.string().trim().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid review payload', 400, 'VALIDATION_ERROR'));
    }
    if (parsed.data.decision !== 'APPROVE_AND_PUBLISH' && (!parsed.data.notes || parsed.data.notes.length < 5)) {
      return next(new AppError('Reason/notes required (min 5 chars)', 400, 'REASON_REQUIRED'));
    }

    const workshop = await WorkshopModel.findById(req.params.id);
    if (!workshop) {
      return next(new AppError('Workshop not found', 404, 'NOT_FOUND'));
    }

    const statusMap = {
      APPROVE_AND_PUBLISH: 'PUBLISHED',
      REJECT: 'REJECTED',
      REQUEST_CHANGES: 'CHANGES_REQUESTED',
      SUSPEND: 'SUSPENDED',
    } as const;

    workshop.status = statusMap[parsed.data.decision];
    workshop.adminReviewNotes = parsed.data.notes;
    workshop.reviewedBy = new mongoose.Types.ObjectId(req.user!.id);
    workshop.reviewedAt = new Date();
    await workshop.save();

    await NotificationModel.create({
      userId: workshop.organizerUserId,
      type: `WORKSHOP_${workshop.status}`,
      title: `Workshop ${workshop.status.replace('_', ' ')}`,
      message:
        parsed.data.decision === 'APPROVE_AND_PUBLISH'
          ? `Your workshop "${workshop.title}" is now published.`
          : `Admin feedback on "${workshop.title}": ${parsed.data.notes}`,
      link: '/workshops',
    });

    await AuditLogModel.createAuditEntry({
      userId: req.user!.id,
      userEmail: req.user!.email,
      userRole: req.user!.role,
      action: `WORKSHOP_${parsed.data.decision}`,
      resource: 'Workshop',
      resourceId: String(workshop._id),
      details: { title: workshop.title, notes: parsed.data.notes },
    });

    res.json({ success: true, data: workshop });
  } catch (err) {
    next(err);
  }
});

// ── Customer Registration (Atomic Capacity Check & Duplicate Prevention) ──────
workshopsRouter.post('/:id/register', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid workshop ID', 400, 'INVALID_ID'));
    }

    const existing = await WorkshopRegistrationModel.findOne({
      workshopId: req.params.id,
      userId: req.user!.id,
      status: { $ne: 'CANCELLED' },
    }).lean();
    if (existing) {
      return next(new AppError('You are already registered for this workshop', 409, 'ALREADY_REGISTERED'));
    }

    // Atomic seat reservation
    const updatedWorkshop = await WorkshopModel.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ['PUBLISHED', 'LIVE'] },
        $expr: { $lt: ['$registeredCount', '$maxCapacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedWorkshop) {
      const workshop = await WorkshopModel.findById(req.params.id).lean();
      if (!workshop || !['PUBLISHED', 'LIVE'].includes(workshop.status)) {
        return next(new AppError('Workshop is not open for registration', 400, 'WORKSHOP_UNAVAILABLE'));
      }
      return next(new AppError('Workshop has reached maximum capacity', 409, 'CAPACITY_FULL'));
    }

    const reg = await WorkshopRegistrationModel.findOneAndUpdate(
      { workshopId: updatedWorkshop._id, userId: req.user!.id },
      { $set: { status: 'REGISTERED', cancelledAt: undefined } },
      { upsert: true, new: true }
    );

    await NotificationModel.create({
      userId: req.user!.id,
      type: 'WORKSHOP_REGISTERED',
      title: 'Workshop Registration Confirmed',
      message: `You are registered for "${updatedWorkshop.title}" on ${updatedWorkshop.scheduledAt.toISOString().slice(0, 10)}.`,
      link: `/workshops/${String(updatedWorkshop._id)}`,
    });

    res.status(201).json({ success: true, data: { registration: reg, workshop: updatedWorkshop } });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.post('/:id/cancel-registration', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reg = await WorkshopRegistrationModel.findOne({
      workshopId: req.params.id,
      userId: req.user!.id,
      status: { $in: ['REGISTERED', 'ATTENDED'] },
    });
    if (!reg) {
      return next(new AppError('Active registration not found', 404, 'NOT_FOUND'));
    }
    reg.status = 'CANCELLED';
    reg.cancelledAt = new Date();
    await reg.save();

    await WorkshopModel.updateOne(
      { _id: req.params.id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );

    res.json({ success: true, data: reg });
  } catch (err) {
    next(err);
  }
});

// ── Interactive Group Session, WebRTC Signaling, Q&A & Resources ──────────────
workshopsRouter.post('/:id/join', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workshop = await WorkshopModel.findById(req.params.id);
    if (!workshop || !['PUBLISHED', 'LIVE'].includes(workshop.status)) {
      return next(new AppError('Workshop session is not active', 400, 'SESSION_UNAVAILABLE'));
    }

    const isHost = String(workshop.organizerUserId) === req.user!.id;
    if (!isHost) {
      const reg = await WorkshopRegistrationModel.findOne({
        workshopId: workshop._id,
        userId: req.user!.id,
        status: { $in: ['REGISTERED', 'ATTENDED'] },
      });
      if (!reg) {
        return next(new AppError('You must register before joining this workshop', 403, 'NOT_REGISTERED'));
      }
      reg.status = 'ATTENDED';
      reg.joinedAt = reg.joinedAt ?? new Date();
      await reg.save();
    } else if (workshop.status === 'PUBLISHED') {
      workshop.status = 'LIVE';
      await workshop.save();
    }

    const activeRegs = await WorkshopRegistrationModel.find({
      workshopId: workshop._id,
      status: { $in: ['REGISTERED', 'ATTENDED'] },
    })
      .select('userId')
      .lean();
    const peerIds = Array.from(
      new Set([String(workshop.organizerUserId), ...activeRegs.map((r) => String(r.userId))])
    ).filter((id) => id !== req.user!.id);

    emitToUsers(peerIds, 'workshop:signal', {
      workshopId: String(workshop._id),
      fromUserId: req.user!.id,
      signalType: 'peer-joined',
      isHost,
    });

    res.json({
      success: true,
      data: { workshop, isHost, peerIds, iceServers: WEBRTC_ICE_SERVERS },
    });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.post('/:id/signal', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      targetUserId: z.string().min(1),
      signalType: z.enum(['offer', 'answer', 'ice-candidate', 'leave']),
      payload: z.record(z.unknown()).default({}),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid workshop WebRTC signal', 400, 'VALIDATION_ERROR'));
    }

    emitToUsers([parsed.data.targetUserId], 'workshop:signal', {
      workshopId: req.params.id,
      fromUserId: req.user!.id,
      signalType: parsed.data.signalType,
      payload: parsed.data.payload,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.get('/:id/questions', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workshop = await WorkshopModel.findById(req.params.id).select('organizerUserId').lean();
    if (!workshop) return next(new AppError('Workshop not found', 404, 'NOT_FOUND'));

    const isHost = String(workshop.organizerUserId) === req.user!.id;
    const filter: Record<string, unknown> = { workshopId: workshop._id };
    if (!isHost) filter.status = { $ne: 'HIDDEN' };

    const questions = await WorkshopQuestionModel.find(filter)
      .sort({ isPrioritized: -1, createdAt: 1 })
      .lean();
    res.json({ success: true, data: questions });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.post('/:id/questions', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workshop = await WorkshopModel.findById(req.params.id).select('organizerUserId qaOpen').lean();
    if (!workshop) return next(new AppError('Workshop not found', 404, 'NOT_FOUND'));
    if (!workshop.qaOpen) return next(new AppError('Q&A is currently closed by host', 400, 'QA_CLOSED'));

    const isHost = String(workshop.organizerUserId) === req.user!.id;
    if (!isHost) {
      const reg = await WorkshopRegistrationModel.exists({
        workshopId: workshop._id,
        userId: req.user!.id,
        status: { $in: ['REGISTERED', 'ATTENDED'] },
      });
      if (!reg) return next(new AppError('Register to submit questions', 403, 'FORBIDDEN'));
    }

    const schema = z.object({ question: z.string().trim().min(5).max(1000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid question', 400, 'VALIDATION_ERROR'));

    const q = await WorkshopQuestionModel.create({
      workshopId: workshop._id,
      userId: req.user!.id,
      authorName: req.user!.fullName,
      question: parsed.data.question,
    });
    res.status(201).json({ success: true, data: q });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.patch('/:id/questions/:qId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workshop = await WorkshopModel.findById(req.params.id).select('organizerUserId').lean();
    if (!workshop || String(workshop.organizerUserId) !== req.user!.id) {
      return next(new AppError('Only the workshop host can moderate Q&A', 403, 'FORBIDDEN'));
    }
    const schema = z.object({
      status: z.enum(['OPEN', 'ANSWERED', 'HIDDEN']).optional(),
      isPrioritized: z.boolean().optional(),
      answerText: z.string().trim().max(2000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid moderation update', 400, 'VALIDATION_ERROR'));

    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === 'ANSWERED' || parsed.data.answerText) {
      update.status = 'ANSWERED';
      update.answeredAt = new Date();
    }

    const updated = await WorkshopQuestionModel.findOneAndUpdate(
      { _id: req.params.qId, workshopId: workshop._id },
      { $set: update },
      { new: true }
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.post('/:id/resources', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workshop = await WorkshopModel.findById(req.params.id);
    if (!workshop || String(workshop.organizerUserId) !== req.user!.id) {
      return next(new AppError('Only the workshop organizer can upload resources', 403, 'FORBIDDEN'));
    }
    const schema = z.object({ documentId: z.string().min(1), title: z.string().trim().min(2).max(200) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.documentId)) {
      return next(new AppError('Invalid resource payload', 400, 'VALIDATION_ERROR'));
    }
    const doc = await MarketplaceDocumentModel.findById(parsed.data.documentId);
    if (!doc || String(doc.ownerId) !== req.user!.id) {
      return next(new AppError('Document not found or not owned by you', 404, 'NOT_FOUND'));
    }

    workshop.resourceDocs.push({
      documentId: doc._id as mongoose.Types.ObjectId,
      title: parsed.data.title,
      uploadedAt: new Date(),
    });
    await workshop.save();

    res.json({ success: true, data: workshop.resourceDocs });
  } catch (err) {
    next(err);
  }
});

workshopsRouter.get('/:id/attendance', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workshop = await WorkshopModel.findById(req.params.id).select('organizerUserId').lean();
    if (!workshop) return next(new AppError('Workshop not found', 404, 'NOT_FOUND'));
    const isAdmin = req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'PLATFORM_ADMIN';
    if (String(workshop.organizerUserId) !== req.user!.id && !isAdmin) {
      return next(new AppError('Access denied', 403, 'FORBIDDEN'));
    }
    const regs = await WorkshopRegistrationModel.find({ workshopId: workshop._id })
      .populate('userId', 'fullName email')
      .sort({ createdAt: 1 })
      .lean();
    res.json({ success: true, data: regs });
  } catch (err) {
    next(err);
  }
});
