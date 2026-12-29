import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import mongoose, { type FilterQuery } from 'mongoose';
import { z } from 'zod';
import { authenticate, invalidateAuthCache } from '../middleware/auth.middleware.js';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  getUserSubscription,
  requireFeature,
} from '../middleware/subscription.middleware.js';
import {
  DOCUMENT_TEMPLATES,
  SUBSCRIPTION_FEATURE_CATALOG,
} from '../config/subscriptionFeatures.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { practiceCrmRouter } from './practiceCrm.routes.js';
import { NotificationModel } from '../models/notification.model.js';
import {
  PracticeAppointmentModel,
  PracticeBillingDocModel,
  PracticeCustomRoleModel,
  PracticeDashboardConfigModel,
  PracticeDepartmentModel,
  PracticeFollowUpModel,
  PracticeTaskModel,
  type IPracticeTask,
} from '../models/practice.model.js';
import {
  buildPracticeBillingPdf,
  buildReportPdf,
  buildTemplatePdf,
  toCsv,
} from '../utils/practiceDocuments.js';

export const practiceRouter = Router();

practiceRouter.use(authenticate);
practiceRouter.use(practiceCrmRouter);

function getUserScope(req: Request) {
  const userId = new mongoose.Types.ObjectId(req.user!.id);
  const organizationId =
    req.user?.companyId && mongoose.Types.ObjectId.isValid(req.user.companyId)
      ? new mongoose.Types.ObjectId(req.user.companyId)
      : undefined;
  return { userId, organizationId };
}

function buildOwnerOrOrgFilter(req: Request): FilterQuery<IPracticeTask> {
  const { userId, organizationId } = getUserScope(req);
  if (organizationId) {
    return { $or: [{ ownerId: userId }, { organizationId }, { assignedTo: userId }] };
  }
  return { ownerId: userId };
}

/* -------------------------------------------------------------------------- */
/* 0. ENTITLEMENTS & DASHBOARD SUMMARY (Starter+)                             */
/* -------------------------------------------------------------------------- */

practiceRouter.get('/entitlements', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const subscription = await getUserSubscription(req.user!.id, req.user!.role);
    res.json({
      success: true,
      data: {
        subscription,
        catalog: SUBSCRIPTION_FEATURE_CATALOG,
      },
    });
  } catch (err) {
    next(err);
  }
});

practiceRouter.get(
  '/dashboard',
  requireFeature('basicDashboard'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, organizationId } = getUserScope(req);
      const taskFilter = buildOwnerOrOrgFilter(req);
      const apptFilter = organizationId ? { $or: [{ userId }, { organizationId }] } : { userId };

      const [totalTasks, completedTasks, overdueTasks, upcomingAppointments, pendingFollowUps] =
        await Promise.all([
          PracticeTaskModel.countDocuments(taskFilter),
          PracticeTaskModel.countDocuments({ ...taskFilter, status: 'COMPLETED' }),
          PracticeTaskModel.countDocuments({
            ...taskFilter,
            status: { $in: ['TODO', 'IN_PROGRESS'] },
            dueDate: { $lt: new Date() },
          }),
          PracticeAppointmentModel.countDocuments({
            ...apptFilter,
            status: 'SCHEDULED',
            startsAt: { $gte: new Date() },
          }),
          PracticeFollowUpModel.countDocuments({
            userId,
            status: { $in: ['PENDING', 'RESCHEDULED'] },
          }),
        ]);

      res.json({
        success: true,
        data: {
          totalTasks,
          completedTasks,
          pendingTasks: Math.max(0, totalTasks - completedTasks),
          overdueTasks,
          upcomingAppointments,
          pendingFollowUps,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 1. TASKS (Starter+) & INTERNAL COMMENTS (Firm+)                            */
/* -------------------------------------------------------------------------- */

const taskBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).default('TODO'),
  dueDate: z.string().optional(),
  assignedTo: z.string().optional(),
  departmentId: z.string().optional(),
});

practiceRouter.get(
  '/tasks',
  requireFeature('basicTaskManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filter: Record<string, unknown> = { ...buildOwnerOrOrgFilter(req) };
      if (typeof req.query.status === 'string' && req.query.status) {
        filter.status = req.query.status.toUpperCase();
      }
      if (typeof req.query.priority === 'string' && req.query.priority) {
        filter.priority = req.query.priority.toUpperCase();
      }
      if (typeof req.query.search === 'string' && req.query.search.trim()) {
        const re = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.title = re;
      }

      const tasks = await PracticeTaskModel.find(filter)
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(100)
        .lean();

      res.json({ success: true, data: tasks });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/tasks',
  requireFeature('basicTaskManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = taskBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid task payload.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { userId, organizationId } = getUserScope(req);
      const sub = await getUserSubscription(req.user!.id, req.user!.role);

      // Assigning to someone else requires Firm+ taskAssignment feature
      let assignedTo: mongoose.Types.ObjectId | undefined;
      if (parsed.data.assignedTo && mongoose.Types.ObjectId.isValid(parsed.data.assignedTo)) {
        if (
          parsed.data.assignedTo !== req.user!.id &&
          !sub.enabledFeatures.includes('taskAssignment')
        ) {
          return next(
            new AppError(
              'Assigning tasks to team members requires the FIRM plan or higher.',
              403,
              'SUBSCRIPTION_FEATURE_LOCKED',
              { requiredPlan: 'firm', featureKey: 'taskAssignment' }
            )
          );
        }
        assignedTo = new mongoose.Types.ObjectId(parsed.data.assignedTo);
      }

      const task = await PracticeTaskModel.create({
        title: parsed.data.title,
        description: parsed.data.description,
        priority: parsed.data.priority,
        status: parsed.data.status,
        dueDate: parsed.data.dueDate && !Number.isNaN(Date.parse(parsed.data.dueDate))
          ? new Date(parsed.data.dueDate)
          : undefined,
        ownerId: userId,
        organizationId,
        assignedBy: assignedTo ? userId : undefined,
        assignedTo: assignedTo || userId,
        departmentId:
          parsed.data.departmentId && mongoose.Types.ObjectId.isValid(parsed.data.departmentId)
            ? new mongoose.Types.ObjectId(parsed.data.departmentId)
            : undefined,
      });

      if (assignedTo && String(assignedTo) !== req.user!.id) {
        void NotificationModel.create({
          userId: assignedTo,
          type: 'TASK_ASSIGNED',
          title: `New Task Assigned: ${task.title}`,
          message: `${req.user!.fullName || req.user!.email} assigned a ${task.priority} priority task to you.`,
          link: '/workspace?tab=invoices',
        }).catch(() => {});
      }

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PRACTICE_TASK_CREATED',
        resource: 'PRACTICE_TASK',
        resourceId: String(task._id),
        details: { title: task.title, priority: task.priority },
        status: 'SUCCESS',
      }).catch(() => {});

      res.status(201).json({ success: true, data: task });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.patch(
  '/tasks/:id',
  requireFeature('basicTaskManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid task ID.', 400, 'INVALID_ID'));
      }
      const parsed = taskBodySchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid task update.', 400, 'VALIDATION_ERROR'));
      }

      const task = await PracticeTaskModel.findOne({ _id: req.params.id, ...buildOwnerOrOrgFilter(req) });
      if (!task) {
        return next(new AppError('Task not found or access denied.', 404, 'NOT_FOUND'));
      }

      if (parsed.data.title !== undefined) task.title = parsed.data.title;
      if (parsed.data.description !== undefined) task.description = parsed.data.description;
      if (parsed.data.priority !== undefined) task.priority = parsed.data.priority;
      if (parsed.data.dueDate !== undefined) {
        task.dueDate =
          parsed.data.dueDate && !Number.isNaN(Date.parse(parsed.data.dueDate))
            ? new Date(parsed.data.dueDate)
            : undefined;
      }
      if (parsed.data.status !== undefined) {
        task.status = parsed.data.status;
        if (parsed.data.status === 'COMPLETED' && !task.completedAt) {
          task.completedAt = new Date();
        }
      }
      await task.save();
      res.json({ success: true, data: task });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.delete(
  '/tasks/:id',
  requireFeature('basicTaskManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid task ID.', 400, 'INVALID_ID'));
      }
      const deleted = await PracticeTaskModel.findOneAndDelete({
        _id: req.params.id,
        ...buildOwnerOrOrgFilter(req),
      });
      if (!deleted) {
        return next(new AppError('Task not found or access denied.', 404, 'NOT_FOUND'));
      }
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/tasks/:id/comments',
  requireFeature('internalComments'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bodySchema = z.object({ body: z.string().trim().min(1).max(1000) });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success || !mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Valid task ID and comment body required.', 400, 'VALIDATION_ERROR'));
      }
      const task = await PracticeTaskModel.findOne({ _id: req.params.id, ...buildOwnerOrOrgFilter(req) });
      if (!task) {
        return next(new AppError('Task not found or access denied.', 404, 'NOT_FOUND'));
      }
      task.comments.push({
        authorId: new mongoose.Types.ObjectId(req.user!.id),
        authorName: req.user!.fullName || req.user!.email,
        body: parsed.data.body,
        createdAt: new Date(),
      });
      await task.save();
      res.status(201).json({ success: true, data: task.comments });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 2. APPOINTMENTS & CALENDAR (Starter+)                                      */
/* -------------------------------------------------------------------------- */

const appointmentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  clientName: z.string().trim().max(150).optional(),
  startsAt: z.string().min(1),
  endsAt: z.string().optional(),
  location: z.string().trim().max(200).optional(),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED']).default('SCHEDULED'),
  notes: z.string().trim().max(1000).optional(),
});

practiceRouter.get(
  '/appointments',
  requireFeature('appointmentManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, organizationId } = getUserScope(req);
      const filter = organizationId ? { $or: [{ userId }, { organizationId }] } : { userId };
      const items = await PracticeAppointmentModel.find(filter).sort({ startsAt: 1 }).limit(100).lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/appointments',
  requireFeature('appointmentManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = appointmentSchema.safeParse(req.body);
      if (!parsed.success || Number.isNaN(Date.parse(parsed.data.startsAt))) {
        return next(new AppError('Valid appointment title and startsAt required.', 400, 'VALIDATION_ERROR'));
      }
      const { userId, organizationId } = getUserScope(req);
      const created = await PracticeAppointmentModel.create({
        userId,
        organizationId,
        assignedTo: userId,
        title: parsed.data.title,
        clientName: parsed.data.clientName,
        startsAt: new Date(parsed.data.startsAt),
        endsAt: parsed.data.endsAt && !Number.isNaN(Date.parse(parsed.data.endsAt))
          ? new Date(parsed.data.endsAt)
          : undefined,
        location: parsed.data.location,
        status: parsed.data.status,
        notes: parsed.data.notes,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.patch(
  '/appointments/:id',
  requireFeature('appointmentManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid appointment ID.', 400, 'INVALID_ID'));
      }
      const parsed = appointmentSchema
        .partial()
        .refine(
          (d) =>
            d.title !== undefined ||
            d.clientName !== undefined ||
            d.startsAt !== undefined ||
            d.endsAt !== undefined ||
            d.location !== undefined ||
            d.status !== undefined ||
            d.notes !== undefined,
          { message: 'Provide at least one appointment field to update.' }
        )
        .safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            parsed.error.issues[0]?.message || 'Invalid appointment update details.',
            400,
            'VALIDATION_ERROR'
          )
        );
      }

      const { userId, organizationId } = getUserScope(req);
      const scopeFilter = organizationId
        ? { _id: req.params.id, $or: [{ userId }, { organizationId }] }
        : { _id: req.params.id, userId };
      const existing = await PracticeAppointmentModel.findOne(scopeFilter);
      if (!existing) {
        return next(new AppError('Appointment not found or access denied.', 404, 'NOT_FOUND'));
      }

      if (parsed.data.startsAt !== undefined) {
        if (Number.isNaN(Date.parse(parsed.data.startsAt))) {
          return next(new AppError('Invalid startsAt timestamp.', 400, 'INVALID_DATE'));
        }
        existing.startsAt = new Date(parsed.data.startsAt);
      }
      if (parsed.data.endsAt !== undefined) {
        if (Number.isNaN(Date.parse(parsed.data.endsAt))) {
          return next(new AppError('Invalid endsAt timestamp.', 400, 'INVALID_DATE'));
        }
        existing.endsAt = new Date(parsed.data.endsAt);
      }
      if (existing.endsAt && existing.endsAt.getTime() <= existing.startsAt.getTime()) {
        return next(new AppError('Appointment end time must be after start time.', 400, 'INVALID_DATE_RANGE'));
      }

      if (parsed.data.title !== undefined) existing.title = parsed.data.title;
      if (parsed.data.clientName !== undefined) existing.clientName = parsed.data.clientName;
      if (parsed.data.location !== undefined) existing.location = parsed.data.location;
      if (parsed.data.status !== undefined) existing.status = parsed.data.status;
      if (parsed.data.notes !== undefined) existing.notes = parsed.data.notes;

      await existing.save();

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: existing.status === 'CANCELLED' ? 'APPOINTMENT_CANCELLED' : 'APPOINTMENT_UPDATED',
        resource: 'PRACTICE_TASK',
        resourceId: String(existing._id),
        details: { status: existing.status, startsAt: existing.startsAt.toISOString() },
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({ success: true, data: existing });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/calendar',
  requireFeature('calendar'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, organizationId } = getUserScope(req);
      const apptFilter = organizationId ? { $or: [{ userId }, { organizationId }] } : { userId };
      const [tasks, appointments] = await Promise.all([
        PracticeTaskModel.find({ ...buildOwnerOrOrgFilter(req), dueDate: { $exists: true } })
          .select('title dueDate status priority assignedTo')
          .lean(),
        PracticeAppointmentModel.find(apptFilter)
          .select('title clientName startsAt endsAt status location')
          .lean(),
      ]);
      res.json({
        success: true,
        data: {
          tasks,
          appointments,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 3. FOLLOW-UPS & REMINDERS (Professional+)                                  */
/* -------------------------------------------------------------------------- */

const followUpSchema = z.object({
  clientName: z.string().trim().max(150).optional(),
  enquiryRef: z.string().trim().max(120).optional(),
  description: z.string().trim().min(1).max(1000),
  followUpDate: z.string().min(1),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  status: z.enum(['PENDING', 'COMPLETED', 'RESCHEDULED']).default('PENDING'),
});

practiceRouter.get(
  '/follow-ups',
  requireFeature('followUpManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await PracticeFollowUpModel.find({ userId: req.user!.id })
        .sort({ followUpDate: 1 })
        .limit(100)
        .lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/follow-ups',
  requireFeature('followUpManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = followUpSchema.safeParse(req.body);
      if (!parsed.success || Number.isNaN(Date.parse(parsed.data.followUpDate))) {
        return next(new AppError('Valid description and followUpDate required.', 400, 'VALIDATION_ERROR'));
      }
      const { userId, organizationId } = getUserScope(req);
      const created = await PracticeFollowUpModel.create({
        userId,
        organizationId,
        clientName: parsed.data.clientName,
        enquiryRef: parsed.data.enquiryRef,
        description: parsed.data.description,
        followUpDate: new Date(parsed.data.followUpDate),
        priority: parsed.data.priority,
        status: parsed.data.status,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.patch(
  '/follow-ups/:id',
  requireFeature('followUpManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid follow-up ID.', 400, 'INVALID_ID'));
      }
      const parsed = followUpSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid follow-up update.', 400, 'VALIDATION_ERROR'));
      }
      const doc = await PracticeFollowUpModel.findOne({ _id: req.params.id, userId: req.user!.id });
      if (!doc) return next(new AppError('Follow-up not found.', 404, 'NOT_FOUND'));
      if (parsed.data.status !== undefined) doc.status = parsed.data.status;
      if (parsed.data.priority !== undefined) doc.priority = parsed.data.priority;
      if (parsed.data.description !== undefined) doc.description = parsed.data.description;
      if (parsed.data.followUpDate && !Number.isNaN(Date.parse(parsed.data.followUpDate))) {
        doc.followUpDate = new Date(parsed.data.followUpDate);
      }
      await doc.save();
      res.json({ success: true, data: doc });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/reminders/check',
  requireFeature('deadlineReminders'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const now = new Date();
      const soon = new Date(now.getTime() + 48 * 60 * 60 * 1000);
      const dueTasks = await PracticeTaskModel.find({
        ...buildOwnerOrOrgFilter(req),
        status: { $in: ['TODO', 'IN_PROGRESS'] },
        dueDate: { $lte: soon },
        reminderSentAt: { $exists: false },
      }).limit(20);

      let createdCount = 0;
      for (const task of dueTasks) {
        const isOverdue = task.dueDate && task.dueDate.getTime() < now.getTime();
        await NotificationModel.create({
          userId: task.assignedTo || task.ownerId,
          type: isOverdue ? 'TASK_OVERDUE' : 'TASK_DEADLINE',
          title: `${isOverdue ? 'Overdue' : 'Upcoming'} Task: ${task.title}`,
          message: `Due ${task.dueDate?.toISOString().slice(0, 10) || 'soon'}`,
          link: '/workspace?tab=invoices',
        }).catch(() => {});
        task.reminderSentAt = now;
        await task.save();
        createdCount++;
      }

      res.json({ success: true, data: { remindersCreated: createdCount } });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 4. SERVICE INVOICE & QUOTATION GENERATOR (Professional+)                   */
/* -------------------------------------------------------------------------- */

const billingDocSchema = z.object({
  docType: z.enum(['INVOICE', 'QUOTATION']),
  customerName: z.string().trim().min(1).max(180),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  customerAddress: z.string().trim().max(400).optional(),
  lineItems: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(200),
        quantity: z.number().min(1),
        rate: z.number().min(0),
      })
    )
    .min(1),
  taxRate: z.number().min(0).max(100).default(0),
  currency: z.string().trim().min(3).max(5).default('INR'),
  dueDate: z.string().optional(),
  notes: z.string().trim().max(800).optional(),
});

practiceRouter.get(
  '/documents',
  requireFeature('invoiceGenerator'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await PracticeBillingDocModel.find({ userId: req.user!.id })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/documents',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = billingDocSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid invoice/quotation payload.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const featureKey =
        parsed.data.docType === 'QUOTATION' ? 'quotationGenerator' : 'invoiceGenerator';
      const sub = await getUserSubscription(req.user!.id, req.user!.role);
      if (!sub.enabledFeatures.includes(featureKey)) {
        return next(
          new AppError(
            `Generating ${parsed.data.docType.toLowerCase()}s requires the PROFESSIONAL plan or higher.`,
            403,
            'SUBSCRIPTION_FEATURE_LOCKED',
            { featureKey, requiredPlan: 'professional' }
          )
        );
      }

      const lineItems = parsed.data.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        amount: Math.round(item.quantity * item.rate * 100) / 100,
      }));
      const subtotal = Math.round(lineItems.reduce((sum, i) => sum + i.amount, 0) * 100) / 100;
      const taxAmount = Math.round(subtotal * (parsed.data.taxRate / 100) * 100) / 100;
      const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
      const prefix = parsed.data.docType === 'INVOICE' ? 'SVC-INV' : 'SVC-QUO';
      const docNumber = `${prefix}-${new Date().getUTCFullYear()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const { userId, organizationId } = getUserScope(req);
      const created = await PracticeBillingDocModel.create({
        docType: parsed.data.docType,
        docNumber,
        userId,
        organizationId,
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail || undefined,
        customerAddress: parsed.data.customerAddress,
        lineItems,
        subtotal,
        taxRate: parsed.data.taxRate,
        taxAmount,
        totalAmount,
        currency: parsed.data.currency.toUpperCase(),
        notes: parsed.data.notes,
        dueDate: parsed.data.dueDate && !Number.isNaN(Date.parse(parsed.data.dueDate))
          ? new Date(parsed.data.dueDate)
          : undefined,
      });

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/documents/:id/pdf',
  requireFeature('invoiceGenerator'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid document ID.', 400, 'INVALID_ID'));
      }
      const doc = await PracticeBillingDocModel.findOne({ _id: req.params.id, userId: req.user!.id });
      if (!doc) return next(new AppError('Document not found.', 404, 'NOT_FOUND'));

      const pdf = buildPracticeBillingPdf(doc);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${doc.docNumber}.pdf"`);
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(pdf);
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 5. DOCUMENT TEMPLATES (Professional+)                                      */
/* -------------------------------------------------------------------------- */

practiceRouter.get(
  '/templates',
  requireFeature('documentTemplates'),
  (_req: Request, res: Response) => {
    res.json({ success: true, data: DOCUMENT_TEMPLATES });
  }
);

practiceRouter.post(
  '/templates/:key/download',
  requireFeature('documentTemplates'),
  (req: Request, res: Response, next: NextFunction) => {
    const tpl = DOCUMENT_TEMPLATES.find((t) => t.key === req.params.key);
    if (!tpl) {
      return next(new AppError('Template not found.', 404, 'TEMPLATE_NOT_FOUND'));
    }
    const rawValues = (req.body?.values || {}) as Record<string, string>;
    const sanitized: Record<string, string> = {};
    for (const field of tpl.fields) {
      sanitized[field] = String(rawValues[field] || '').slice(0, 600);
    }
    const pdf = buildTemplatePdf(tpl.title, sanitized);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${tpl.key}.pdf"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(pdf);
  }
);

/* -------------------------------------------------------------------------- */
/* 6. ANALYTICS & CSV/PDF REPORT EXPORTS (Professional+)                      */
/* -------------------------------------------------------------------------- */

practiceRouter.get(
  '/analytics',
  requireFeature('advancedAnalytics'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskFilter = buildOwnerOrOrgFilter(req);
      const [tasksByStatus, tasksByPriority, followUpsCount] = await Promise.all([
        PracticeTaskModel.aggregate([
          { $match: taskFilter },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        PracticeTaskModel.aggregate([
          { $match: taskFilter },
          { $group: { _id: '$priority', count: { $sum: 1 } } },
        ]),
        PracticeFollowUpModel.countDocuments({ userId: req.user!.id }),
      ]);
      res.json({
        success: true,
        data: {
          tasksByStatus,
          tasksByPriority,
          followUpsCount,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/reports/export',
  requireFeature('reportExport'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const type = String(req.query.type || 'tasks').toLowerCase();
      const format = String(req.query.format || 'csv').toLowerCase();
      const taskFilter = buildOwnerOrOrgFilter(req);

      if (type === 'appointments') {
        const items = await PracticeAppointmentModel.find({ userId: req.user!.id })
          .sort({ startsAt: -1 })
          .limit(500)
          .lean();
        if (format === 'pdf') {
          const lines = items.map(
            (a) =>
              `${a.title} | Client: ${a.clientName || 'N/A'} | ${new Date(a.startsAt)
                .toISOString()
                .slice(0, 16)} | ${a.status}`
          );
          const pdf = buildReportPdf('Appointments Report', `Total records: ${items.length}`, lines);
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'attachment; filename="appointments-report.pdf"');
          return res.status(200).send(pdf);
        }
        const csv = toCsv(
          ['Title', 'Client', 'Starts At', 'Location', 'Status'],
          items.map((a) => [a.title, a.clientName || '', new Date(a.startsAt).toISOString(), a.location || '', a.status])
        );
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="appointments-report.csv"');
        return res.status(200).send(csv);
      }

      const tasks = await PracticeTaskModel.find(taskFilter).sort({ createdAt: -1 }).limit(500).lean();
      if (format === 'pdf') {
        const lines = tasks.map(
          (t) =>
            `${t.title} | ${t.priority} | ${t.status} | Due: ${
              t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : 'None'
            }`
        );
        const pdf = buildReportPdf('Tasks Report', `Total records: ${tasks.length}`, lines);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="tasks-report.pdf"');
        return res.status(200).send(pdf);
      }
      const csv = toCsv(
        ['Title', 'Priority', 'Status', 'Due Date', 'Created At'],
        tasks.map((t) => [
          t.title,
          t.priority,
          t.status,
          t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : '',
          new Date(t.createdAt).toISOString(),
        ])
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="tasks-report.csv"');
      return res.status(200).send(csv);
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 7. FIRM TEAM WORKLOAD & AUDIT LOGS (Firm+)                                 */
/* -------------------------------------------------------------------------- */

practiceRouter.get(
  '/team/members',
  requireFeature('teamWorkload'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { organizationId } = getUserScope(req);
      if (!organizationId) return res.json({ success: true, data: [] });
      const members = await CompanyMembershipModel.find({ companyId: organizationId })
        .populate('userId', 'fullName email isActive')
        .sort({ role: 1, createdAt: 1 })
        .lean();
      res.json({ success: true, data: members });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.patch(
  '/team/members/:membershipId',
  requireFeature('teamWorkload'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.membershipId)) {
        return next(new AppError('Invalid membership ID.', 400, 'INVALID_ID'));
      }
      const parsed = z
        .object({
          role: z.enum(['OWNER', 'ADMIN', 'MEMBER']).optional(),
          status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
          title: z.string().trim().max(100).optional(),
        })
        .refine((d) => d.role !== undefined || d.status !== undefined || d.title !== undefined, {
          message: 'Provide at least one membership update field.',
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(parsed.error.issues[0]?.message || 'Invalid membership update.', 400, 'VALIDATION_ERROR')
        );
      }

      const { userId, organizationId } = getUserScope(req);
      if (!organizationId) {
        return next(new AppError('Organization context required.', 400, 'COMPANY_REQUIRED'));
      }

      const company = await CompanyModel.findById(organizationId).select('ownerId').lean();
      const actorMembership = await CompanyMembershipModel.findOne({
        companyId: organizationId,
        userId,
        status: 'ACTIVE',
      }).lean();
      const isCompanyOwner = company && String(company.ownerId) === String(userId);
      const isOrgAdmin = isCompanyOwner || actorMembership?.role === 'OWNER' || actorMembership?.role === 'ADMIN';
      if (!isOrgAdmin) {
        return next(new AppError('Only organization owners or admins can update team members.', 403, 'FORBIDDEN'));
      }

      const target = await CompanyMembershipModel.findOne({
        _id: req.params.membershipId,
        companyId: organizationId,
      });
      if (!target) {
        return next(new AppError('Team member not found in your organization.', 404, 'NOT_FOUND'));
      }

      const actorIsOwner = Boolean(isCompanyOwner || actorMembership?.role === 'OWNER');
      if (!actorIsOwner && (target.role === 'OWNER' || parsed.data.role === 'OWNER')) {
        return next(new AppError('Only an organization owner can manage owner roles.', 403, 'FORBIDDEN'));
      }

      const demotingOrSuspendingOwner =
        target.role === 'OWNER' &&
        target.status === 'ACTIVE' &&
        ((parsed.data.role && parsed.data.role !== 'OWNER') || parsed.data.status === 'SUSPENDED');
      if (demotingOrSuspendingOwner) {
        const otherActiveOwners = await CompanyMembershipModel.countDocuments({
          companyId: organizationId,
          role: 'OWNER',
          status: 'ACTIVE',
          _id: { $ne: target._id },
        });
        if (otherActiveOwners === 0) {
          return next(
            new AppError(
              'Cannot demote or suspend the last active organization owner.',
              409,
              'LAST_OWNER_PROTECTED'
            )
          );
        }
      }

      if (parsed.data.role !== undefined) target.role = parsed.data.role;
      if (parsed.data.status !== undefined) target.status = parsed.data.status;
      if (parsed.data.title !== undefined) target.title = parsed.data.title;
      await target.save();

      if (parsed.data.status === 'SUSPENDED') {
        invalidateAuthCache(String(target.userId));
      }

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'TEAM_MEMBER_UPDATED',
        resource: 'SETTINGS',
        resourceId: String(target._id),
        details: { role: target.role, status: target.status },
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({ success: true, data: target });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.delete(
  '/team/members/:membershipId',
  requireFeature('teamWorkload'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.membershipId)) {
        return next(new AppError('Invalid membership ID.', 400, 'INVALID_ID'));
      }
      const { userId, organizationId } = getUserScope(req);
      if (!organizationId) {
        return next(new AppError('Organization context required.', 400, 'COMPANY_REQUIRED'));
      }

      const company = await CompanyModel.findById(organizationId).select('ownerId').lean();
      const actorMembership = await CompanyMembershipModel.findOne({
        companyId: organizationId,
        userId,
        status: 'ACTIVE',
      }).lean();
      const isCompanyOwner = company && String(company.ownerId) === String(userId);
      const isOrgAdmin = isCompanyOwner || actorMembership?.role === 'OWNER' || actorMembership?.role === 'ADMIN';
      if (!isOrgAdmin) {
        return next(new AppError('Only organization owners or admins can remove team members.', 403, 'FORBIDDEN'));
      }

      const target = await CompanyMembershipModel.findOne({
        _id: req.params.membershipId,
        companyId: organizationId,
      });
      if (!target) {
        return next(new AppError('Team member not found in your organization.', 404, 'NOT_FOUND'));
      }
      if (target.role === 'OWNER') {
        const otherActiveOwners = await CompanyMembershipModel.countDocuments({
          companyId: organizationId,
          role: 'OWNER',
          status: 'ACTIVE',
          _id: { $ne: target._id },
        });
        if (otherActiveOwners === 0) {
          return next(
            new AppError('Cannot remove the last active organization owner.', 409, 'LAST_OWNER_PROTECTED')
          );
        }
      }

      target.status = 'SUSPENDED';
      await target.save();
      invalidateAuthCache(String(target.userId));

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'TEAM_MEMBER_REMOVED',
        resource: 'SETTINGS',
        resourceId: String(target._id),
        details: { memberUserId: String(target.userId), status: 'SUSPENDED' },
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({ success: true, data: { removed: true, id: target._id, status: 'SUSPENDED' } });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/team/workload',
  requireFeature('teamWorkload'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const workload = await PracticeTaskModel.aggregate([
        { $match: buildOwnerOrOrgFilter(req) },
        {
          $group: {
            _id: '$assignedTo',
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $in: ['$status', ['TODO', 'IN_PROGRESS']] }, 1, 0] } },
          },
        },
      ]);
      res.json({ success: true, data: workload });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/audit-logs',
  requireFeature('adminActivityLog'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await AuditLogModel.find({
        userId: req.user!.id,
        resource: { $in: ['PRACTICE_TASK', 'PAYMENT', 'SETTINGS'] },
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      res.json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 8. ENTERPRISE: DEPARTMENTS, CUSTOM ROLES & DASHBOARD CONFIG                */
/* -------------------------------------------------------------------------- */

practiceRouter.get(
  '/departments',
  requireFeature('departmentManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { organizationId } = getUserScope(req);
      if (!organizationId) return res.json({ success: true, data: [] });
      const items = await PracticeDepartmentModel.find({ organizationId }).sort({ name: 1 }).lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/departments',
  requireFeature('departmentManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = z
        .object({ name: z.string().trim().min(1).max(120), description: z.string().trim().max(400).optional() })
        .safeParse(req.body);
      const { userId, organizationId } = getUserScope(req);
      if (!parsed.success || !organizationId) {
        return next(new AppError('Valid department name and organisation required.', 400, 'VALIDATION_ERROR'));
      }
      const created = await PracticeDepartmentModel.create({
        organizationId,
        name: parsed.data.name,
        description: parsed.data.description,
        memberIds: [userId],
        createdBy: userId,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/custom-roles',
  requireFeature('customRoles'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { organizationId } = getUserScope(req);
      if (!organizationId) return res.json({ success: true, data: [] });
      const roles = await PracticeCustomRoleModel.find({ organizationId }).sort({ name: 1 }).lean();
      res.json({ success: true, data: roles });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.post(
  '/custom-roles',
  requireFeature('customRoles'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = z
        .object({
          name: z.string().trim().min(1).max(100),
          description: z.string().trim().max(400).optional(),
          permissions: z.array(z.string().trim().min(1)).default([]),
        })
        .safeParse(req.body);
      const { userId, organizationId } = getUserScope(req);
      if (!parsed.success || !organizationId) {
        return next(new AppError('Valid custom role and organisation required.', 400, 'VALIDATION_ERROR'));
      }
      const created = await PracticeCustomRoleModel.create({
        organizationId,
        name: parsed.data.name,
        description: parsed.data.description,
        permissions: parsed.data.permissions,
        createdBy: userId,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.get(
  '/dashboard-config',
  requireFeature('customDashboard'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cfg = await PracticeDashboardConfigModel.findOne({ userId: req.user!.id }).lean();
      res.json({
        success: true,
        data: cfg || {
          visibleWidgets: ['overview', 'tasks', 'appointments', 'followUps', 'analytics', 'teamWorkload'],
          widgetOrder: ['overview', 'tasks', 'appointments', 'followUps', 'analytics', 'teamWorkload'],
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

practiceRouter.put(
  '/dashboard-config',
  requireFeature('customDashboard'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = z
        .object({
          visibleWidgets: z.array(z.string().trim().min(1)).min(1),
          widgetOrder: z.array(z.string().trim().min(1)).min(1),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid dashboard configuration.', 400, 'VALIDATION_ERROR'));
      }
      const { userId, organizationId } = getUserScope(req);
      const updated = await PracticeDashboardConfigModel.findOneAndUpdate(
        { userId },
        { $set: { organizationId, ...parsed.data } },
        { upsert: true, new: true }
      );
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);
