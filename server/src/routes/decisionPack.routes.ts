import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { CandidateBriefModel } from '../models/candidateBrief.model.js';
import { DecisionPackModel } from '../models/decisionPack.model.js';
import {
  compareCandidatesForMandate,
  createDecisionPack,
  redactDecisionPackForRole,
} from '../services/decisionPack.service.js';
import { AppError } from '../middleware/errorHandler.js';

export const decisionPackRouter = Router();

// Validation schemas
const createBriefSchema = z.object({
  professionalOverview: z.string().min(10),
  experienceTimeline: z.array(
    z.object({
      title: z.string(),
      firmTier: z.string(),
      startYear: z.number(),
      endYear: z.number().optional(),
      isCurrent: z.boolean().default(false),
    })
  ),
  representativeMatters: z.array(
    z.object({
      title: z.string(),
      practiceArea: z.string(),
      sector: z.string(),
      valueRange: z.string().optional(),
      roleDescription: z.string(),
      year: z.number(),
      isPublic: z.boolean().default(true),
    })
  ),
  leadershipExperience: z.array(z.string()).default([]),
  qualifications: z.array(
    z.object({
      degree: z.string(),
      institution: z.string(),
      year: z.number(),
      barAdmissions: z.array(z.string()).default([]),
    })
  ).default([]),
  commercialIndicators: z.array(
    z.object({
      metricName: z.string(),
      value: z.string(),
      currency: z.string().default('INR'),
      evidenceLabel: z.enum([
        'verified',
        'candidate-reported',
        'firm-reported',
        'estimated',
        'unverified',
      ]),
      source: z.string(),
      recordedDate: z.string(),
      notes: z.string().optional(),
    })
  ).default([]),
});

const createDecisionPackSchema = z.object({
  mandateId: z.string(),
  candidateIds: z.array(z.string()).min(1),
  title: z.string().optional(),
});

const addNoteSchema = z.object({
  note: z.string().min(1),
});

// GET /api/v1/decision-packs/comparison (FR-5.3, FR-5.4)
decisionPackRouter.get(
  '/comparison',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'RECRUITER', 'FIRM_USER', 'ACCOUNT_MANAGER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const mandateId = req.query.mandateId as string;
      const candidateIdsParam = req.query.candidateIds as string;

      if (!mandateId) {
        return next(new AppError('mandateId query parameter is required', 400, 'VALIDATION_ERROR'));
      }

      const candidateIds = candidateIdsParam
        ? candidateIdsParam.split(',').map((id) => id.trim())
        : [];

      if (candidateIds.length === 0) {
        return next(new AppError('At least one candidateId is required in candidateIds query parameter', 400, 'VALIDATION_ERROR'));
      }

      const result = await compareCandidatesForMandate(mandateId, candidateIds);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/decision-packs (FR-5.5)
decisionPackRouter.post(
  '/',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createDecisionPackSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid input payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { mandateId, candidateIds, title } = parsed.data;
      const pack = await createDecisionPack(mandateId, candidateIds, req.user!.id, title);

      res.status(201).json({
        success: true,
        data: pack,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/v1/decision-packs/:id (FR-5.5, FR-5.6)
decisionPackRouter.get(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pack = await DecisionPackModel.findById(req.params.id);
      if (!pack) {
        return next(new AppError('Decision Pack not found', 404, 'NOT_FOUND'));
      }

      const redacted = redactDecisionPackForRole(pack, req.user!.role);

      res.status(200).json({
        success: true,
        data: redacted,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/decision-packs/:id/notes (FR-5.5 Committee Notes)
decisionPackRouter.post(
  '/:id/notes',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'RECRUITER', 'FIRM_USER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = addNoteSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Note content is required', 400, 'VALIDATION_ERROR'));
      }

      const pack = await DecisionPackModel.findById(req.params.id);
      if (!pack) {
        return next(new AppError('Decision Pack not found', 404, 'NOT_FOUND'));
      }

      pack.committeeNotes.push({
        authorUserId: new mongoose.Types.ObjectId(req.user!.id),
        authorName: req.user!.fullName,
        authorRole: req.user!.role,
        note: parsed.data.note,
        timestamp: new Date(),
      });

      await pack.save();

      res.status(200).json({
        success: true,
        data: pack.committeeNotes,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/v1/decision-packs/briefs/:candidateId (FR-5.1, FR-5.2)
decisionPackRouter.get(
  '/briefs/:candidateId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const brief = await CandidateBriefModel.findOne({
        candidateId: req.params.candidateId,
      });

      if (!brief) {
        return next(new AppError('Candidate brief not found', 404, 'NOT_FOUND'));
      }

      res.status(200).json({
        success: true,
        data: brief,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/decision-packs/briefs/:candidateId (FR-5.1, FR-5.2)
decisionPackRouter.post(
  '/briefs/:candidateId',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'RECRUITER', 'RESEARCH_ANALYST'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createBriefSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid brief payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const candidateId = new mongoose.Types.ObjectId(req.params.candidateId);
      const brief = await CandidateBriefModel.findOneAndUpdate(
        { candidateId },
        { ...parsed.data, candidateId },
        { upsert: true, new: true, runValidators: true }
      );

      res.status(200).json({
        success: true,
        data: brief,
      });
    } catch (error) {
      next(error);
    }
  }
);
