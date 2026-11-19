import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  FirmReadinessModel,
  IntegrationPlanModel,
  ReadinessRating,
} from '../models/firmReadiness.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const readinessRouter = Router();

readinessRouter.use(requireFeature('FIRM_READINESS'));
readinessRouter.use(requireDatabase);
readinessRouter.use(authenticate);

const assessReadinessSchema = z.object({
  firmId: z.string().min(1),
  factors: z.array(
    z.object({
      factorKey: z.string().min(1),
      factorName: z.string().min(1),
      rating: z.enum(['STRONG', 'ADEQUATE', 'GAP']),
      evidenceLabel: z.string().default('SELF_REPORTED'),
      notes: z.string().default(''),
    })
  ),
  overallRating: z.enum(['STRONG', 'ADEQUATE', 'GAP']).optional(),
});

const createIntegrationPlanSchema = z.object({
  placementId: z.string().min(1),
  candidateRef: z.string().min(1),
  mandateRef: z.string().min(1),
  firmId: z.string().min(1),
  sponsorName: z.string().min(1),
  sponsorRole: z.string().optional(),
  milestones: z
    .array(
      z.object({
        day: z.union([z.literal(30), z.literal(90), z.literal(180), z.literal(365)]),
        title: z.string().min(1),
        description: z.string().default(''),
        targetMetric: z.string().optional(),
      })
    )
    .optional(),
  connectivityIndicators: z
    .array(
      z.object({
        key: z.string().min(1),
        name: z.string().min(1),
        status: z.enum(['CONNECTED', 'IN_PROGRESS', 'BLOCKED']).default('IN_PROGRESS'),
        notes: z.string().optional(),
      })
    )
    .optional(),
});

const updateMilestoneSchema = z.object({
  completed: z.boolean(),
  actualMetric: z.string().optional(),
  notes: z.string().optional(),
});

const ALLOWED_READINESS_ROLES = [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
];

// GET /api/v1/readiness/:firmId - Get readiness assessment for firm
readinessRouter.get(
  '/:firmId',
  requireRole(ALLOWED_READINESS_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { firmId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(firmId)) {
        return next(new AppError('Invalid firm ID', 400, 'INVALID_ID'));
      }

      if (req.user?.role === 'FIRM_USER' && req.user.firmId && String(req.user.firmId) !== firmId) {
        return next(new AppError('Access denied: Firm scope restricted', 403, 'FORBIDDEN'));
      }

      const readiness = await FirmReadinessModel.findOne({ firmId: new mongoose.Types.ObjectId(firmId) }).lean();
      if (!readiness) {
        return res.status(200).json({
          success: true,
          data: null,
          message: 'No readiness assessment recorded for this firm yet',
        });
      }

      res.status(200).json({
        success: true,
        data: readiness,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/readiness - Save or update firm readiness assessment
readinessRouter.post(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = assessReadinessSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid readiness payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { firmId, factors } = parsed.data;
      if (!mongoose.Types.ObjectId.isValid(firmId)) {
        return next(new AppError('Invalid firm ID', 400, 'INVALID_ID'));
      }

      // Compute overall rating if not supplied
      let overallRating: ReadinessRating = parsed.data.overallRating || 'ADEQUATE';
      if (!parsed.data.overallRating && factors.length > 0) {
        const hasGap = factors.some((f) => f.rating === 'GAP');
        const strongCount = factors.filter((f) => f.rating === 'STRONG').length;
        if (hasGap) {
          overallRating = 'GAP';
        } else if (strongCount >= factors.length / 2) {
          overallRating = 'STRONG';
        }
      }

      const readiness = await FirmReadinessModel.findOneAndUpdate(
        { firmId: new mongoose.Types.ObjectId(firmId) },
        {
          factors,
          overallRating,
          assessedByUserId: new mongoose.Types.ObjectId(req.user!.id),
          assessedByUserEmail: req.user!.email,
        },
        { new: true, upsert: true }
      );

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'FIRM_READINESS_ASSESSED',
        resource: 'FIRM_READINESS',
        resourceId: readiness._id.toString(),
        details: { firmId, overallRating, factorCount: factors.length },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: readiness,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ======================= INTEGRATION PLANS =======================

export const integrationPlanRouter = Router();

integrationPlanRouter.use(requireFeature('FIRM_READINESS'));
integrationPlanRouter.use(requireDatabase);
integrationPlanRouter.use(authenticate);

// GET /api/v1/integration-plans/:placementId
integrationPlanRouter.get(
  '/:placementId',
  requireRole(ALLOWED_READINESS_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { placementId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(placementId)) {
        return next(new AppError('Invalid placement ID', 400, 'INVALID_ID'));
      }

      const plan = await IntegrationPlanModel.findOne({
        placementId: new mongoose.Types.ObjectId(placementId),
      }).lean();

      if (!plan) {
        return res.status(200).json({
          success: true,
          data: null,
          message: 'No integration plan created yet for this placement',
        });
      }

      if (req.user?.role === 'FIRM_USER' && req.user.firmId && String(req.user.firmId) !== String(plan.firmId)) {
        return next(new AppError('Access denied: Firm scope restricted', 403, 'FORBIDDEN'));
      }

      res.status(200).json({
        success: true,
        data: plan,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/integration-plans
integrationPlanRouter.post(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createIntegrationPlanSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid integration plan payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { placementId, candidateRef, mandateRef, firmId, sponsorName, sponsorRole } = parsed.data;

      const defaultMilestones = parsed.data.milestones || [
        { day: 30, title: 'Day 30: Practice Onboarding & Conflict Verification', description: 'Systems setup, partner introduction, lateral client notification protocol initiated.', targetMetric: '100% systems access & clearance pack validated' },
        { day: 90, title: 'Day 90: First Mandate Origination & Client Transition', description: 'Initial pitch activities with key portable clients; matter transfers established.', targetMetric: 'At least 3 core clients actively transferred' },
        { day: 180, title: 'Day 180: Cross-Practice Engagement & Mid-Year Review', description: 'Cross-selling mandates across corporate, tax, and disputes practices.', targetMetric: '50% of expected book origination achieved' },
        { day: 365, title: 'Day 365: Annual Realization & Lockstep/Compensation Review', description: 'Full year book realization, team integration, and long-term partnership review.', targetMetric: 'Attain or exceed conservative portable book target' },
      ];

      const defaultConnectivity = parsed.data.connectivityIndicators || [
        { key: 'PRACTICE_LEADERSHIP', name: 'Executive Sponsor Direct Check-in', status: 'CONNECTED' },
        { key: 'KM_PORTAL', name: 'Knowledge Management & Document Templates', status: 'IN_PROGRESS' },
        { key: 'CROSS_SELL', name: 'Inter-Departmental Referral Network', status: 'IN_PROGRESS' },
        { key: 'BILLING_SYSTEMS', name: 'Time-Recording & Client Billing Onboarding', status: 'CONNECTED' },
      ];

      const plan = await IntegrationPlanModel.create({
        placementId: new mongoose.Types.ObjectId(placementId),
        candidateRef,
        mandateRef,
        firmId: new mongoose.Types.ObjectId(firmId),
        sponsorName,
        sponsorRole: sponsorRole || 'Practice Head / Managing Partner',
        milestones: defaultMilestones,
        connectivityIndicators: defaultConnectivity,
        status: 'ACTIVE',
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'INTEGRATION_PLAN_CREATED',
        resource: 'INTEGRATION_PLAN',
        resourceId: plan._id.toString(),
        details: { placementId, candidateRef, sponsorName },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(201).json({
        success: true,
        data: plan,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/integration-plans/:id/milestones/:milestoneIndex
integrationPlanRouter.patch(
  '/:id/milestones/:milestoneIndex',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id, milestoneIndex } = req.params;
      const idx = parseInt(milestoneIndex, 10);
      if (!mongoose.Types.ObjectId.isValid(id) || isNaN(idx)) {
        return next(new AppError('Invalid plan ID or milestone index', 400, 'INVALID_PARAMS'));
      }

      const plan = await IntegrationPlanModel.findById(id);
      if (!plan) {
        return next(new AppError('Integration plan not found', 404, 'NOT_FOUND'));
      }

      if (idx < 0 || idx >= plan.milestones.length) {
        return next(new AppError('Milestone index out of range', 400, 'INDEX_OUT_OF_BOUNDS'));
      }

      const parsed = updateMilestoneSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid milestone update payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      plan.milestones[idx].completed = parsed.data.completed;
      if (parsed.data.completed) {
        plan.milestones[idx].completedAt = new Date();
      } else {
        plan.milestones[idx].completedAt = undefined;
      }
      if (parsed.data.actualMetric !== undefined) {
        plan.milestones[idx].actualMetric = parsed.data.actualMetric;
      }
      if (parsed.data.notes !== undefined) {
        plan.milestones[idx].notes = parsed.data.notes;
      }

      await plan.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'INTEGRATION_MILESTONE_UPDATED',
        resource: 'INTEGRATION_PLAN',
        resourceId: plan._id.toString(),
        details: { milestoneIndex: idx, day: plan.milestones[idx].day, completed: parsed.data.completed },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: plan,
      });
    } catch (err) {
      next(err);
    }
  }
);
