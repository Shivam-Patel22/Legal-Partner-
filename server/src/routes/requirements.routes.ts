import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import {
  RequirementModel,
  RequirementProposalModel,
  EngagementModel,
  EngagementLetterModel,
  MilestoneModel,
} from '../models/engagement.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ConsultantProfileModel } from '../models/consultant.model.js';
import { ConversationModel } from '../models/conversation.model.js';
import { UserModel } from '../models/user.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { checkAdvocateOpenBiddingEligibility } from '../services/regulatory.service.js';

export const requirementsRouter = Router();

const CUSTOMER_ROLES = ['CUSTOMER', 'CANDIDATE', 'SUPER_ADMIN', 'PLATFORM_ADMIN'];
const PROVIDER_AND_CONSULTANT_ROLES = [
  'PROVIDER',
  'PROVIDER_ADMIN',
  'PROVIDER_MEMBER',
  'FIRM_USER',
  'LEGAL_CONSULTANT',
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
];

function isAdminRole(role: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN';
}

async function resolveProviderContext(user: Express.Request['user']) {
  if (!user) return { companyId: null as string | null, consultantId: null as string | null };
  let companyId: string | null = null;
  let consultantId: string | null = null;

  if (user.companyId && mongoose.Types.ObjectId.isValid(user.companyId)) {
    companyId = user.companyId;
  } else if (mongoose.Types.ObjectId.isValid(user.id)) {
    const comp = await CompanyModel.findOne({ ownerId: user.id }).select('_id').lean();
    if (comp) companyId = String(comp._id);
  }

  if (user.role === 'LEGAL_CONSULTANT' && mongoose.Types.ObjectId.isValid(user.id)) {
    const consultant = await ConsultantProfileModel.findOne({ userId: user.id, status: 'APPROVED' })
      .select('_id')
      .lean();
    if (consultant) consultantId = String(consultant._id);
  }

  return { companyId, consultantId };
}

// POST /api/v1/requirements - Customer posts a new legal requirement
requirementsRouter.post(
  '/',
  authenticate,
  requireRole(CUSTOMER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(5).max(180),
        categoryId: z.string().optional(),
        serviceType: z.string().trim().min(2).max(120),
        description: z.string().trim().min(10).max(5000),
        jurisdiction: z.string().trim().min(2).max(100).default('India'),
        city: z.string().trim().max(100).optional(),
        urgency: z.enum(['STANDARD', 'PRIORITY', 'URGENT']).default('STANDARD'),
        budgetMin: z.number().min(0).optional(),
        budgetMax: z.number().min(0).optional(),
        currency: z.string().trim().min(2).max(8).default('INR'),
        preferredProviderType: z
          .enum(['ANY', 'LAW_FIRM', 'CS_CA_FIRM', 'LEGAL_CONSULTANT'])
          .default('ANY'),
        invitedCompanyIds: z.array(z.string()).max(10).default([]),
        documentIds: z.array(z.string()).max(10).default([]),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid requirement details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      if (
        parsed.data.budgetMin !== undefined &&
        parsed.data.budgetMax !== undefined &&
        parsed.data.budgetMax < parsed.data.budgetMin
      ) {
        return next(new AppError('Maximum budget cannot be less than minimum budget', 400, 'VALIDATION_ERROR'));
      }

      const validInvitedIds = parsed.data.invitedCompanyIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
      const validDocIds = parsed.data.documentIds.filter((id) => mongoose.Types.ObjectId.isValid(id));

      if (validDocIds.length > 0) {
        const ownedCount = await MarketplaceDocumentModel.countDocuments({
          _id: { $in: validDocIds },
          ownerId: req.user!.id,
        });
        if (ownedCount !== validDocIds.length) {
          return next(new AppError('Invalid supporting document reference', 403, 'FORBIDDEN_DOCUMENT'));
        }
      }

      const requirementCode = `REQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const requirement = await RequirementModel.create({
        requirementCode,
        customerId: req.user!.id,
        title: parsed.data.title,
        categoryId:
          parsed.data.categoryId && mongoose.Types.ObjectId.isValid(parsed.data.categoryId)
            ? parsed.data.categoryId
            : undefined,
        serviceType: parsed.data.serviceType,
        description: parsed.data.description,
        jurisdiction: parsed.data.jurisdiction,
        city: parsed.data.city,
        urgency: parsed.data.urgency,
        budgetMin: parsed.data.budgetMin,
        budgetMax: parsed.data.budgetMax,
        currency: parsed.data.currency,
        preferredProviderType: parsed.data.preferredProviderType,
        invitedCompanyIds: validInvitedIds,
        documentIds: validDocIds,
        status: validInvitedIds.length > 0 ? 'INVITED' : 'OPEN',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      if (validInvitedIds.length > 0) {
        const companies = await CompanyModel.find({ _id: { $in: validInvitedIds }, isActive: true })
          .select('ownerId name')
          .lean();
        if (companies.length > 0) {
          await NotificationModel.insertMany(
            companies.map((c) => ({
              userId: c.ownerId,
              type: 'REQUIREMENT_INVITATION',
              title: 'New Client Requirement Invitation',
              message: `You were invited to review requirement "${requirement.title}" (${requirementCode}).`,
              link: '/workspace?tab=requirements',
            }))
          );
        }
      }

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'REQUIREMENT_CREATED',
        resource: 'Requirement',
        resourceId: String(requirement._id),
        details: { requirementCode, status: requirement.status },
      });

      res.status(201).json({ success: true, data: requirement });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/requirements - List requirements (customer sees own; provider/consultant sees open/invited; admin sees all)
requirementsRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    if (isAdminRole(user.role)) {
      // Admin sees all
    } else if (user.role === 'CUSTOMER' || user.role === 'CANDIDATE') {
      filter.customerId = user.id;
    } else if (PROVIDER_AND_CONSULTANT_ROLES.includes(user.role)) {
      const { companyId, consultantId } = await resolveProviderContext(user);
      if (!companyId && !consultantId) {
        return res.json({ success: true, data: [] });
      }
      filter.status = status || { $in: ['OPEN', 'INVITED', 'IN_REVIEW'] };
      if (companyId) {
        filter.$or = [{ status: 'OPEN' }, { invitedCompanyIds: new mongoose.Types.ObjectId(companyId) }];
      } else {
        filter.status = 'OPEN';
      }
    } else {
      return next(new AppError('Access denied', 403, 'FORBIDDEN'));
    }

    const items = await RequirementModel.find(filter)
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const reqIds = items.map((i) => i._id);
    const proposalCounts = await RequirementProposalModel.aggregate([
      { $match: { requirementId: { $in: reqIds }, status: { $ne: 'WITHDRAWN' } } },
      { $group: { _id: '$requirementId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(proposalCounts.map((p) => [String(p._id), p.count as number]));

    res.json({
      success: true,
      data: items.map((item) => ({
        ...item,
        proposalCount: countMap.get(String(item._id)) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/requirements/:id - Requirement detail + proposals (owner/admin sees all proposals; provider sees own)
requirementsRouter.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid requirement ID', 400, 'INVALID_ID'));
    }

    const requirement = await RequirementModel.findById(req.params.id)
      .populate('categoryId', 'name slug')
      .populate('documentIds', 'originalName mimeType sizeBytes')
      .lean();
    if (!requirement) {
      return next(new AppError('Requirement not found', 404, 'NOT_FOUND'));
    }

    const user = req.user!;
    const isOwner = String(requirement.customerId) === user.id;
    const isAdmin = isAdminRole(user.role);

    if (!isOwner && !isAdmin) {
      if (!PROVIDER_AND_CONSULTANT_ROLES.includes(user.role)) {
        return next(new AppError('Access denied', 403, 'FORBIDDEN'));
      }
      const { companyId } = await resolveProviderContext(user);
      const isInvited =
        companyId && requirement.invitedCompanyIds.some((id) => String(id) === companyId);
      if (requirement.status !== 'OPEN' && !isInvited) {
        return next(new AppError('Access denied', 403, 'FORBIDDEN'));
      }
    }

    const proposalFilter: Record<string, unknown> = { requirementId: requirement._id };
    if (!isOwner && !isAdmin) {
      proposalFilter.submittedBy = user.id;
    }

    const proposals = await RequirementProposalModel.find(proposalFilter)
      .populate('companyId', 'name slug city ratingAverage ratingCount verificationStatus professionalClassification')
      .populate('consultantId', 'fullName expertise yearsOfExperience hourlyRate')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { requirement, proposals } });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/requirements/:id/proposals - Eligible provider/consultant submits quotation/proposal
requirementsRouter.post(
  '/:id/proposals',
  authenticate,
  requireRole(PROVIDER_AND_CONSULTANT_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid requirement ID', 400, 'INVALID_ID'));
      }

      const requirement = await RequirementModel.findById(req.params.id);
      if (!requirement || !['OPEN', 'INVITED', 'IN_REVIEW'].includes(requirement.status)) {
        return next(new AppError('Requirement is not accepting proposals', 400, 'REQUIREMENT_CLOSED'));
      }

      const { companyId, consultantId } = await resolveProviderContext(req.user);
      if (!companyId && !consultantId) {
        return next(
          new AppError(
            'Only verified service providers or approved legal consultants can submit proposals',
            403,
            'PROVIDER_PROFILE_REQUIRED'
          )
        );
      }

      if (companyId) {
        const company = await CompanyModel.findById(companyId)
          .select('verificationStatus isActive')
          .lean();
        if (!company || company.verificationStatus !== 'VERIFIED' || !company.isActive) {
          return next(new AppError('Your firm must be verified and active to submit proposals', 403, 'NOT_VERIFIED'));
        }
        const eligibility = await checkAdvocateOpenBiddingEligibility({
          companyId,
          invitedCompanyIds: requirement.invitedCompanyIds,
        });
        if (!eligibility.allowed) {
          return next(new AppError(eligibility.reason!, 403, 'REGULATORY_APPROVAL_REQUIRED'));
        }
      }

      const schema = z.object({
        proposalType: z.enum(['INTEREST_EXPRESSION', 'QUOTATION']).default('QUOTATION'),
        proposedFee: z.number().min(0),
        currency: z.string().trim().min(2).max(8).default('INR'),
        estimatedTimelineDays: z.number().int().min(1).max(730),
        scopeSummary: z.string().trim().min(10).max(3000),
        deliverables: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
        suggestedMilestones: z
          .array(
            z.object({
              title: z.string().trim().min(2).max(160),
              amount: z.number().min(0),
              description: z.string().trim().max(500).optional(),
            })
          )
          .max(12)
          .default([]),
        validDays: z.number().int().min(1).max(90).default(14),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid proposal payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const existing = await RequirementProposalModel.findOne({
        requirementId: requirement._id,
        submittedBy: req.user!.id,
        status: { $in: ['SUBMITTED', 'SHORTLISTED'] },
      }).lean();
      if (existing) {
        return next(new AppError('You already have an active proposal for this requirement', 409, 'DUPLICATE_PROPOSAL'));
      }

      const proposal = await RequirementProposalModel.create({
        requirementId: requirement._id,
        companyId: companyId || undefined,
        consultantId: consultantId || undefined,
        submittedBy: req.user!.id,
        proposalType: parsed.data.proposalType,
        proposedFee: parsed.data.proposedFee,
        currency: parsed.data.currency,
        estimatedTimelineDays: parsed.data.estimatedTimelineDays,
        scopeSummary: parsed.data.scopeSummary,
        deliverables: parsed.data.deliverables,
        suggestedMilestones: parsed.data.suggestedMilestones,
        validUntil: new Date(Date.now() + parsed.data.validDays * 24 * 60 * 60 * 1000),
        status: 'SUBMITTED',
      });

      if (requirement.status === 'OPEN' || requirement.status === 'INVITED') {
        requirement.status = 'IN_REVIEW';
        await requirement.save();
      }

      await NotificationModel.create({
        userId: requirement.customerId,
        type: 'PROPOSAL_RECEIVED',
        title: 'New Proposal Received',
        message: `A proposal was submitted for "${requirement.title}" (${requirement.requirementCode}).`,
        link: '/workspace?tab=requirements',
      });

      res.status(201).json({ success: true, data: proposal });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/requirements/:id/proposals/:proposalId/select - Customer selects proposal -> creates Engagement + Draft Letter + Milestones
requirementsRouter.post(
  '/:id/proposals/:proposalId/select',
  authenticate,
  requireRole(CUSTOMER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (
        !mongoose.Types.ObjectId.isValid(req.params.id) ||
        !mongoose.Types.ObjectId.isValid(req.params.proposalId)
      ) {
        return next(new AppError('Invalid ID', 400, 'INVALID_ID'));
      }

      const requirement = await RequirementModel.findById(req.params.id);
      if (!requirement) {
        return next(new AppError('Requirement not found', 404, 'NOT_FOUND'));
      }
      if (String(requirement.customerId) !== req.user!.id && !isAdminRole(req.user!.role)) {
        return next(new AppError('Access denied', 403, 'FORBIDDEN'));
      }
      if (requirement.status === 'ENGAGED' || requirement.status === 'CANCELLED') {
        return next(new AppError('Requirement has already been engaged or cancelled', 400, 'INVALID_STATE'));
      }

      const proposal = await RequirementProposalModel.findOne({
        _id: req.params.proposalId,
        requirementId: requirement._id,
      });
      if (!proposal || !['SUBMITTED', 'SHORTLISTED'].includes(proposal.status)) {
        return next(new AppError('Proposal is not eligible for selection', 400, 'INVALID_PROPOSAL'));
      }

      proposal.status = 'SELECTED';
      proposal.respondedAt = new Date();
      await proposal.save();

      await RequirementProposalModel.updateMany(
        {
          requirementId: requirement._id,
          _id: { $ne: proposal._id },
          status: { $in: ['SUBMITTED', 'SHORTLISTED'] },
        },
        { $set: { status: 'DECLINED', respondedAt: new Date(), declineReason: 'Another proposal was selected' } }
      );

      const engagementCode = `ENG-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      let conversationId: mongoose.Types.ObjectId | undefined;
      if (proposal.companyId) {
        const [customerUser, providerUser] = await Promise.all([
          UserModel.findById(requirement.customerId).select('fullName email role').lean(),
          UserModel.findById(proposal.submittedBy).select('fullName email role').lean(),
        ]);
        if (customerUser && providerUser) {
          const conv = await ConversationModel.create({
            title: `Engagement: ${requirement.title}`,
            companyId: proposal.companyId,
            createdBy: requirement.customerId,
            participants: [
              {
                userId: requirement.customerId,
                role: customerUser.role,
                name: customerUser.fullName,
                email: customerUser.email,
              },
              {
                userId: proposal.submittedBy,
                role: providerUser.role,
                name: providerUser.fullName,
                email: providerUser.email,
              },
            ],
          });
          conversationId = conv._id as mongoose.Types.ObjectId;
        }
      }

      const engagement = await EngagementModel.create({
        engagementCode,
        sourceType: 'REQUIREMENT',
        requirementId: requirement._id,
        proposalId: proposal._id,
        customerId: requirement.customerId,
        companyId: proposal.companyId,
        providerUserId: proposal.submittedBy,
        consultantId: proposal.consultantId,
        conversationId,
        title: requirement.title,
        scopeSummary: proposal.scopeSummary,
        totalFee: proposal.proposedFee,
        currency: proposal.currency,
        conflictCheckStatus: 'PENDING',
        status: 'AWAITING_ACCEPTANCE',
        activeLetterVersion: 1,
        documentIds: requirement.documentIds,
      });

      const letter = await EngagementLetterModel.create({
        engagementId: engagement._id,
        version: 1,
        title: `Engagement Letter — ${requirement.title}`,
        scopeOfWork: proposal.scopeSummary,
        deliverables: proposal.deliverables,
        feeStructure: `Total Agreed Fee: ${proposal.currency} ${proposal.proposedFee.toLocaleString('en-IN')}`,
        totalFee: proposal.proposedFee,
        currency: proposal.currency,
        paymentTerms: 'Milestone-based payment schedule via Razorpay.',
        cancellationTerms:
          'Either party may request cancellation prior to milestone completion subject to completed-work settlement.',
        confidentialityTerms:
          'All shared client documents and communications are strictly confidential and subject to professional privilege.',
        createdBy: req.user!.id,
        status: 'SENT',
      });

      const milestonesToCreate =
        proposal.suggestedMilestones && proposal.suggestedMilestones.length > 0
          ? proposal.suggestedMilestones.map((m, idx) => ({
              engagementId: engagement._id,
              sequence: idx + 1,
              title: m.title,
              description: m.description,
              amount: m.amount,
              currency: proposal.currency,
              status: idx === 0 ? 'DUE' : 'PENDING',
            }))
          : [
              {
                engagementId: engagement._id,
                sequence: 1,
                title: 'Engagement Retainer & Full Scope',
                description: proposal.scopeSummary,
                amount: proposal.proposedFee,
                currency: proposal.currency,
                status: 'DUE',
              },
            ];

      await MilestoneModel.insertMany(milestonesToCreate);

      requirement.status = 'ENGAGED';
      requirement.engagedId = engagement._id as mongoose.Types.ObjectId;
      await requirement.save();

      await NotificationModel.create({
        userId: proposal.submittedBy,
        type: 'PROPOSAL_SELECTED',
        title: 'Your Proposal Was Selected',
        message: `Engagement ${engagementCode} has been created for "${requirement.title}". Complete conflict check and accept the engagement letter to begin.`,
        link: '/workspace?tab=engagements',
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'REQUIREMENT_PROPOSAL_SELECTED',
        resource: 'Engagement',
        resourceId: String(engagement._id),
        details: { requirementId: String(requirement._id), proposalId: String(proposal._id), engagementCode },
      });

      res.status(201).json({ success: true, data: { engagement, letter } });
    } catch (err) {
      next(err);
    }
  }
);
