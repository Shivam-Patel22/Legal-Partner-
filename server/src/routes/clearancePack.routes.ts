import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ClearancePackModel,
  ClearanceTimelineModel,
  IAssessedParty,
} from '../models/clearancePack.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const clearancePackRouter = Router();

clearancePackRouter.use(requireFeature('CLEARANCE_PACK'));
clearancePackRouter.use(requireDatabase);
clearancePackRouter.use(authenticate);

const createPackSchema = z.object({
  candidateId: z.string().min(1),
  firmId: z.string().min(1),
  mandateId: z.string().optional(),
  partiesAssessed: z.array(
    z.object({
      name: z.string().min(1),
      role: z.string().min(1),
      matterType: z.string().optional(),
      status: z.enum(['CLEAR', 'POTENTIAL_CONFLICT', 'BLOCKED']),
      notes: z.string().optional(),
    })
  ).default([]),
  ethicalWallsRequired: z.boolean().default(false),
  ethicalWallDetails: z.string().optional(),
  minimumNecessaryScope: z.string().optional(),
});

// POST /api/v1/clearance-packs
clearancePackRouter.post(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createPackSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid clearance pack payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const pack = await ClearancePackModel.create({
        ...parsed.data,
        candidateId: new mongoose.Types.ObjectId(parsed.data.candidateId),
        firmId: new mongoose.Types.ObjectId(parsed.data.firmId),
        mandateId: parsed.data.mandateId ? new mongoose.Types.ObjectId(parsed.data.mandateId) : undefined,
        createdBy: req.user!.email,
        status: 'DRAFT',
      });

      // Initialize timeline
      const timeline = await ClearanceTimelineModel.create({
        clearancePackId: pack._id,
        milestones: [
          {
            stage: 'PACK_CREATED',
            timestamp: new Date(),
            actor: req.user!.email,
            notes: 'Clearance pack initiated under minimum disclosure standard.',
          },
        ],
        elapsedHours: 0,
      });

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'CLEARANCE_PACK_CREATED',
          resource: 'CLEARANCE_PACK',
          resourceId: pack._id.toString(),
          status: 'SUCCESS',
        });
      } catch {
        // Continue
      }

      res.status(201).json({
        success: true,
        data: { pack, timeline },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/clearance-packs
clearancePackRouter.get(
  '/',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query: Record<string, unknown> = {};
      if (req.query.candidateId) query.candidateId = req.query.candidateId;
      if (req.query.firmId) query.firmId = req.query.firmId;
      if (req.query.mandateId) query.mandateId = req.query.mandateId;
      if (req.query.status) query.status = req.query.status;

      if (req.user?.role === 'FIRM_USER' && req.user.firmId) {
        query.firmId = req.user.firmId;
      }

      const packs = await ClearancePackModel.find(query).sort({ createdAt: -1 }).lean();

      res.status(200).json({
        success: true,
        data: packs,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/clearance-packs/:id
clearancePackRouter.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pack = await ClearancePackModel.findById(req.params.id);
      if (!pack) {
        return next(new AppError('Clearance pack not found', 404, 'NOT_FOUND'));
      }

      if (req.user?.role === 'FIRM_USER' && req.user.firmId && String(pack.firmId) !== String(req.user.firmId)) {
        return next(new AppError('Access denied: firm restricted', 403, 'FORBIDDEN'));
      }

      const timeline = await ClearanceTimelineModel.findOne({ clearancePackId: pack._id }).lean();

      res.status(200).json({
        success: true,
        data: {
          pack,
          timeline,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/clearance-packs/:id/timeline
clearancePackRouter.patch(
  '/:id/timeline',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stageSchema = z.object({
        stage: z.string().min(1),
        status: z.enum(['DRAFT', 'READY', 'SUBMITTED', 'CLEARED', 'BLOCKED']).optional(),
        notes: z.string().optional(),
      });

      const parsed = stageSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid timeline update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const pack = await ClearancePackModel.findById(req.params.id);
      if (!pack) {
        return next(new AppError('Clearance pack not found', 404, 'NOT_FOUND'));
      }

      let timeline = await ClearanceTimelineModel.findOne({ clearancePackId: pack._id });
      if (!timeline) {
        timeline = await ClearanceTimelineModel.create({
          clearancePackId: pack._id,
          milestones: [],
          elapsedHours: 0,
        });
      }

      const now = new Date();
      timeline.milestones.push({
        stage: parsed.data.stage,
        timestamp: now,
        actor: req.user!.email,
        notes: parsed.data.notes,
      });

      const firstTime = timeline.milestones[0]?.timestamp || now;
      timeline.elapsedHours = Math.round(((now.getTime() - new Date(firstTime).getTime()) / (1000 * 60 * 60)) * 10) / 10;

      if (parsed.data.status) {
        pack.status = parsed.data.status;
        if (parsed.data.status === 'CLEARED') {
          pack.clearedAt = now;
          timeline.timeToClearDays = Math.round((timeline.elapsedHours / 24) * 10) / 10;
        } else if (parsed.data.status === 'SUBMITTED') {
          pack.submittedAt = now;
        }
        await pack.save();
      }

      await timeline.save();

      res.status(200).json({
        success: true,
        data: { pack, timeline },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/clearance-packs/:id/export?format=json|csv
clearancePackRouter.get(
  '/:id/export',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pack = await ClearancePackModel.findById(req.params.id);
      if (!pack) {
        return next(new AppError('Clearance pack not found', 404, 'NOT_FOUND'));
      }

      const timeline = await ClearanceTimelineModel.findOne({ clearancePackId: pack._id }).lean();
      const format = (req.query.format as string) || 'json';

      if (format.toLowerCase() === 'csv') {
        const rows = [
          'Party Name,Party Role,Matter Type,Conflict Status,Notes',
          ...pack.partiesAssessed.map(
            (p: IAssessedParty) =>
              `"${p.name.replace(/"/g, '""')}","${p.role.replace(/"/g, '""')}","${(p.matterType || '').replace(/"/g, '""')}","${p.status}","${(p.notes || '').replace(/"/g, '""')}"`
          ),
        ];
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="clearance-pack-${pack._id}.csv"`);
        return res.status(200).send(rows.join('\n'));
      }

      res.status(200).json({
        success: true,
        data: {
          clearancePack: pack,
          timeline,
          legalNotice: pack.disclaimer,
          exportedAt: new Date().toISOString(),
          exportedBy: req.user!.email,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export const clearanceTimingRouter = Router();
clearanceTimingRouter.use(requireFeature('CLEARANCE_PACK'));
clearanceTimingRouter.use(requireDatabase);
clearanceTimingRouter.use(authenticate);

clearanceTimingRouter.get(
  '/',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const timelines = await ClearanceTimelineModel.find({ timeToClearDays: { $exists: true } }).lean();
      const count = timelines.length;
      const avgDays =
        count > 0
          ? Math.round((timelines.reduce((acc, t) => acc + (t.timeToClearDays || 0), 0) / count) * 10) / 10
          : 0;

      res.status(200).json({
        success: true,
        data: {
          totalClearedPacks: count,
          averageDaysToClear: avgDays,
          benchmarkTargetDays: 14,
          legalNotice:
            "Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team.",
        },
      });
    } catch (err) {
      next(err);
    }
  }
);
