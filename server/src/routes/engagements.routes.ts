import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import {
  EngagementModel,
  EngagementLetterModel,
  MilestoneModel,
  EngagementChangeRequestModel,
  EngagementDisputeModel,
  RegulatoryApprovalModel,
  type RegulatoryFeatureKey,
} from '../models/engagement.model.js';
import { BookingModel } from '../models/booking.model.js';
import { CompanyModel } from '../models/company.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { InvoiceModel, PaymentModel } from '../models/billing.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { getRegulatoryGates } from '../services/regulatory.service.js';
import { notifyAdmins } from '../services/adminNotification.service.js';
import {
  createRazorpayOrder,
  createRazorpayRefund,
  verifyRazorpayPaymentSignature,
} from '../services/razorpay.service.js';

export const engagementsRouter = Router();

function isAdminRole(role: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN';
}

async function resolveProviderCompanyId(user: Express.Request['user']): Promise<string | null> {
  if (!user) return null;
  if (user.companyId && mongoose.Types.ObjectId.isValid(user.companyId)) {
    return user.companyId;
  }
  if (mongoose.Types.ObjectId.isValid(user.id)) {
    const comp = await CompanyModel.findOne({ ownerId: user.id }).select('_id').lean();
    if (comp) return String(comp._id);
  }
  return null;
}

export async function assertEngagementParticipant(
  engagementId: string,
  user: Express.Request['user']
) {
  if (!mongoose.Types.ObjectId.isValid(engagementId)) {
    throw new AppError('Invalid engagement ID', 400, 'INVALID_ID');
  }
  const engagement = await EngagementModel.findById(engagementId);
  if (!engagement) {
    throw new AppError('Engagement not found', 404, 'NOT_FOUND');
  }
  if (!user) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  const isAdmin = isAdminRole(user.role);
  const isCustomer = String(engagement.customerId) === user.id;
  const companyId = await resolveProviderCompanyId(user);
  const isProvider =
    String(engagement.providerUserId) === user.id ||
    Boolean(companyId && engagement.companyId && String(engagement.companyId) === companyId);

  if (!isAdmin && !isCustomer && !isProvider) {
    throw new AppError('You do not have access to this engagement', 403, 'FORBIDDEN');
  }

  return { engagement, isAdmin, isCustomer, isProvider };
}

// ── Regulatory Approval Gates (Admin-Controlled, Rule 36) ─────────────────────
engagementsRouter.get(
  '/regulatory-approvals',
  authenticate,
  requireAdmin,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const gates = await getRegulatoryGates();
      res.json({ success: true, data: gates });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.patch(
  '/regulatory-approvals/:featureKey',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const featureKey = req.params.featureKey as RegulatoryFeatureKey;
      const validKeys: RegulatoryFeatureKey[] = [
        'ADVOCATE_OPEN_BIDDING',
        'ADVOCATE_COMMISSION',
        'ADVOCATE_LEAD_SELLING',
        'ADVOCATE_AUTOMATED_ALLOCATION',
      ];
      if (!validKeys.includes(featureKey)) {
        return next(new AppError('Unknown regulatory feature key', 400, 'INVALID_FEATURE_KEY'));
      }

      const schema = z.object({
        isEnabled: z.boolean(),
        reviewingAuthority: z.string().trim().min(2).max(200).optional(),
        approvalDate: z.string().optional(),
        referenceDocument: z.string().trim().max(300).optional(),
        notes: z.string().trim().max(1000).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid approval payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      if (parsed.data.isEnabled && !parsed.data.reviewingAuthority) {
        return next(
          new AppError(
            'Enabling a restricted Bar Council Rule 36 feature requires recording the reviewing authority',
            400,
            'APPROVAL_METADATA_REQUIRED'
          )
        );
      }

      const updated = await RegulatoryApprovalModel.findOneAndUpdate(
        { featureKey },
        {
          $set: {
            featureKey,
            isEnabled: parsed.data.isEnabled,
            reviewingAuthority: parsed.data.reviewingAuthority,
            approvalDate: parsed.data.approvalDate ? new Date(parsed.data.approvalDate) : new Date(),
            referenceDocument: parsed.data.referenceDocument,
            notes: parsed.data.notes,
            updatedBy: req.user!.id,
          },
        },
        { upsert: true, new: true }
      ).lean();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'REGULATORY_APPROVAL_UPDATED',
        resource: 'RegulatoryApproval',
        resourceId: featureKey,
        details: { isEnabled: parsed.data.isEnabled, reviewingAuthority: parsed.data.reviewingAuthority },
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ── Engagements CRUD & Lifecycle ──────────────────────────────────────────────
engagementsRouter.post(
  '/from-booking/:bookingId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.bookingId)) {
        return next(new AppError('Invalid booking ID', 400, 'INVALID_ID'));
      }
      const booking = await BookingModel.findById(req.params.bookingId).populate('serviceId', 'title').lean();
      if (!booking) {
        return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
      }

      const existing = await EngagementModel.findOne({ bookingId: booking._id }).lean();
      if (existing) {
        return res.json({ success: true, data: existing, existing: true });
      }

      const company = await CompanyModel.findById(booking.companyId).select('ownerId name').lean();
      if (!company) {
        return next(new AppError('Provider company not found', 404, 'NOT_FOUND'));
      }

      const user = req.user!;
      const isParticipant =
        isAdminRole(user.role) ||
        String(booking.customerId) === user.id ||
        String(company.ownerId) === user.id;
      if (!isParticipant) {
        return next(new AppError('Access denied', 403, 'FORBIDDEN'));
      }

      const serviceTitle =
        (booking.serviceId as unknown as { title?: string })?.title || 'Legal Service Engagement';
      const totalFee = booking.agreedPrice ?? 0;
      const engagementCode = `ENG-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const engagement = await EngagementModel.create({
        engagementCode,
        sourceType: 'BOOKING',
        bookingId: booking._id,
        customerId: booking.customerId,
        companyId: booking.companyId,
        providerUserId: company.ownerId,
        conversationId: booking.conversationId,
        title: serviceTitle,
        scopeSummary: booking.requirementsSummary || `Engagement for ${serviceTitle}`,
        totalFee,
        currency: booking.currency || 'INR',
        conflictCheckStatus: 'PENDING',
        status: 'AWAITING_ACCEPTANCE',
        activeLetterVersion: 1,
        documentIds: booking.documentIds ?? [],
      });

      const letter = await EngagementLetterModel.create({
        engagementId: engagement._id,
        version: 1,
        title: `Engagement Letter — ${serviceTitle}`,
        scopeOfWork: booking.requirementsSummary || `Scope for ${serviceTitle}`,
        deliverables: [serviceTitle],
        feeStructure: `Total Fee: ${booking.currency || 'INR'} ${totalFee.toLocaleString('en-IN')}`,
        totalFee,
        currency: booking.currency || 'INR',
        paymentTerms: 'Milestone payment schedule via Razorpay.',
        cancellationTerms:
          'Either party may request cancellation prior to milestone completion subject to completed-work settlement.',
        confidentialityTerms:
          'All shared client documents and communications are strictly confidential.',
        createdBy: user.id,
        status: 'SENT',
      });

      await MilestoneModel.create({
        engagementId: engagement._id,
        sequence: 1,
        title: 'Engagement Retainer & Delivery',
        description: serviceTitle,
        amount: totalFee,
        currency: booking.currency || 'INR',
        status: 'DUE',
      });

      res.status(201).json({ success: true, data: { engagement, letter } });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === 'string') {
      filter.status = req.query.status;
    }

    if (isAdminRole(user.role)) {
      // Admin sees all
    } else if (user.role === 'CUSTOMER' || user.role === 'CANDIDATE') {
      filter.customerId = user.id;
    } else {
      const companyId = await resolveProviderCompanyId(user);
      filter.$or = companyId
        ? [{ providerUserId: user.id }, { companyId: new mongoose.Types.ObjectId(companyId) }]
        : [{ providerUserId: user.id }];
    }

    const items = await EngagementModel.find(filter)
      .populate('customerId', 'fullName email')
      .populate('companyId', 'name slug city professionalClassification')
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

engagementsRouter.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { engagement } = await assertEngagementParticipant(req.params.id, req.user);

    const [letters, milestones, changeRequests, disputes, populatedEngagement] = await Promise.all([
      EngagementLetterModel.find({ engagementId: engagement._id }).sort({ version: -1 }).lean(),
      MilestoneModel.find({ engagementId: engagement._id }).sort({ sequence: 1 }).lean(),
      EngagementChangeRequestModel.find({ engagementId: engagement._id }).sort({ createdAt: -1 }).lean(),
      EngagementDisputeModel.find({ engagementId: engagement._id }).sort({ createdAt: -1 }).lean(),
      EngagementModel.findById(engagement._id)
        .populate('customerId', 'fullName email')
        .populate('companyId', 'name slug city professionalClassification')
        .populate('documentIds', 'originalName mimeType sizeBytes createdAt')
        .lean(),
    ]);

    res.json({
      success: true,
      data: {
        engagement: populatedEngagement,
        letters,
        milestones,
        changeRequests,
        disputes,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/engagements/:id/conflict-check - Provider records conflict-of-interest check
engagementsRouter.post(
  '/:id/conflict-check',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isProvider, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isProvider && !isAdmin) {
        return next(new AppError('Only the assigned provider or admin can record conflict checks', 403, 'FORBIDDEN'));
      }

      const schema = z.object({
        status: z.enum(['CLEARED', 'FLAGGED']),
        notes: z.string().trim().max(1500).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid conflict check payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      engagement.conflictCheckStatus = parsed.data.status;
      engagement.conflictCheckNotes = parsed.data.notes;
      engagement.conflictCheckedBy = new mongoose.Types.ObjectId(req.user!.id);
      engagement.conflictCheckedAt = new Date();
      if (parsed.data.status === 'FLAGGED') {
        engagement.status = 'ON_HOLD';
      }
      await engagement.save();

      await NotificationModel.create({
        userId: engagement.customerId,
        type: 'ENGAGEMENT_CONFLICT_CHECK',
        title:
          parsed.data.status === 'CLEARED'
            ? 'Conflict Check Cleared'
            : 'Conflict Check Flagged — Engagement On Hold',
        message:
          parsed.data.status === 'CLEARED'
            ? `Conflict check cleared for engagement ${engagement.engagementCode}.`
            : `Provider flagged a potential conflict on ${engagement.engagementCode}. Please review notes.`,
        link: '/workspace?tab=engagements',
      });

      res.json({ success: true, data: engagement });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/engagements/:id/letters - Create a new versioned engagement letter
engagementsRouter.post(
  '/:id/letters',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      if (['CANCELLED', 'COMPLETED'].includes(engagement.status)) {
        return next(new AppError('Cannot revise letter on a closed engagement', 400, 'INVALID_STATE'));
      }

      const schema = z.object({
        title: z.string().trim().min(3).max(200),
        scopeOfWork: z.string().trim().min(10).max(8000),
        deliverables: z.array(z.string().trim().min(1).max(400)).max(25).default([]),
        feeStructure: z.string().trim().min(3).max(2000),
        totalFee: z.number().min(0),
        paymentTerms: z.string().trim().min(3).max(2000),
        cancellationTerms: z.string().trim().min(3).max(2000),
        confidentialityTerms: z.string().trim().min(3).max(2000),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid engagement letter payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      await EngagementLetterModel.updateMany(
        { engagementId: engagement._id, status: { $in: ['DRAFT', 'SENT'] } },
        { $set: { status: 'SUPERSEDED' } }
      );

      const nextVersion = (engagement.activeLetterVersion || 0) + 1;
      const letter = await EngagementLetterModel.create({
        engagementId: engagement._id,
        version: nextVersion,
        ...parsed.data,
        currency: engagement.currency,
        createdBy: req.user!.id,
        status: 'SENT',
      });

      engagement.activeLetterVersion = nextVersion;
      engagement.totalFee = parsed.data.totalFee;
      engagement.customerAcceptedAt = undefined;
      engagement.providerAcceptedAt = undefined;
      engagement.status = 'AWAITING_ACCEPTANCE';
      await engagement.save();

      res.status(201).json({ success: true, data: letter });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/engagements/:id/accept - Customer or Provider accepts the active engagement letter
engagementsRouter.post(
  '/:id/accept',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isCustomer, isProvider } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isCustomer && !isProvider) {
        return next(new AppError('Only customer or provider can accept the engagement letter', 403, 'FORBIDDEN'));
      }
      if (engagement.conflictCheckStatus === 'FLAGGED') {
        return next(new AppError('Cannot accept an engagement with a flagged conflict check', 400, 'CONFLICT_FLAGGED'));
      }

      const letter = await EngagementLetterModel.findOne({
        engagementId: engagement._id,
        version: engagement.activeLetterVersion,
      });
      if (!letter) {
        return next(new AppError('Active engagement letter not found', 404, 'LETTER_NOT_FOUND'));
      }

      if (isProvider) {
        if (engagement.conflictCheckStatus !== 'CLEARED') {
          return next(
            new AppError(
              'Provider must clear the conflict-of-interest check before accepting the engagement',
              400,
              'CONFLICT_CHECK_REQUIRED'
            )
          );
        }
        letter.providerAcceptedAt = new Date();
        letter.providerAcceptedBy = new mongoose.Types.ObjectId(req.user!.id);
        engagement.providerAcceptedAt = letter.providerAcceptedAt;
      }

      if (isCustomer) {
        letter.customerAcceptedAt = new Date();
        letter.customerAcceptedBy = new mongoose.Types.ObjectId(req.user!.id);
        engagement.customerAcceptedAt = letter.customerAcceptedAt;
      }

      if (letter.customerAcceptedAt && letter.providerAcceptedAt) {
        letter.status = 'ACCEPTED';
        engagement.status = 'ACTIVE';
        engagement.startedAt = engagement.startedAt ?? new Date();
      } else {
        engagement.status = 'AWAITING_ACCEPTANCE';
      }

      await letter.save();
      await engagement.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'ENGAGEMENT_LETTER_ACCEPTED',
        resource: 'Engagement',
        resourceId: String(engagement._id),
        details: {
          version: letter.version,
          engagementStatus: engagement.status,
          by: isCustomer ? 'CUSTOMER' : 'PROVIDER',
        },
      });

      res.json({ success: true, data: { engagement, letter } });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/engagements/:id/documents - Attach an uploaded document to the engagement workspace
engagementsRouter.post(
  '/:id/documents',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      const schema = z.object({ documentId: z.string().min(1) });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.documentId)) {
        return next(new AppError('Invalid document ID', 400, 'INVALID_ID'));
      }

      const doc = await MarketplaceDocumentModel.findById(parsed.data.documentId);
      if (!doc || String(doc.ownerId) !== req.user!.id) {
        return next(new AppError('Document not found or not owned by you', 404, 'NOT_FOUND'));
      }

      if (!engagement.documentIds.some((id) => String(id) === String(doc._id))) {
        engagement.documentIds.push(doc._id as mongoose.Types.ObjectId);
        await engagement.save();
      }

      res.json({ success: true, data: engagement.documentIds });
    } catch (err) {
      next(err);
    }
  }
);

// ── Phase 3: Milestone Schedules & Razorpay Payments ──────────────────────────
engagementsRouter.post(
  '/:id/milestones',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isProvider, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isProvider && !isAdmin) {
        return next(new AppError('Only the provider or admin can add milestones', 403, 'FORBIDDEN'));
      }

      const schema = z.object({
        title: z.string().trim().min(2).max(200),
        description: z.string().trim().max(1500).optional(),
        amount: z.number().min(0),
        dueDate: z.string().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid milestone payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const last = await MilestoneModel.findOne({ engagementId: engagement._id })
        .sort({ sequence: -1 })
        .select('sequence')
        .lean();

      const milestone = await MilestoneModel.create({
        engagementId: engagement._id,
        sequence: (last?.sequence ?? 0) + 1,
        title: parsed.data.title,
        description: parsed.data.description,
        amount: parsed.data.amount,
        currency: engagement.currency,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined,
        status: 'DUE',
      });

      res.status(201).json({ success: true, data: milestone });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/milestones/:milestoneId/create-order',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isCustomer, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isCustomer && !isAdmin) {
        return next(new AppError('Only the customer can initiate milestone payment', 403, 'FORBIDDEN'));
      }
      if (engagement.status !== 'ACTIVE') {
        return next(
          new AppError(
            'Engagement must be ACTIVE (conflict check cleared and letter mutually accepted) before payment',
            400,
            'ENGAGEMENT_NOT_ACTIVE'
          )
        );
      }
      if (!mongoose.Types.ObjectId.isValid(req.params.milestoneId)) {
        return next(new AppError('Invalid milestone ID', 400, 'INVALID_ID'));
      }

      const milestone = await MilestoneModel.findOne({
        _id: req.params.milestoneId,
        engagementId: engagement._id,
      });
      if (!milestone) {
        return next(new AppError('Milestone not found', 404, 'NOT_FOUND'));
      }
      if (['PAID', 'IN_PROGRESS', 'SUBMITTED', 'APPROVED'].includes(milestone.status)) {
        return next(new AppError('Milestone is already paid', 400, 'ALREADY_PAID'));
      }
      if (milestone.amount <= 0) {
        return next(new AppError('Milestone amount must be greater than zero', 400, 'INVALID_AMOUNT'));
      }

      const amountPaise = Math.round(milestone.amount * 100);
      const { order, keyId, mode } = await createRazorpayOrder({
        amountPaise,
        currency: milestone.currency || 'INR',
        receipt: `eng_${engagement.engagementCode}_m${milestone.sequence}`.slice(0, 40),
        notes: {
          engagementId: String(engagement._id),
          milestoneId: String(milestone._id),
          engagementCode: engagement.engagementCode,
        },
      });

      milestone.razorpayOrderId = order.id;
      milestone.status = 'PAYMENT_INITIATED';
      await milestone.save();

      res.json({
        success: true,
        data: {
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
          keyId,
          mode,
          milestoneId: String(milestone._id),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/milestones/:milestoneId/verify-payment',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isCustomer, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isCustomer && !isAdmin) {
        return next(new AppError('Only the customer can verify milestone payment', 403, 'FORBIDDEN'));
      }
      if (!mongoose.Types.ObjectId.isValid(req.params.milestoneId)) {
        return next(new AppError('Invalid milestone ID', 400, 'INVALID_ID'));
      }

      const schema = z.object({
        razorpayOrderId: z.string().min(1),
        razorpayPaymentId: z.string().min(1),
        razorpaySignature: z.string().min(1),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid payment verification payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const milestone = await MilestoneModel.findOne({
        _id: req.params.milestoneId,
        engagementId: engagement._id,
      });
      if (!milestone) {
        return next(new AppError('Milestone not found', 404, 'NOT_FOUND'));
      }

      if (milestone.status === 'PAID' && milestone.razorpayPaymentId === parsed.data.razorpayPaymentId) {
        return res.json({ success: true, data: { milestone, duplicate: true } });
      }

      if (milestone.razorpayOrderId !== parsed.data.razorpayOrderId) {
        return next(new AppError('Order ID mismatch for milestone', 400, 'ORDER_MISMATCH'));
      }

      const validSig = await verifyRazorpayPaymentSignature({
        orderId: parsed.data.razorpayOrderId,
        paymentId: parsed.data.razorpayPaymentId,
        signature: parsed.data.razorpaySignature,
      });
      if (!validSig) {
        return next(new AppError('Invalid Razorpay payment signature', 400, 'INVALID_SIGNATURE'));
      }

      const paidAt = new Date();
      const receiptNumber = `RCPT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const companyId = engagement.companyId || new mongoose.Types.ObjectId();
      const payment = await PaymentModel.create({
        engagementId: engagement._id,
        milestoneId: milestone._id,
        bookingId: engagement.bookingId,
        customerId: engagement.customerId,
        companyId,
        amount: milestone.amount,
        currency: milestone.currency || 'INR',
        status: 'PAID',
        paymentMethod: 'GATEWAY',
        gateway: 'RAZORPAY',
        externalReference: parsed.data.razorpayPaymentId,
        receiptNumber,
        paidAt,
        verifiedAt: paidAt,
        recordedBy: req.user!.id,
      });

      const invoice = await InvoiceModel.create({
        invoiceNumber,
        engagementId: engagement._id,
        milestoneId: milestone._id,
        bookingId: engagement.bookingId,
        paymentId: payment._id,
        customerId: engagement.customerId,
        companyId,
        serviceName: `${engagement.title} — ${milestone.title}`,
        lineItems: [
          {
            description: `Milestone ${milestone.sequence}: ${milestone.title}`,
            quantity: 1,
            unitPrice: milestone.amount,
            amount: milestone.amount,
          },
        ],
        subtotal: milestone.amount,
        taxAmount: 0,
        totalAmount: milestone.amount,
        amountPaid: milestone.amount,
        outstandingAmount: 0,
        currency: milestone.currency || 'INR',
        status: 'PAID',
        issuedAt: paidAt,
        paidAt,
      });

      payment.invoiceId = invoice._id as mongoose.Types.ObjectId;
      await payment.save();

      milestone.status = 'PAID';
      milestone.razorpayPaymentId = parsed.data.razorpayPaymentId;
      milestone.paymentId = payment._id as mongoose.Types.ObjectId;
      milestone.invoiceId = invoice._id as mongoose.Types.ObjectId;
      milestone.paidAt = paidAt;
      await milestone.save();

      await NotificationModel.create({
        userId: engagement.providerUserId,
        type: 'MILESTONE_PAID',
        title: 'Milestone Payment Received',
        message: `Customer paid ${milestone.currency} ${milestone.amount.toLocaleString('en-IN')} for "${milestone.title}" (${engagement.engagementCode}).`,
        link: '/workspace?tab=engagements',
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'MILESTONE_PAYMENT_VERIFIED',
        resource: 'Milestone',
        resourceId: String(milestone._id),
        details: {
          engagementId: String(engagement._id),
          amount: milestone.amount,
          razorpayPaymentId: parsed.data.razorpayPaymentId,
          invoiceNumber,
        },
      });

      res.json({ success: true, data: { milestone, payment, invoice } });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/milestones/:milestoneId/refund',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isProvider, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isProvider && !isAdmin) {
        return next(new AppError('Only the provider or admin can issue a milestone refund', 403, 'FORBIDDEN'));
      }
      if (!mongoose.Types.ObjectId.isValid(req.params.milestoneId)) {
        return next(new AppError('Invalid milestone ID', 400, 'INVALID_ID'));
      }

      const milestone = await MilestoneModel.findOne({
        _id: req.params.milestoneId,
        engagementId: engagement._id,
      });
      if (!milestone || !milestone.razorpayPaymentId) {
        return next(new AppError('Paid Razorpay milestone not found', 404, 'NOT_FOUND'));
      }
      if (milestone.status === 'REFUNDED') {
        return next(new AppError('Milestone has already been refunded', 400, 'ALREADY_REFUNDED'));
      }

      const schema = z.object({
        amount: z.number().positive().optional(),
        reason: z.string().trim().max(500).optional(),
      });
      const parsed = schema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return next(new AppError('Invalid refund payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const refundAmount = parsed.data.amount ?? milestone.amount;
      if (refundAmount > milestone.amount) {
        return next(new AppError('Refund amount exceeds milestone amount', 400, 'INVALID_AMOUNT'));
      }

      const refund = await createRazorpayRefund({
        paymentId: milestone.razorpayPaymentId,
        amountPaise: Math.round(refundAmount * 100),
        notes: {
          engagementId: String(engagement._id),
          milestoneId: String(milestone._id),
          reason: parsed.data.reason || 'Engagement refund',
        },
      });

      milestone.status = 'REFUNDED';
      milestone.refundedAmount = refundAmount;
      milestone.refundId = refund.id;
      milestone.refundedAt = new Date();
      await milestone.save();

      if (milestone.paymentId) {
        await PaymentModel.updateOne(
          { _id: milestone.paymentId },
          { $set: { status: 'REFUNDED', refundedAt: new Date(), notes: parsed.data.reason } }
        );
      }
      if (milestone.invoiceId) {
        await InvoiceModel.updateOne({ _id: milestone.invoiceId }, { $set: { status: 'REFUNDED' } });
      }

      await NotificationModel.create({
        userId: engagement.customerId,
        type: 'MILESTONE_REFUNDED',
        title: 'Milestone Refund Processed',
        message: `Refund of ${milestone.currency} ${refundAmount.toLocaleString('en-IN')} initiated for "${milestone.title}".`,
        link: '/workspace?tab=engagements',
      });

      res.json({ success: true, data: { milestone, refund } });
    } catch (err) {
      next(err);
    }
  }
);

// ── Phase 4: Deliverables, Change Requests, Cancellations & Disputes ──────────
engagementsRouter.post(
  '/:id/milestones/:milestoneId/submit',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isProvider, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isProvider && !isAdmin) {
        return next(new AppError('Only the provider can submit milestone deliverables', 403, 'FORBIDDEN'));
      }
      const milestone = await MilestoneModel.findOne({
        _id: req.params.milestoneId,
        engagementId: engagement._id,
      });
      if (!milestone) {
        return next(new AppError('Milestone not found', 404, 'NOT_FOUND'));
      }

      const schema = z.object({
        deliverableNotes: z.string().trim().min(3).max(2000),
        deliverableDocIds: z.array(z.string()).max(10).default([]),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid deliverable payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      milestone.status = 'SUBMITTED';
      milestone.deliverableNotes = parsed.data.deliverableNotes;
      milestone.deliverableDocIds = parsed.data.deliverableDocIds
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));
      milestone.submittedAt = new Date();
      await milestone.save();

      await NotificationModel.create({
        userId: engagement.customerId,
        type: 'MILESTONE_SUBMITTED',
        title: 'Deliverable Submitted for Review',
        message: `Provider submitted deliverables for "${milestone.title}" (${engagement.engagementCode}).`,
        link: '/workspace?tab=engagements',
      });

      res.json({ success: true, data: milestone });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/milestones/:milestoneId/approve',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement, isCustomer, isAdmin } = await assertEngagementParticipant(req.params.id, req.user);
      if (!isCustomer && !isAdmin) {
        return next(new AppError('Only the customer can approve milestone deliverables', 403, 'FORBIDDEN'));
      }
      const milestone = await MilestoneModel.findOne({
        _id: req.params.milestoneId,
        engagementId: engagement._id,
      });
      if (!milestone) {
        return next(new AppError('Milestone not found', 404, 'NOT_FOUND'));
      }

      milestone.status = 'APPROVED';
      milestone.approvedAt = new Date();
      await milestone.save();

      const remaining = await MilestoneModel.countDocuments({
        engagementId: engagement._id,
        status: { $nin: ['APPROVED', 'CANCELLED', 'REFUNDED'] },
      });
      if (remaining === 0 && engagement.status === 'ACTIVE') {
        engagement.status = 'COMPLETED';
        engagement.completedAt = new Date();
        await engagement.save();
      }

      res.json({ success: true, data: { milestone, engagement } });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/change-requests',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      const schema = z.object({
        title: z.string().trim().min(3).max(200),
        description: z.string().trim().min(5).max(3000),
        feeDelta: z.number().default(0),
        timelineDeltaDays: z.number().int().default(0),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid change request', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const cr = await EngagementChangeRequestModel.create({
        engagementId: engagement._id,
        requestedBy: req.user!.id,
        requestedByRole: req.user!.role,
        ...parsed.data,
      });

      res.status(201).json({ success: true, data: cr });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/change-requests/:crId/respond',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      const cr = await EngagementChangeRequestModel.findOne({
        _id: req.params.crId,
        engagementId: engagement._id,
      });
      if (!cr || cr.status !== 'PENDING') {
        return next(new AppError('Pending change request not found', 404, 'NOT_FOUND'));
      }
      if (String(cr.requestedBy) === req.user!.id && !isAdminRole(req.user!.role)) {
        return next(new AppError('The other party must respond to this change request', 403, 'FORBIDDEN'));
      }

      const schema = z.object({
        decision: z.enum(['APPROVED', 'REJECTED']),
        responseNote: z.string().trim().max(1000).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid response payload', 400, 'VALIDATION_ERROR'));
      }

      cr.status = parsed.data.decision;
      cr.respondedBy = new mongoose.Types.ObjectId(req.user!.id);
      cr.respondedAt = new Date();
      cr.responseNote = parsed.data.responseNote;
      await cr.save();

      if (parsed.data.decision === 'APPROVED') {
        engagement.totalFee = Math.max(0, engagement.totalFee + cr.feeDelta);
        await engagement.save();
      }

      res.json({ success: true, data: cr });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/cancel',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      const schema = z.object({ reason: z.string().trim().min(5).max(1500) });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Cancellation reason is required', 400, 'VALIDATION_ERROR'));
      }

      engagement.status = 'CANCELLED';
      engagement.cancellationRequestedBy = new mongoose.Types.ObjectId(req.user!.id);
      engagement.cancellationReason = parsed.data.reason;
      engagement.cancelledAt = new Date();
      await engagement.save();

      await MilestoneModel.updateMany(
        { engagementId: engagement._id, status: { $in: ['PENDING', 'DUE', 'PAYMENT_INITIATED'] } },
        { $set: { status: 'CANCELLED' } }
      );

      res.json({ success: true, data: engagement });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/disputes',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      const schema = z.object({
        reasonCategory: z.enum(['SCOPE', 'QUALITY', 'DELAY', 'BILLING', 'OTHER']),
        description: z.string().trim().min(10).max(4000),
        evidenceDocIds: z.array(z.string()).max(10).default([]),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid dispute payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const disputeCode = `DSP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const dispute = await EngagementDisputeModel.create({
        disputeCode,
        engagementId: engagement._id,
        raisedBy: req.user!.id,
        raisedByRole: req.user!.role,
        reasonCategory: parsed.data.reasonCategory,
        description: parsed.data.description,
        evidenceDocIds: parsed.data.evidenceDocIds.filter((id) => mongoose.Types.ObjectId.isValid(id)),
      });

      engagement.status = 'DISPUTED';
      await engagement.save();

      try {
        await notifyAdmins({
          category: 'REQUEST',
          priority: 'CRITICAL',
          title: 'Engagement Dispute Raised',
          description: `Dispute ${dispute.disputeCode} raised on engagement ${engagement.engagementCode}.`,
          entityType: 'EngagementDispute',
          entityId: String(dispute._id),
          destinationTab: 'governance',
        });
      } catch {
        // Non-fatal
      }

      res.status(201).json({ success: true, data: dispute });
    } catch (err) {
      next(err);
    }
  }
);

engagementsRouter.post(
  '/:id/disputes/:disputeId/resolve',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { engagement } = await assertEngagementParticipant(req.params.id, req.user);
      const dispute = await EngagementDisputeModel.findOne({
        _id: req.params.disputeId,
        engagementId: engagement._id,
      });
      if (!dispute) {
        return next(new AppError('Dispute not found', 404, 'NOT_FOUND'));
      }

      const schema = z.object({
        resolutionSummary: z.string().trim().min(5).max(2000),
        refundAmount: z.number().min(0).optional(),
        nextEngagementStatus: z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED']).default('ACTIVE'),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid resolution payload', 400, 'VALIDATION_ERROR'));
      }

      dispute.status = 'RESOLVED';
      dispute.resolutionSummary = parsed.data.resolutionSummary;
      dispute.refundAmount = parsed.data.refundAmount;
      dispute.resolvedBy = new mongoose.Types.ObjectId(req.user!.id);
      dispute.resolvedAt = new Date();
      await dispute.save();

      engagement.status = parsed.data.nextEngagementStatus;
      await engagement.save();

      res.json({ success: true, data: { dispute, engagement } });
    } catch (err) {
      next(err);
    }
  }
);

