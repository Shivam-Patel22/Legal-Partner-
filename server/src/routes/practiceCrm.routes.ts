import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler.js';
import { invalidateAuthCache } from '../middleware/auth.middleware.js';
import { getUserSubscription, requireFeature } from '../middleware/subscription.middleware.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import {
  PracticeClientModel,
  PracticeEnquiryModel,
  TeamInvitationModel,
} from '../models/practice.model.js';

export const practiceCrmRouter = Router();

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function hashInviteToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function getScope(req: Request): {
  userId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
} {
  const userId = new mongoose.Types.ObjectId(req.user!.id);
  const organizationId =
    req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)
      ? new mongoose.Types.ObjectId(req.user!.companyId)
      : undefined;
  return { userId, organizationId };
}

function buildScopeFilter(req: Request): Record<string, unknown> {
  const { userId, organizationId } = getScope(req);
  return organizationId ? { $or: [{ ownerId: userId }, { organizationId }] } : { ownerId: userId };
}

/* -------------------------------------------------------------------------- */
/* 1. PRACTICE CLIENTS (Starter+)                                             */
/* -------------------------------------------------------------------------- */

const clientSchema = z.object({
  name: z.string().trim().min(2).max(180),
  clientType: z.enum(['INDIVIDUAL', 'BUSINESS']).default('INDIVIDUAL'),
  email: z.string().trim().email().max(180).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(400).optional(),
  companyName: z.string().trim().max(180).optional(),
  notes: z.string().trim().max(2000).optional(),
});

practiceCrmRouter.get(
  '/clients',
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim().toUpperCase();
      const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));

      const filter: Record<string, unknown> = { ...buildScopeFilter(req) };
      if (status === 'ACTIVE' || status === 'ARCHIVED') {
        filter.status = status;
      }
      if (search) {
        const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$and = [{ $or: [{ name: rx }, { email: rx }, { companyName: rx }, { phone: rx }] }];
      }

      const [items, total] = await Promise.all([
        PracticeClientModel.find(filter)
          .sort({ updatedAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PracticeClientModel.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: { items, total, page, limit, totalPages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.get(
  '/clients/:id',
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid client ID.', 400, 'INVALID_ID'));
      }
      const client = await PracticeClientModel.findOne({
        _id: req.params.id,
        ...buildScopeFilter(req),
      }).lean();
      if (!client) return next(new AppError('Client not found.', 404, 'NOT_FOUND'));
      res.json({ success: true, data: client });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.post(
  '/clients',
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = clientSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError(parsed.error.issues[0]?.message || 'Invalid client details.', 400, 'VALIDATION_ERROR'));
      }
      const { userId, organizationId } = getScope(req);
      const created = await PracticeClientModel.create({
        organizationId,
        ownerId: userId,
        name: parsed.data.name,
        clientType: parsed.data.clientType,
        email: parsed.data.email || undefined,
        phone: parsed.data.phone || undefined,
        address: parsed.data.address || undefined,
        companyName: parsed.data.companyName || undefined,
        notes: parsed.data.notes || undefined,
        status: 'ACTIVE',
        createdBy: userId,
      });

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PRACTICE_CLIENT_CREATED',
        resource: 'PRACTICE_TASK',
        resourceId: String(created._id),
        details: { clientType: created.clientType },
        status: 'SUCCESS',
      }).catch(() => {});

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.patch(
  '/clients/:id',
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid client ID.', 400, 'INVALID_ID'));
      }
      const parsed = clientSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError(parsed.error.issues[0]?.message || 'Invalid client update.', 400, 'VALIDATION_ERROR'));
      }
      const client = await PracticeClientModel.findOne({
        _id: req.params.id,
        ...buildScopeFilter(req),
      });
      if (!client) return next(new AppError('Client not found.', 404, 'NOT_FOUND'));

      if (parsed.data.name !== undefined) client.name = parsed.data.name;
      if (parsed.data.clientType !== undefined) client.clientType = parsed.data.clientType;
      if (parsed.data.email !== undefined) client.email = parsed.data.email || undefined;
      if (parsed.data.phone !== undefined) client.phone = parsed.data.phone || undefined;
      if (parsed.data.address !== undefined) client.address = parsed.data.address || undefined;
      if (parsed.data.companyName !== undefined) client.companyName = parsed.data.companyName || undefined;
      if (parsed.data.notes !== undefined) client.notes = parsed.data.notes || undefined;
      await client.save();

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PRACTICE_CLIENT_UPDATED',
        resource: 'PRACTICE_TASK',
        resourceId: String(client._id),
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({ success: true, data: client });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.post(
  '/clients/:id/archive',
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid client ID.', 400, 'INVALID_ID'));
      }
      const client = await PracticeClientModel.findOneAndUpdate(
        { _id: req.params.id, ...buildScopeFilter(req) },
        { $set: { status: 'ARCHIVED' } },
        { new: true }
      );
      if (!client) return next(new AppError('Client not found.', 404, 'NOT_FOUND'));
      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PRACTICE_CLIENT_ARCHIVED',
        resource: 'PRACTICE_TASK',
        resourceId: String(client._id),
        status: 'SUCCESS',
      }).catch(() => {});
      res.json({ success: true, data: client });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.post(
  '/clients/:id/restore',
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid client ID.', 400, 'INVALID_ID'));
      }
      const client = await PracticeClientModel.findOneAndUpdate(
        { _id: req.params.id, ...buildScopeFilter(req) },
        { $set: { status: 'ACTIVE' } },
        { new: true }
      );
      if (!client) return next(new AppError('Client not found.', 404, 'NOT_FOUND'));
      res.json({ success: true, data: client });
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 2. PRACTICE ENQUIRIES & CONVERSION (Starter+)                              */
/* -------------------------------------------------------------------------- */

const enquirySchema = z.object({
  contactName: z.string().trim().min(2).max(180),
  contactEmail: z.string().trim().email().max(180).optional().or(z.literal('')),
  contactPhone: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(['NEW', 'IN_PROGRESS', 'FOLLOW_UP', 'CLOSED']).optional(),
  followUpDate: z.string().optional(),
  assignedTo: z.string().optional(),
});

practiceCrmRouter.get(
  '/enquiries',
  requireFeature('enquiryManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim().toUpperCase();
      const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));

      const filter: Record<string, unknown> = { ...buildScopeFilter(req) };
      if (['NEW', 'IN_PROGRESS', 'FOLLOW_UP', 'CONVERTED', 'CLOSED'].includes(status)) {
        filter.status = status;
      }
      if (search) {
        const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$and = [{ $or: [{ contactName: rx }, { subject: rx }, { referenceCode: rx }] }];
      }

      const [items, total] = await Promise.all([
        PracticeEnquiryModel.find(filter)
          .sort({ updatedAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PracticeEnquiryModel.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: { items, total, page, limit, totalPages: Math.ceil(total / limit) },
      });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.post(
  '/enquiries',
  requireFeature('enquiryManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = enquirySchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError(parsed.error.issues[0]?.message || 'Invalid enquiry details.', 400, 'VALIDATION_ERROR'));
      }
      const { userId, organizationId } = getScope(req);
      const referenceCode = `ENQ-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const followUpDate =
        parsed.data.followUpDate && !Number.isNaN(Date.parse(parsed.data.followUpDate))
          ? new Date(parsed.data.followUpDate)
          : undefined;
      const assignedTo =
        parsed.data.assignedTo && mongoose.Types.ObjectId.isValid(parsed.data.assignedTo)
          ? new mongoose.Types.ObjectId(parsed.data.assignedTo)
          : userId;

      const created = await PracticeEnquiryModel.create({
        organizationId,
        ownerId: userId,
        referenceCode,
        contactName: parsed.data.contactName,
        contactEmail: parsed.data.contactEmail || undefined,
        contactPhone: parsed.data.contactPhone || undefined,
        subject: parsed.data.subject,
        description: parsed.data.description || undefined,
        status: parsed.data.status || 'NEW',
        followUpDate,
        assignedTo,
        createdBy: userId,
      });

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PRACTICE_ENQUIRY_CREATED',
        resource: 'PRACTICE_TASK',
        resourceId: String(created._id),
        details: { referenceCode },
        status: 'SUCCESS',
      }).catch(() => {});

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.patch(
  '/enquiries/:id',
  requireFeature('enquiryManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid enquiry ID.', 400, 'INVALID_ID'));
      }
      const parsed = enquirySchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError(parsed.error.issues[0]?.message || 'Invalid enquiry update.', 400, 'VALIDATION_ERROR'));
      }
      const enquiry = await PracticeEnquiryModel.findOne({
        _id: req.params.id,
        ...buildScopeFilter(req),
      });
      if (!enquiry) return next(new AppError('Enquiry not found.', 404, 'NOT_FOUND'));
      if (enquiry.status === 'CONVERTED' && parsed.data.status && parsed.data.status !== 'CLOSED') {
        return next(new AppError('Converted enquiry cannot revert to an open status.', 409, 'ALREADY_CONVERTED'));
      }

      if (parsed.data.contactName !== undefined) enquiry.contactName = parsed.data.contactName;
      if (parsed.data.contactEmail !== undefined) enquiry.contactEmail = parsed.data.contactEmail || undefined;
      if (parsed.data.contactPhone !== undefined) enquiry.contactPhone = parsed.data.contactPhone || undefined;
      if (parsed.data.subject !== undefined) enquiry.subject = parsed.data.subject;
      if (parsed.data.description !== undefined) enquiry.description = parsed.data.description || undefined;
      if (parsed.data.status !== undefined) enquiry.status = parsed.data.status;
      if (parsed.data.followUpDate !== undefined) {
        enquiry.followUpDate =
          parsed.data.followUpDate && !Number.isNaN(Date.parse(parsed.data.followUpDate))
            ? new Date(parsed.data.followUpDate)
            : undefined;
      }
      if (parsed.data.assignedTo && mongoose.Types.ObjectId.isValid(parsed.data.assignedTo)) {
        enquiry.assignedTo = new mongoose.Types.ObjectId(parsed.data.assignedTo);
      }
      await enquiry.save();
      res.json({ success: true, data: enquiry });
    } catch (err) {
      next(err);
    }
  }
);

// Atomic, idempotent enquiry-to-client conversion (works on standalone MongoDB without replica-set transactions)
practiceCrmRouter.post(
  '/enquiries/:id/convert',
  requireFeature('enquiryManagement'),
  requireFeature('clientManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid enquiry ID.', 400, 'INVALID_ID'));
      }
      const { userId } = getScope(req);

      // Atomically claim the enquiry for conversion
      const claimed = await PracticeEnquiryModel.findOneAndUpdate(
        {
          _id: req.params.id,
          ...buildScopeFilter(req),
          status: { $nin: ['CONVERTED', 'CLOSED'] },
          convertedClientId: { $exists: false },
        },
        { $set: { status: 'CONVERTED' } },
        { new: true }
      );
      if (!claimed) {
        return next(
          new AppError('Enquiry not found, already converted, or closed.', 409, 'ALREADY_CONVERTED')
        );
      }

      try {
        const client = await PracticeClientModel.create({
          organizationId: claimed.organizationId,
          ownerId: claimed.ownerId,
          name: claimed.contactName,
          clientType: 'INDIVIDUAL',
          email: claimed.contactEmail,
          phone: claimed.contactPhone,
          notes: `Converted from enquiry ${claimed.referenceCode}: ${claimed.subject}`,
          status: 'ACTIVE',
          createdBy: userId,
        });
        claimed.convertedClientId = client._id;
        await claimed.save();

        void AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'PRACTICE_ENQUIRY_CONVERTED',
          resource: 'PRACTICE_TASK',
          resourceId: String(claimed._id),
          details: { clientId: String(client._id), referenceCode: claimed.referenceCode },
          status: 'SUCCESS',
        }).catch(() => {});

        res.status(201).json({ success: true, data: { enquiry: claimed, client } });
      } catch (createErr) {
        // Compensating rollback if client creation fails
        await PracticeEnquiryModel.updateOne(
          { _id: claimed._id, convertedClientId: { $exists: false } },
          { $set: { status: 'IN_PROGRESS' } }
        ).catch(() => {});
        throw createErr;
      }
    } catch (err) {
      next(err);
    }
  }
);

/* -------------------------------------------------------------------------- */
/* 3. SECURE TEAM INVITATIONS (Firm+ to send/manage; authenticated to accept) */
/* -------------------------------------------------------------------------- */

practiceCrmRouter.get(
  '/team/invitations',
  requireFeature('teamManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { organizationId } = getScope(req);
      if (!organizationId) return res.json({ success: true, data: [] });
      const items = await TeamInvitationModel.find({
        companyId: organizationId,
        status: 'PENDING',
        expiresAt: { $gt: new Date() },
      })
        .select('-tokenHash')
        .sort({ createdAt: -1 })
        .lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.post(
  '/team/invitations',
  requireFeature('teamManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = z
        .object({
          email: z.string().trim().email().max(180),
          role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError(parsed.error.issues[0]?.message || 'Valid email and role required.', 400, 'VALIDATION_ERROR'));
      }
      const { userId, organizationId } = getScope(req);
      if (!organizationId) {
        return next(new AppError('Organization context required to invite members.', 400, 'COMPANY_REQUIRED'));
      }

      const company = await CompanyModel.findById(organizationId).select('ownerId').lean();
      const actorMembership = await CompanyMembershipModel.findOne({
        companyId: organizationId,
        userId,
        status: 'ACTIVE',
      }).lean();
      const isAuthorized =
        (company && String(company.ownerId) === String(userId)) ||
        actorMembership?.role === 'OWNER' ||
        actorMembership?.role === 'ADMIN';
      if (!isAuthorized) {
        return next(new AppError('Only organization owners or admins can invite members.', 403, 'FORBIDDEN'));
      }

      const email = parsed.data.email.toLowerCase();

      // Automatically expire stale PENDING invitations for this recipient so they do not block new invites
      await TeamInvitationModel.updateMany(
        { companyId: organizationId, email, status: 'PENDING', expiresAt: { $lte: new Date() } },
        { $set: { status: 'CANCELLED', cancelledAt: new Date() } }
      );

      const sub = await getUserSubscription(req.user!.id);
      const maxMembers = sub.limits?.maxTeamMembers ?? null;
      if (maxMembers !== null) {
        const [activeCount, pendingCount] = await Promise.all([
          CompanyMembershipModel.countDocuments({ companyId: organizationId, status: 'ACTIVE' }),
          TeamInvitationModel.countDocuments({
            companyId: organizationId,
            status: 'PENDING',
            expiresAt: { $gt: new Date() },
          }),
        ]);
        if (activeCount + pendingCount >= maxMembers) {
          return next(
            new AppError(
              `Your plan allows up to ${maxMembers} team members (including pending invitations).`,
              403,
              'TEAM_LIMIT_REACHED'
            )
          );
        }
      }

      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = hashInviteToken(rawToken);
      const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

      const created = await TeamInvitationModel.create({
        companyId: organizationId,
        email,
        role: parsed.data.role,
        invitedBy: userId,
        tokenHash,
        expiresAt,
        status: 'PENDING',
      });

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'TEAM_INVITATION_CREATED',
        resource: 'SETTINGS',
        resourceId: String(created._id),
        details: { role: created.role, expiresAt: expiresAt.toISOString() },
        status: 'SUCCESS',
      }).catch(() => {});

      res.status(201).json({
        success: true,
        data: {
          _id: created._id,
          companyId: created.companyId,
          email: created.email,
          role: created.role,
          status: created.status,
          expiresAt: created.expiresAt,
          inviteToken: rawToken, // returned once for secure sharing until email dispatch page is approved
        },
      });
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        return next(new AppError('A pending invitation already exists for this email.', 409, 'DUPLICATE_INVITATION'));
      }
      next(err);
    }
  }
);

practiceCrmRouter.post(
  '/team/invitations/:id/resend',
  requireFeature('teamManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid invitation ID.', 400, 'INVALID_ID'));
      }
      const { userId, organizationId } = getScope(req);
      if (!organizationId) {
        return next(new AppError('Organization context required.', 400, 'COMPANY_REQUIRED'));
      }
      const company = await CompanyModel.findById(organizationId).select('ownerId').lean();
      const actorMembership = await CompanyMembershipModel.findOne({
        companyId: organizationId,
        userId,
        status: 'ACTIVE',
      }).lean();
      const isAuthorized =
        (company && String(company.ownerId) === String(userId)) ||
        actorMembership?.role === 'OWNER' ||
        actorMembership?.role === 'ADMIN';
      if (!isAuthorized) {
        return next(new AppError('Only organization owners or admins can resend invitations.', 403, 'FORBIDDEN'));
      }

      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = hashInviteToken(rawToken);
      const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

      const updated = await TeamInvitationModel.findOneAndUpdate(
        { _id: req.params.id, companyId: organizationId, status: 'PENDING' },
        { $set: { tokenHash, expiresAt } },
        { new: true }
      ).select('-tokenHash');
      if (!updated) {
        return next(new AppError('Pending invitation not found.', 404, 'NOT_FOUND'));
      }

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'TEAM_INVITATION_RESENT',
        resource: 'SETTINGS',
        resourceId: String(updated._id),
        details: { expiresAt: expiresAt.toISOString() },
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({
        success: true,
        data: {
          _id: updated._id,
          companyId: updated.companyId,
          email: updated.email,
          role: updated.role,
          status: updated.status,
          expiresAt: updated.expiresAt,
          inviteToken: rawToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

practiceCrmRouter.delete(
  '/team/invitations/:id',
  requireFeature('teamManagement'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid invitation ID.', 400, 'INVALID_ID'));
      }
      const { organizationId } = getScope(req);
      if (!organizationId) {
        return next(new AppError('Organization context required.', 400, 'COMPANY_REQUIRED'));
      }
      const updated = await TeamInvitationModel.findOneAndUpdate(
        { _id: req.params.id, companyId: organizationId, status: 'PENDING' },
        { $set: { status: 'CANCELLED', cancelledAt: new Date() } },
        { new: true }
      ).select('-tokenHash');
      if (!updated) return next(new AppError('Pending invitation not found.', 404, 'NOT_FOUND'));

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'TEAM_INVITATION_CANCELLED',
        resource: 'SETTINGS',
        resourceId: String(updated._id),
        status: 'SUCCESS',
      }).catch(() => {});

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Accept invitation — authenticated recipient only (no teamManagement requirement for joining user)
practiceCrmRouter.post(
  '/team/invitations/accept',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = z.object({ token: z.string().trim().min(20) }).safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Valid invitation token is required.', 400, 'VALIDATION_ERROR'));
      }
      const tokenHash = hashInviteToken(parsed.data.token);
      const userEmail = (req.user!.email || '').trim().toLowerCase();

      // Atomic conditional claim prevents replay & concurrent double-acceptance
      const claimed = await TeamInvitationModel.findOneAndUpdate(
        {
          tokenHash,
          email: userEmail,
          status: 'PENDING',
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            status: 'ACCEPTED',
            acceptedAt: new Date(),
            acceptedBy: new mongoose.Types.ObjectId(req.user!.id),
          },
        },
        { new: true }
      );
      if (!claimed) {
        return next(
          new AppError(
            'Invitation is invalid, expired, cancelled, already accepted, or addressed to a different email.',
            400,
            'INVALID_INVITATION'
          )
        );
      }

      const existing = await CompanyMembershipModel.findOne({
        companyId: claimed.companyId,
        userId: req.user!.id,
      }).lean();
      if (existing && existing.status === 'ACTIVE') {
        return res.json({ success: true, data: { alreadyMember: true, membership: existing } });
      }

      let membership;
      try {
        membership = await CompanyMembershipModel.findOneAndUpdate(
          { companyId: claimed.companyId, userId: req.user!.id },
          {
            $set: {
              role: claimed.role,
              status: 'ACTIVE',
              invitedBy: claimed.invitedBy,
            },
          },
          { upsert: true, new: true }
        );
      } catch (memberErr) {
        await TeamInvitationModel.updateOne(
          { _id: claimed._id, status: 'ACCEPTED' },
          { $set: { status: 'PENDING' }, $unset: { acceptedAt: 1, acceptedBy: 1 } }
        ).catch(() => {});
        throw memberErr;
      }

      invalidateAuthCache(req.user!.id);

      void AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'TEAM_INVITATION_ACCEPTED',
        resource: 'SETTINGS',
        resourceId: String(claimed._id),
        details: { companyId: String(claimed.companyId), role: claimed.role },
        status: 'SUCCESS',
      }).catch(() => {});

      res.status(200).json({ success: true, data: { membership } });
    } catch (err) {
      next(err);
    }
  }
);
