import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { BenchMapModel } from '../models/benchMap.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const benchMapRouter = Router();

benchMapRouter.use(requireFeature('BENCH_MAP'));
benchMapRouter.use(requireDatabase);
benchMapRouter.use(authenticate);

const benchMapSchema = z.object({
  firmId: z.string().min(1),
  practiceArea: z.string().min(1),
  seniorPartnersCount: z.number().int().nonnegative(),
  counselAssociatesCount: z.number().int().nonnegative(),
  partnerRetirementHorizonYears: z.number().nonnegative().default(5),
  notes: z.string().optional(),
});

// POST /api/v1/bench-maps
benchMapRouter.post(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'ACCOUNT_MANAGER', 'RECRUITER', 'SENIOR_CONSULTANT', 'FIRM_USER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = benchMapSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid bench map payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const {
        firmId,
        practiceArea,
        seniorPartnersCount,
        counselAssociatesCount,
        partnerRetirementHorizonYears,
        notes,
      } = parsed.data;

      // Deterministic rule evaluation
      const singlePartnerRisk = seniorPartnersCount <= 1 || partnerRetirementHorizonYears <= 2;
      let successionUrgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';

      if (seniorPartnersCount === 0) {
        successionUrgency = 'CRITICAL';
      } else if (singlePartnerRisk && counselAssociatesCount < 2) {
        successionUrgency = 'HIGH';
      } else if (singlePartnerRisk || partnerRetirementHorizonYears <= 3) {
        successionUrgency = 'MEDIUM';
      }

      const benchDepthRatio =
        seniorPartnersCount > 0
          ? Math.round((counselAssociatesCount / seniorPartnersCount) * 10) / 10
          : 0;

      const benchMap = await BenchMapModel.findOneAndUpdate(
        { firmId, practiceArea },
        {
          firmId,
          practiceArea,
          seniorPartnersCount,
          counselAssociatesCount,
          partnerRetirementHorizonYears,
          singlePartnerRisk,
          successionUrgency,
          benchDepthRatio,
          successionRuleText:
            'Rule: Single-partner risk flagged when senior partner count <= 1 or retirement horizon <= 2 years without dedicated successor in place.',
          notes,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'BENCH_MAP_ASSESSED',
          resource: 'BENCH_MAP',
          resourceId: benchMap._id.toString(),
          details: {
            firmId,
            practiceArea,
            singlePartnerRisk,
            successionUrgency,
          },
          status: 'SUCCESS',
        });
      } catch {
        // Continue
      }

      res.status(201).json({
        success: true,
        data: {
          ...benchMap.toObject(),
          ruleText: benchMap.successionRuleText,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/bench-maps
benchMapRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.firmId) filter.firmId = req.query.firmId;
    if (req.query.practiceArea) filter.practiceArea = req.query.practiceArea;
    if (req.query.singlePartnerRisk !== undefined) {
      filter.singlePartnerRisk = req.query.singlePartnerRisk === 'true';
    }

    if (req.user?.role === 'FIRM_USER' && req.user.firmId) {
      filter.firmId = req.user.firmId;
    }

    const maps = await BenchMapModel.find(filter).sort({ successionUrgency: -1 }).lean();
    res.status(200).json({ success: true, data: maps });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/bench-maps/firm/:firmId
benchMapRouter.get('/firm/:firmId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firmId } = req.params;
    if (req.user?.role === 'FIRM_USER' && req.user.firmId && String(req.user.firmId) !== firmId) {
      return next(new AppError('Forbidden: Firm restricted', 403, 'FORBIDDEN'));
    }

    const maps = await BenchMapModel.find({ firmId }).sort({ practiceArea: 1 }).lean();
    res.status(200).json({ success: true, data: maps });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/bench-maps/:id
benchMapRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const map = await BenchMapModel.findById(req.params.id);
    if (!map) {
      return next(new AppError('Bench map not found', 404, 'NOT_FOUND'));
    }
    res.status(200).json({ success: true, data: map });
  } catch (err) {
    next(err);
  }
});
