import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ConsentRecordModel,
  DataRequestModel,
  BreachIncidentModel,
  ErasureReceiptModel,
} from '../models/dpdp.model.js';
import { processCandidateErasure } from '../services/dpdpErasure.service.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const dpdpRouter = Router();

dpdpRouter.use(requireFeature('DPDP_CONSENT_LEDGER'));
dpdpRouter.use(requireDatabase);
dpdpRouter.use(authenticate);

// 1. Consent Records
dpdpRouter.get('/consents', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.candidateId) filter.candidateId = req.query.candidateId;
    if (req.query.status) filter.status = req.query.status;

    const consents = await ConsentRecordModel.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: consents });
  } catch (err) {
    next(err);
  }
});

const consentCreateSchema = z.object({
  candidateId: z.string().min(1),
  firmId: z.string().optional(),
  purpose: z.string().min(1),
  unbundledConsentFlags: z
    .object({
      lateralRepresentation: z.boolean().default(true),
      conflictReview: z.boolean().default(true),
      portabilityVerification: z.boolean().default(true),
    })
    .default({
      lateralRepresentation: true,
      conflictReview: true,
      portabilityVerification: true,
    }),
  retentionMonths: z.number().int().positive().default(24),
});

dpdpRouter.post('/consents', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = consentCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid consent registration payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + parsed.data.retentionMonths);

    const consent = await ConsentRecordModel.create({
      candidateId: parsed.data.candidateId,
      firmId: parsed.data.firmId,
      purpose: parsed.data.purpose,
      unbundledConsentFlags: parsed.data.unbundledConsentFlags,
      status: 'ACTIVE',
      grantedAt: new Date(),
      retentionExpiryDate: expiry,
    });

    res.status(201).json({ success: true, data: consent });
  } catch (err) {
    next(err);
  }
});

dpdpRouter.post('/consents/:id/withdraw', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const consent = await ConsentRecordModel.findById(req.params.id);
    if (!consent) {
      return next(new AppError('Consent record not found', 404, 'NOT_FOUND'));
    }

    consent.status = 'WITHDRAWN';
    consent.withdrawnAt = new Date();
    await consent.save();

    try {
      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'DPDP_CONSENT_WITHDRAWN',
        resource: 'CONSENT_RECORD',
        resourceId: consent._id.toString(),
        status: 'SUCCESS',
      });
    } catch {
      // Continue
    }

    res.status(200).json({ success: true, data: consent });
  } catch (err) {
    next(err);
  }
});

// 2. Data Principal Rights Requests
dpdpRouter.get('/requests', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.candidateId) filter.candidateId = req.query.candidateId;
    if (req.query.status) filter.status = req.query.status;

    const requests = await DataRequestModel.find(filter).sort({ requestedAt: -1 }).lean();
    res.status(200).json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
});

const dataRequestCreateSchema = z.object({
  candidateId: z.string().min(1),
  requestType: z.enum(['ACCESS', 'CORRECTION', 'ERASURE', 'WITHDRAW_CONSENT']),
  notes: z.string().optional(),
});

dpdpRouter.post('/requests', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = dataRequestCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid data request payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const requestedAt = new Date();
    const deadlineAt = new Date(requestedAt.getTime() + 30 * 24 * 60 * 60 * 1000); // 30-day statutory response limit

    const request = await DataRequestModel.create({
      candidateId: parsed.data.candidateId,
      requestType: parsed.data.requestType,
      status: 'PENDING',
      requestedAt,
      deadlineAt,
      notes: parsed.data.notes,
    });

    res.status(201).json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
});

dpdpRouter.patch('/requests/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updateSchema = z.object({
      status: z.enum(['PENDING', 'FULFILLED', 'REJECTED']),
      notes: z.string().optional(),
    });

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid request update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const dataReq = await DataRequestModel.findById(req.params.id);
    if (!dataReq) {
      return next(new AppError('Data request not found', 404, 'NOT_FOUND'));
    }

    dataReq.status = parsed.data.status;
    if (parsed.data.notes) dataReq.notes = parsed.data.notes;
    if (parsed.data.status !== 'PENDING') {
      dataReq.resolvedAt = new Date();
    }
    await dataReq.save();

    res.status(200).json({ success: true, data: dataReq });
  } catch (err) {
    next(err);
  }
});

// 3. Breach Register & 72-hour Notification Countdown
dpdpRouter.get(
  '/breaches',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'COMPLIANCE_OFFICER', 'RECRUITER']),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const breaches = await BreachIncidentModel.find().sort({ detectedAt: -1 }).lean();
      const now = new Date();

      const enriched = breaches.map((b) => {
        const remainingMs = new Date(b.deadline72h).getTime() - now.getTime();
        const hoursRemaining = Math.max(0, Math.round((remainingMs / (1000 * 60 * 60)) * 10) / 10);
        const isPastDeadline = remainingMs <= 0 && b.status === 'RECORDED';

        return {
          ...b,
          hoursRemaining,
          isPastDeadline,
        };
      });

      res.status(200).json({ success: true, data: enriched });
    } catch (err) {
      next(err);
    }
  }
);

const breachCreateSchema = z.object({
  title: z.string().min(1),
  affectedPrincipalsCount: z.number().int().nonnegative().default(0),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  description: z.string().min(1),
});

dpdpRouter.post(
  '/breaches',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'COMPLIANCE_OFFICER', 'RECRUITER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = breachCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid breach incident payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const detectedAt = new Date();
      const deadline72h = new Date(detectedAt.getTime() + 72 * 60 * 60 * 1000); // 72-hour statutory DPB notice rule
      const incidentRef = `BR-${Date.now().toString(36).toUpperCase()}`;

      const breach = await BreachIncidentModel.create({
        incidentRef,
        title: parsed.data.title,
        detectedAt,
        deadline72h,
        affectedPrincipalsCount: parsed.data.affectedPrincipalsCount,
        severity: parsed.data.severity,
        description: parsed.data.description,
        status: 'RECORDED',
      });

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'DPDP_BREACH_INCIDENT_RECORDED',
          resource: 'BREACH_REGISTER',
          resourceId: incidentRef,
          details: {
            severity: parsed.data.severity,
            affectedCount: parsed.data.affectedPrincipalsCount,
            deadline72h: deadline72h.toISOString(),
          },
          status: 'WARNING',
        });
      } catch {
        // Continue
      }

      res.status(201).json({ success: true, data: breach });
    } catch (err) {
      next(err);
    }
  }
);

// 4. Right to Erasure Execution & Immutable Receipts
dpdpRouter.post(
  '/execute-erasure',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'COMPLIANCE_OFFICER', 'RECRUITER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { candidateRef } = req.body;
      if (!candidateRef) {
        return next(new AppError('Candidate reference required for erasure', 400, 'VALIDATION_ERROR'));
      }

      const receipt = await processCandidateErasure(candidateRef, req.user!.email);

      res.status(200).json({
        success: true,
        data: receipt,
      });
    } catch (err) {
      next(err);
    }
  }
);

dpdpRouter.get(
  '/erasure-receipts/:candidateRef',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const receipt = await ErasureReceiptModel.findOne({ candidateRef: req.params.candidateRef })
        .sort({ createdAt: -1 })
        .lean();
      if (!receipt) {
        return next(new AppError('Erasure receipt not found', 404, 'NOT_FOUND'));
      }
      res.status(200).json({ success: true, data: receipt });
    } catch (err) {
      next(err);
    }
  }
);
