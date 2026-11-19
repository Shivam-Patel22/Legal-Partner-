import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { CandidateModel } from '../models/candidate.model.js';
import { FirmModel } from '../models/firm.model.js';
import { MandateModel } from '../models/mandate.model.js';

export const aiReadinessRouter = Router();

aiReadinessRouter.use(requireFeature('AI_READINESS_TAGS'));
aiReadinessRouter.use(requireDatabase);
aiReadinessRouter.use(authenticate);

// 1. Candidate AI Readiness Tags
aiReadinessRouter.patch('/candidate/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      toolsUsed: z.array(z.string()).default([]),
      workflowIntegrationExperience: z.boolean().default(false),
      notes: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid candidate AI readiness payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const candidate = await CandidateModel.findById(req.params.id);
    if (!candidate) {
      return next(new AppError('Candidate not found', 404, 'NOT_FOUND'));
    }

    candidate.aiReadiness = parsed.data;
    await candidate.save();

    res.status(200).json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
});

// 2. Firm AI Readiness Tags
aiReadinessRouter.patch('/firm/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      legalTechStack: z.array(z.string()).default([]),
      workflowMaturity: z.enum(['EXPLORATORY', 'PILOT', 'SCALED', 'NATIVE']).default('PILOT'),
      genAIPoliciesInPlace: z.boolean().default(false),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid firm AI readiness payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const firm = await FirmModel.findById(req.params.id);
    if (!firm) {
      return next(new AppError('Firm not found', 404, 'NOT_FOUND'));
    }

    firm.aiReadiness = parsed.data;
    await firm.save();

    res.status(200).json({ success: true, data: firm });
  } catch (err) {
    next(err);
  }
});

// 3. Mandate AI Readiness Tags
aiReadinessRouter.patch('/mandate/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      requiresAIFamiliarity: z.boolean().default(false),
      expectedTools: z.array(z.string()).default([]),
      maturityRequirement: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid mandate AI readiness payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const mandate = await MandateModel.findById(req.params.id);
    if (!mandate) {
      return next(new AppError('Mandate not found', 404, 'NOT_FOUND'));
    }

    mandate.aiReadiness = parsed.data;
    await mandate.save();

    res.status(200).json({ success: true, data: mandate });
  } catch (err) {
    next(err);
  }
});

// 4. Query Candidates by AI Readiness Filter
aiReadinessRouter.get('/candidates', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.tool && typeof req.query.tool === 'string') {
      filter['aiReadiness.toolsUsed'] = req.query.tool;
    }
    if (req.query.workflowExperience === 'true') {
      filter['aiReadiness.workflowIntegrationExperience'] = true;
    }

    const candidates = await CandidateModel.find(filter).lean();
    res.status(200).json({ success: true, data: candidates });
  } catch (err) {
    next(err);
  }
});
