import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { LiftOutGroupModel } from '../models/liftOutGroup.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const liftOutRouter = Router();

liftOutRouter.use(requireFeature('TEAM_LIFT_OUT'));
liftOutRouter.use(requireDatabase);
liftOutRouter.use(authenticate);

const createLiftOutSchema = z.object({
  name: z.string().min(1),
  leadCandidateId: z.string().min(1),
  originatingFirmId: z.string().optional(),
  targetFirmId: z.string().optional(),
  practiceArea: z.string().min(1),
  members: z
    .array(
      z.object({
        candidateId: z.string().min(1),
        candidateName: z.string().optional(),
        roleInGroup: z.enum([
          'LEAD_PARTNER',
          'PARTNER',
          'OF_COUNSEL',
          'SENIOR_ASSOCIATE',
          'ASSOCIATE',
        ]),
        portableBookEst: z.string().optional(),
        noticePeriodMonths: z.number().default(6),
        criticality: z.enum(['KEY_PERSON', 'ESSENTIAL', 'COMPLEMENTARY']).default('ESSENTIAL'),
      })
    )
    .default([]),
  aggregatedPortability: z
    .object({
      totalEstimatedBook: z.string().default('£0M'),
      combinedPortablePct: z.number().default(70),
      verifiedEvidenceMix: z.record(z.number()).default({}),
    })
    .default({
      totalEstimatedBook: '£0M',
      combinedPortablePct: 70,
      verifiedEvidenceMix: {},
    }),
  keyPersonDependencies: z.array(z.string()).default([]),
});

// POST /api/v1/lift-outs
liftOutRouter.post(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createLiftOutSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError('Invalid team lift-out payload', 400, 'VALIDATION_ERROR', parsed.error.flatten())
        );
      }

      const group = await LiftOutGroupModel.create({
        ...parsed.data,
        status: 'FORMING',
      });

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'TEAM_LIFT_OUT_GROUP_CREATED',
          resource: 'LIFT_OUT_GROUP',
          resourceId: group._id.toString(),
          status: 'SUCCESS',
        });
      } catch {
        // Continue
      }

      res.status(201).json({ success: true, data: group });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/lift-outs
liftOutRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.practiceArea) filter.practiceArea = req.query.practiceArea;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.leadCandidateId) filter.leadCandidateId = req.query.leadCandidateId;

    const groups = await LiftOutGroupModel.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: groups });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/lift-outs/:id
liftOutRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const group = await LiftOutGroupModel.findById(req.params.id);
    if (!group) {
      return next(new AppError('Team lift-out group not found', 404, 'NOT_FOUND'));
    }
    res.status(200).json({ success: true, data: group });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/lift-outs/:id/members
liftOutRouter.post('/:id/members', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const memberSchema = z.object({
      candidateId: z.string().min(1),
      candidateName: z.string().optional(),
      roleInGroup: z.enum(['LEAD_PARTNER', 'PARTNER', 'OF_COUNSEL', 'SENIOR_ASSOCIATE', 'ASSOCIATE']),
      portableBookEst: z.string().optional(),
      noticePeriodMonths: z.number().default(6),
      criticality: z.enum(['KEY_PERSON', 'ESSENTIAL', 'COMPLEMENTARY']).default('ESSENTIAL'),
    });

    const parsed = memberSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError('Invalid lift-out member payload', 400, 'VALIDATION_ERROR', parsed.error.flatten())
      );
    }

    const group = await LiftOutGroupModel.findById(req.params.id);
    if (!group) {
      return next(new AppError('Team lift-out group not found', 404, 'NOT_FOUND'));
    }

    group.members.push(parsed.data);
    await group.save();

    res.status(200).json({ success: true, data: group });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/lift-outs/:id/clearance-pack-matrix
liftOutRouter.get('/:id/clearance-pack-matrix', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const group = await LiftOutGroupModel.findById(req.params.id);
    if (!group) {
      return next(new AppError('Team lift-out group not found', 404, 'NOT_FOUND'));
    }

    // Build clearance checklist per member
    const matrix = group.members.map((m) => ({
      candidateId: m.candidateId,
      candidateName: m.candidateName || `Member (${m.roleInGroup})`,
      roleInGroup: m.roleInGroup,
      criticality: m.criticality,
      noticePeriodMonths: m.noticePeriodMonths,
      clearanceChecklist: [
        'Client conflict screening',
        'Direct adverse party check',
        'Ethical wall suitability',
        'Non-solicitation restrictive covenant assessment',
      ],
      clearanceStatus: 'PENDING_SUBMISSION',
    }));

    res.status(200).json({
      success: true,
      data: {
        liftOutId: group._id,
        groupName: group.name,
        practiceArea: group.practiceArea,
        totalMembers: group.members.length,
        membersClearanceMatrix: matrix,
        disclaimer: group.disclaimer,
      },
    });
  } catch (err) {
    next(err);
  }
});
