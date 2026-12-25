import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  BusinessComplianceProfileModel,
  ComplianceRuleModel,
  ComplianceEventModel,
  type IBusinessComplianceProfile,
  type IComplianceRule,
} from '../models/businessCompliance.model.js';
import { UserModel } from '../models/user.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { sendBrevoEmail } from '../services/brevoEmail.service.js';

export const businessComplianceRouter = Router();

function computeDueDatesForRule(rule: IComplianceRule, horizonMonths = 12): Date[] {
  const now = new Date();
  const dates: Date[] = [];

  if (rule.frequency === 'MONTHLY') {
    for (let i = 0; i < horizonMonths; i++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, rule.dueDay));
      if (d.getTime() >= now.getTime() - 2 * 86400_000) dates.push(d);
    }
  } else if (rule.frequency === 'QUARTERLY') {
    const quarterMonths = [0, 3, 6, 9];
    for (let yOffset = 0; yOffset <= 1; yOffset++) {
      for (const m of quarterMonths) {
        const d = new Date(Date.UTC(now.getUTCFullYear() + yOffset, m, rule.dueDay));
        if (
          d.getTime() >= now.getTime() - 2 * 86400_000 &&
          d.getTime() <= now.getTime() + horizonMonths * 31 * 86400_000
        ) {
          dates.push(d);
        }
      }
    }
  } else {
    const monthIdx = (rule.dueMonth ?? 9) - 1;
    for (let yOffset = 0; yOffset <= 1; yOffset++) {
      const d = new Date(Date.UTC(now.getUTCFullYear() + yOffset, monthIdx, rule.dueDay));
      if (
        d.getTime() >= now.getTime() - 2 * 86400_000 &&
        d.getTime() <= now.getTime() + 400 * 86400_000
      ) {
        dates.push(d);
      }
    }
  }
  return dates;
}

function classifyEventStatus(dueDate: Date, currentStatus: string): 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'COMPLETED' | 'DISMISSED' {
  if (currentStatus === 'COMPLETED' || currentStatus === 'DISMISSED') {
    return currentStatus;
  }
  const diffDays = Math.ceil((dueDate.getTime() - Date.now()) / 86400_000);
  if (diffDays < 0) return 'OVERDUE';
  if (diffDays <= 14) return 'DUE_SOON';
  return 'UPCOMING';
}

async function syncEventsForProfile(profile: IBusinessComplianceProfile): Promise<number> {
  const approvedRules = await ComplianceRuleModel.find({
    verificationStatus: 'APPROVED',
    isActive: true,
    applicableEntityTypes: profile.entityType,
  }).lean();

  let createdCount = 0;
  for (const rule of approvedRules) {
    if (rule.requiresGst && !profile.gstRegistered) continue;
    const matchesState =
      rule.applicableStates.includes('ALL') ||
      rule.applicableStates.some((s) => s.toLowerCase() === profile.state.toLowerCase());
    if (!matchesState) continue;

    const dueDates = computeDueDatesForRule(rule as unknown as IComplianceRule);
    for (const dueDate of dueDates) {
      const res = await ComplianceEventModel.updateOne(
        { profileId: profile._id, ruleId: rule._id, dueDate },
        {
          $setOnInsert: {
            profileId: profile._id,
            userId: profile.userId,
            ruleId: rule._id,
            title: rule.title,
            category: rule.category,
            sourceTitle: rule.sourceTitle,
            sourceUrl: rule.sourceUrl,
            dueDate,
            status: classifyEventStatus(dueDate, 'UPCOMING'),
            remindersSent: [],
          },
        },
        { upsert: true }
      );
      if (res.upsertedCount > 0) createdCount++;
    }
  }
  return createdCount;
}

// ── Customer Profile & Calendar Endpoints ─────────────────────────────────────
businessComplianceRouter.get('/profile', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await BusinessComplianceProfileModel.findOne({ userId: req.user!.id }).lean();
    res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
});

businessComplianceRouter.put('/profile', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      companyName: z.string().trim().min(2).max(180),
      entityType: z.enum(['PRIVATE_LIMITED', 'LLP', 'OPC', 'PARTNERSHIP', 'PROPRIETORSHIP']),
      industry: z.string().trim().min(2).max(120),
      state: z.string().trim().min(2).max(100),
      gstRegistered: z.boolean().default(false),
      employeeCountBand: z.enum(['1-10', '11-50', '51-200', '200+']).default('1-10'),
      financialYearEnd: z.enum(['MARCH_31', 'DECEMBER_31']).default('MARCH_31'),
      emailRemindersEnabled: z.boolean().default(true),
      reminderDaysBefore: z.array(z.number().int().min(0).max(90)).max(6).default([30, 14, 7, 1]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid compliance profile', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const profile = await BusinessComplianceProfileModel.findOneAndUpdate(
      { userId: req.user!.id },
      { $set: { ...parsed.data, userId: req.user!.id } },
      { upsert: true, new: true }
    );

    const eventsGenerated = await syncEventsForProfile(profile);
    res.json({ success: true, data: { profile, eventsGenerated } });
  } catch (err) {
    next(err);
  }
});

businessComplianceRouter.get('/events', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await BusinessComplianceProfileModel.findOne({ userId: req.user!.id });
    if (!profile) {
      return res.json({ success: true, data: [] });
    }
    await syncEventsForProfile(profile);

    const events = await ComplianceEventModel.find({ userId: req.user!.id })
      .sort({ dueDate: 1 })
      .limit(200)
      .lean();

    const normalized = events.map((ev) => ({
      ...ev,
      status: classifyEventStatus(new Date(ev.dueDate), ev.status),
    }));

    res.json({ success: true, data: normalized });
  } catch (err) {
    next(err);
  }
});

businessComplianceRouter.patch('/events/:eventId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.eventId)) {
      return next(new AppError('Invalid event ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      status: z.enum(['UPCOMING', 'COMPLETED', 'DISMISSED']),
      notes: z.string().trim().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid event update', 400, 'VALIDATION_ERROR'));
    }

    const ev = await ComplianceEventModel.findOne({ _id: req.params.eventId, userId: req.user!.id });
    if (!ev) {
      return next(new AppError('Compliance event not found', 404, 'NOT_FOUND'));
    }

    ev.status =
      parsed.data.status === 'UPCOMING'
        ? classifyEventStatus(ev.dueDate, 'UPCOMING')
        : parsed.data.status;
    ev.completedAt = parsed.data.status === 'COMPLETED' ? new Date() : undefined;
    if (parsed.data.notes !== undefined) ev.notes = parsed.data.notes;
    await ev.save();

    res.json({ success: true, data: ev });
  } catch (err) {
    next(err);
  }
});

// ── Admin Rule Management (Source-Cited & Approval-Gated) ─────────────────────
businessComplianceRouter.get('/admin/rules', authenticate, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rules = await ComplianceRuleModel.find().sort({ updatedAt: -1 }).lean();
    res.json({ success: true, data: rules });
  } catch (err) {
    next(err);
  }
});

businessComplianceRouter.post('/admin/rules', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      ruleCode: z.string().trim().min(2).max(40),
      title: z.string().trim().min(3).max(200),
      description: z.string().trim().max(1500).optional(),
      category: z.enum(['TAX_GST', 'ROC_MCA', 'LABOUR', 'STATUTORY', 'OTHER']),
      applicableEntityTypes: z.array(z.enum(['PRIVATE_LIMITED', 'LLP', 'OPC', 'PARTNERSHIP', 'PROPRIETORSHIP'])).min(1),
      applicableStates: z.array(z.string().trim().min(1)).default(['ALL']),
      requiresGst: z.boolean().default(false),
      frequency: z.enum(['MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_TIME']),
      dueDay: z.number().int().min(1).max(31),
      dueMonth: z.number().int().min(1).max(12).optional(),
      sourceTitle: z.string().trim().min(3).max(200),
      sourceUrl: z.string().trim().url().max(500),
      penaltySummary: z.string().trim().max(500).optional(),
      verificationStatus: z.enum(['DRAFT', 'APPROVED']).default('DRAFT'),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid compliance rule', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const rule = await ComplianceRuleModel.create({
      ...parsed.data,
      ruleCode: parsed.data.ruleCode.toUpperCase(),
      lastVerifiedAt: parsed.data.verificationStatus === 'APPROVED' ? new Date() : undefined,
      approvedBy: parsed.data.verificationStatus === 'APPROVED' ? req.user!.id : undefined,
      approvedAt: parsed.data.verificationStatus === 'APPROVED' ? new Date() : undefined,
      isActive: true,
    });

    await AuditLogModel.createAuditEntry({
      userId: req.user!.id,
      userEmail: req.user!.email,
      userRole: req.user!.role,
      action: 'COMPLIANCE_RULE_CREATED',
      resource: 'ComplianceRule',
      resourceId: String(rule._id),
      details: { ruleCode: rule.ruleCode, verificationStatus: rule.verificationStatus },
    });

    res.status(201).json({ success: true, data: rule });
  } catch (err) {
    next(err);
  }
});

businessComplianceRouter.patch('/admin/rules/:ruleId', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.ruleId)) {
      return next(new AppError('Invalid rule ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      verificationStatus: z.enum(['DRAFT', 'APPROVED', 'ARCHIVED']).optional(),
      isActive: z.boolean().optional(),
      sourceUrl: z.string().trim().url().optional(),
      sourceTitle: z.string().trim().min(3).max(200).optional(),
      title: z.string().trim().min(3).max(200).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid rule update', 400, 'VALIDATION_ERROR'));
    }

    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.verificationStatus === 'APPROVED') {
      update.approvedBy = req.user!.id;
      update.approvedAt = new Date();
      update.lastVerifiedAt = new Date();
    }

    const rule = await ComplianceRuleModel.findByIdAndUpdate(
      req.params.ruleId,
      { $set: update },
      { new: true }
    );
    if (!rule) {
      return next(new AppError('Rule not found', 404, 'NOT_FOUND'));
    }

    res.json({ success: true, data: rule });
  } catch (err) {
    next(err);
  }
});

// ── Idempotent Reminder Dispatcher (Render/Vercel Cron Compatible) ────────────
businessComplianceRouter.post('/cron/send-reminders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const providedSecret = req.get('x-cron-secret')?.trim();

    if (cronSecret && providedSecret === cronSecret) {
      // Authorized via cron secret
    } else {
      // Otherwise require authenticated admin
      await new Promise<void>((resolve, reject) => {
        authenticate(req, res, (err?: unknown) => {
          if (err) return reject(err);
          requireAdmin(req, res, (err2?: unknown) => {
            if (err2) return reject(err2);
            resolve();
          });
        });
      });
    }

    const now = Date.now();
    const horizon = new Date(now + 31 * 86400_000);
    const candidates = await ComplianceEventModel.find({
      status: { $in: ['UPCOMING', 'DUE_SOON'] },
      dueDate: { $gte: new Date(now - 86400_000), $lte: horizon },
    }).lean();

    let sentCount = 0;
    for (const ev of candidates) {
      const profile = await BusinessComplianceProfileModel.findById(ev.profileId).lean();
      if (!profile || !profile.emailRemindersEnabled) continue;

      const daysRemaining = Math.max(0, Math.ceil((new Date(ev.dueDate).getTime() - now) / 86400_000));
      const matchingThreshold = (profile.reminderDaysBefore || [30, 14, 7, 1]).find(
        (d) => daysRemaining <= d && !(ev.remindersSent || []).includes(d)
      );
      if (matchingThreshold === undefined) continue;

      // Atomically claim reminder slot so parallel cron calls never double-send
      const claimed = await ComplianceEventModel.updateOne(
        { _id: ev._id, remindersSent: { $ne: matchingThreshold } },
        { $addToSet: { remindersSent: matchingThreshold } }
      );
      if (claimed.modifiedCount === 0) continue;

      await NotificationModel.create({
        userId: ev.userId,
        type: 'COMPLIANCE_REMINDER',
        title: `Compliance Due in ${daysRemaining} Day(s): ${ev.title}`,
        message: `Due on ${new Date(ev.dueDate).toISOString().slice(0, 10)}. Source: ${ev.sourceTitle}.`,
        link: '/workspace?tab=compliance',
      });

      const user = await UserModel.findById(ev.userId).select('email fullName').lean();
      if (user?.email) {
        try {
          await sendBrevoEmail({
            to: user.email,
            subject: `Compliance Reminder: ${ev.title} due ${new Date(ev.dueDate).toISOString().slice(0, 10)}`,
            htmlContent: `<p>Hello ${user.fullName},</p><p>Your compliance obligation <strong>${ev.title}</strong> for <strong>${profile.companyName}</strong> is due on <strong>${new Date(ev.dueDate).toISOString().slice(0, 10)}</strong> (${daysRemaining} day(s) remaining).</p><p>Reference: <a href="${ev.sourceUrl}">${ev.sourceTitle}</a></p>`,
          });
        } catch {
          // Email delivery is best-effort if BREVO_API_KEY is not configured in local/test
        }
      }

      sentCount++;
    }

    res.json({ success: true, data: { scanned: candidates.length, remindersDispatched: sentCount } });
  } catch (err) {
    next(err);
  }
});
