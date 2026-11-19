import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  PlacementModel,
  PortabilityEstimateModel,
  OutcomeCheckpointModel,
} from '../models/placement.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const placementRouter = Router();

// Middleware: Feature flag, DB connectivity, Auth
placementRouter.use(requireFeature('PORTABILITY_CALIBRATION'));
placementRouter.use(requireDatabase);
placementRouter.use(authenticate);

// Validation Schemas
const createPlacementSchema = z.object({
  candidateRef: z.string().min(1),
  mandateRef: z.string().min(1),
  firmId: z.string().min(1),
  practiceArea: z.string().default('General Practice'),
  startDate: z.string().datetime().optional(),
});

const createEstimateSchema = z.object({
  scenarios: z.object({
    conservative: z.union([z.number(), z.string()]),
    expected: z.union([z.number(), z.string()]),
    optimistic: z.union([z.number(), z.string()]),
  }),
  confidenceLevel: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  evidenceMix: z.object({
    auditedHistoryPct: z.number().min(0).max(100),
    clientAttestationPct: z.number().min(0).max(100),
    selfReportedPct: z.number().min(0).max(100),
  }),
  assumptions: z.array(z.string()).default([]),
  riskFlags: z.array(z.string()).default([]),
});

const createCheckpointSchema = z.object({
  day: z.enum(['DAY_30', 'DAY_90', 'DAY_180', 'DAY_365']),
  actualOrigination: z.union([z.number(), z.string()]),
  clientsRetained: z.number().min(0).default(0),
  teamMembersRetained: z.number().min(0).default(0),
  notes: z.string().default(''),
  evidenceLabel: z.enum(['AUDITED', 'ATTESTED', 'SELF_REPORTED']).default('SELF_REPORTED'),
});

const ALLOWED_PLACEMENT_ROLES = [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
];

// GET /api/v1/placements - List placements (scoped if FIRM_USER)
placementRouter.get(
  '/',
  requireRole(ALLOWED_PLACEMENT_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query: Record<string, unknown> = {};
      if (req.user?.role === 'FIRM_USER' && req.user.firmId) {
        query.firmId = req.user.firmId;
      }

      const placements = await PlacementModel.find(query)
        .sort({ createdAt: -1 })
        .populate('latestEstimateId')
        .lean();

      res.status(200).json({
        success: true,
        data: placements,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/placements - Create placement record
placementRouter.post(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createPlacementSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid placement payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { candidateRef, mandateRef, firmId, practiceArea, startDate } = parsed.data;

      const placement = await PlacementModel.create({
        candidateRef,
        mandateRef,
        firmId: new mongoose.Types.ObjectId(firmId),
        practiceArea,
        startDate: startDate ? new Date(startDate) : new Date(),
        status: 'PLACED',
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PLACEMENT_CREATED',
        resource: 'PLACEMENT',
        resourceId: placement._id.toString(),
        details: { candidateRef, mandateRef, firmId, practiceArea },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(201).json({
        success: true,
        data: placement,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/placements/:id - Get single placement with estimates & checkpoints
placementRouter.get(
  '/:id',
  requireRole(ALLOWED_PLACEMENT_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid placement ID', 400, 'INVALID_ID'));
      }

      const placement = await PlacementModel.findById(id);
      if (!placement) {
        return next(new AppError('Placement not found', 404, 'NOT_FOUND'));
      }

      if (req.user?.role === 'FIRM_USER' && req.user.firmId && String(placement.firmId) !== String(req.user.firmId)) {
        return next(new AppError('Access denied: Firm scope restricted', 403, 'FORBIDDEN'));
      }

      const [estimates, checkpoints] = await Promise.all([
        PortabilityEstimateModel.find({ placementId: placement._id }).sort({ revision: -1 }).lean(),
        OutcomeCheckpointModel.find({ placementId: placement._id }).sort({ recordedAt: 1 }).lean(),
      ]);

      res.status(200).json({
        success: true,
        data: {
          placement,
          estimates,
          checkpoints,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/placements/:id/estimate - Add recruiter portability estimate
placementRouter.post(
  '/:id/estimate',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid placement ID', 400, 'INVALID_ID'));
      }

      const placement = await PlacementModel.findById(id);
      if (!placement) {
        return next(new AppError('Placement not found', 404, 'NOT_FOUND'));
      }

      const parsed = createEstimateSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid estimate payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const latestEstimate = await PortabilityEstimateModel.findOne({ placementId: placement._id }).sort({ revision: -1 });

      // If the latest estimate is locked, creating a new estimate creates revision + 1
      const revision = latestEstimate ? latestEstimate.revision + 1 : 1;

      const newEstimate = await PortabilityEstimateModel.create({
        placementId: placement._id,
        revision,
        previousRevisionId: latestEstimate ? latestEstimate._id : undefined,
        enteredByUserId: new mongoose.Types.ObjectId(req.user!.id),
        enteredByUserEmail: req.user!.email,
        scenarios: parsed.data.scenarios,
        confidenceLevel: parsed.data.confidenceLevel,
        evidenceMix: parsed.data.evidenceMix,
        assumptions: parsed.data.assumptions,
        riskFlags: parsed.data.riskFlags,
      });

      placement.latestEstimateId = newEstimate._id as mongoose.Types.ObjectId;
      await placement.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PORTABILITY_ESTIMATE_RECORDED',
        resource: 'PLACEMENT',
        resourceId: placement._id.toString(),
        details: { revision, scenarios: parsed.data.scenarios, confidenceLevel: parsed.data.confidenceLevel },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(201).json({
        success: true,
        data: newEstimate,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/placements/:id/estimate/lock - Lock estimate (immutability)
placementRouter.post(
  '/:id/estimate/lock',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid placement ID', 400, 'INVALID_ID'));
      }

      const placement = await PlacementModel.findById(id);
      if (!placement) {
        return next(new AppError('Placement not found', 404, 'NOT_FOUND'));
      }

      const latestEstimate = await PortabilityEstimateModel.findOne({ placementId: placement._id }).sort({ revision: -1 });
      if (!latestEstimate) {
        return next(new AppError('No estimate found to lock', 404, 'NOT_FOUND'));
      }

      if (latestEstimate.lockedAt) {
        return res.status(200).json({
          success: true,
          message: 'Estimate is already locked and immutable',
          data: latestEstimate,
        });
      }

      latestEstimate.lockedAt = new Date();
      latestEstimate.lockedByUserId = new mongoose.Types.ObjectId(req.user!.id);
      await latestEstimate.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'PORTABILITY_ESTIMATE_LOCKED',
        resource: 'PORTABILITY_ESTIMATE',
        resourceId: latestEstimate._id.toString(),
        details: { placementId: id, revision: latestEstimate.revision, lockedAt: latestEstimate.lockedAt },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: latestEstimate,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/placements/:id/checkpoints - Record outcome checkpoint (Day 30/90/180/365)
placementRouter.post(
  '/:id/checkpoints',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid placement ID', 400, 'INVALID_ID'));
      }

      const placement = await PlacementModel.findById(id);
      if (!placement) {
        return next(new AppError('Placement not found', 404, 'NOT_FOUND'));
      }

      const parsed = createCheckpointSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid checkpoint payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const checkpoint = await OutcomeCheckpointModel.create({
        placementId: placement._id,
        day: parsed.data.day,
        actualOrigination: parsed.data.actualOrigination,
        clientsRetained: parsed.data.clientsRetained,
        teamMembersRetained: parsed.data.teamMembersRetained,
        notes: parsed.data.notes,
        evidenceLabel: parsed.data.evidenceLabel,
        recordedByUserId: new mongoose.Types.ObjectId(req.user!.id),
        recordedAt: new Date(),
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'OUTCOME_CHECKPOINT_RECORDED',
        resource: 'OUTCOME_CHECKPOINT',
        resourceId: checkpoint._id.toString(),
        details: { placementId: id, day: parsed.data.day, actualOrigination: parsed.data.actualOrigination },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(201).json({
        success: true,
        data: checkpoint,
      });
    } catch (err) {
      next(err);
    }
  }
);
