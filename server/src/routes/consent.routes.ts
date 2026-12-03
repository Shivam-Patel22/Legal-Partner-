import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ConsentRecordModel,
  NdaRecordModel,
  IConsentRecord,
  INdaRecord,
  computeConsentHash,
  computeNdaHash,
  ConsentStatus,
  NdaStatus,
} from '../models/consent.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const consentRouter = Router();
export const ndaRouter = Router();

// Fallback in-memory initial records for offline/test environments
export const INITIAL_CONSENT_RECORDS: Array<Partial<IConsentRecord> & { id: string }> = [
  {
    id: 'cst-001',
    referenceCode: 'AUTH-2026-091',
    candidateRef: 'REF-7718',
    targetFirm: 'Clifford Chance LLP',
    targetFirmTier: 'Magic Circle (City)',
    stage: 'Staged Anonymized Disclosure',
    purpose: 'DPDP 2023 Explicit Candidate Consent for Partner Evaluation',
    status: 'EXECUTED_SEALED',
    signatureMethod: 'DocuSign Qualified Electronic Signature (QES)',
    signedAt: new Date('2026-02-10T14:30:00Z'),
    expiresAt: new Date(Date.now() + 150 * 86400000),
    retentionExpiryDate: new Date(Date.now() + 180 * 86400000),
    recordHash: 'a7f93b82c1e4d82098471abc234901fef834710293847aef93841029384bcdae',
    previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
    auditEntries: [
      {
        action: 'CONSENT_GRANTED',
        performedBy: 'Candidate Self-Service',
        performedByRole: 'CANDIDATE',
        timestamp: new Date('2026-02-10T14:30:00Z'),
        notes: 'Unbundled consent granted for Tier 1 evaluation',
        hash: 'a7f93b82c1e4d82098471abc234901fef834710293847aef93841029384bcdae',
      },
    ],
    createdAt: new Date('2026-02-10T14:30:00Z'),
    updatedAt: new Date('2026-02-10T14:30:00Z'),
  },
  {
    id: 'cst-002',
    referenceCode: 'AUTH-2026-092',
    candidateRef: 'REF-9021',
    targetFirm: 'Kirkland & Ellis LLP',
    targetFirmTier: 'AmLaw 25 UK/US',
    stage: 'Full Identity & Client Book Disclosure',
    purpose: 'Stage 2 Commercial Portability Audit and Partner Presentation',
    status: 'APPROVED',
    signatureMethod: 'Adobe Sign Electronic Seal',
    signedAt: new Date('2026-02-14T09:15:00Z'),
    expiresAt: new Date(Date.now() + 90 * 86400000),
    retentionExpiryDate: new Date(Date.now() + 180 * 86400000),
    recordHash: 'c98471ef938472938401928374aefb10293847120938471abc92837461524312',
    previousHash: 'a7f93b82c1e4d82098471abc234901fef834710293847aef93841029384bcdae',
    auditEntries: [
      {
        action: 'CONSENT_APPROVED',
        performedBy: 'Eleanor Vance',
        performedByRole: 'COMPLIANCE_OFFICER',
        timestamp: new Date('2026-02-14T09:15:00Z'),
        notes: 'SRA Chapter 3 conflict and DPDP compliance clearance granted',
        hash: 'c98471ef938472938401928374aefb10293847120938471abc92837461524312',
      },
    ],
    createdAt: new Date('2026-02-14T09:15:00Z'),
    updatedAt: new Date('2026-02-14T09:15:00Z'),
  },
  {
    id: 'cst-003',
    referenceCode: 'AUTH-2026-093',
    candidateRef: 'REF-8492',
    targetFirm: 'Freshfields Bruckhaus Deringer',
    targetFirmTier: 'Magic Circle (City)',
    stage: 'Preliminary Redacted Screening',
    purpose: 'Pre-interview confidential candidate summary review',
    status: 'PENDING_REVIEW',
    signatureMethod: 'Cryptographic HSM Signature',
    expiresAt: new Date(Date.now() + 180 * 86400000),
    retentionExpiryDate: new Date(Date.now() + 180 * 86400000),
    recordHash: 'f4820938471928374615243123456789abcdef0123456789abcdef0123456789',
    previousHash: 'c98471ef938472938401928374aefb10293847120938471abc92837461524312',
    auditEntries: [
      {
        action: 'CONSENT_SUBMITTED',
        performedBy: 'Marcus Sterling',
        performedByRole: 'RECRUITER',
        timestamp: new Date('2026-02-16T11:00:00Z'),
        notes: 'Submitted for ethics officer review',
        hash: 'f4820938471928374615243123456789abcdef0123456789abcdef0123456789',
      },
    ],
    createdAt: new Date('2026-02-16T11:00:00Z'),
    updatedAt: new Date('2026-02-16T11:00:00Z'),
  },
];

export const INITIAL_NDA_RECORDS: Array<Partial<INdaRecord> & { id: string }> = [
  {
    id: 'nda-001',
    referenceCode: 'NDA-2026-041',
    candidateRef: 'REF-7718',
    firmName: 'Clifford Chance LLP',
    firmTier: 'Magic Circle (City)',
    type: 'Bilateral Institutional Lateral NDA',
    status: 'EXECUTED',
    signedAt: new Date('2026-02-10T14:20:00Z'),
    executedAt: new Date('2026-02-10T14:25:00Z'),
    expiresAt: new Date(Date.now() + 330 * 86400000),
    documentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
    governingLaw: 'England and Wales (SRA Compliant)',
    auditEntries: [
      {
        action: 'NDA_EXECUTED',
        performedBy: 'Managing Partner Office',
        performedByRole: 'FIRM_USER',
        timestamp: new Date('2026-02-10T14:25:00Z'),
        notes: 'Mutual institutional confidentiality covenant sealed',
        hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      },
    ],
    createdAt: new Date('2026-02-10T14:20:00Z'),
    updatedAt: new Date('2026-02-10T14:25:00Z'),
  },
  {
    id: 'nda-002',
    referenceCode: 'NDA-2026-042',
    candidateRef: 'REF-9021',
    firmName: 'Kirkland & Ellis LLP',
    firmTier: 'AmLaw 25 UK/US',
    type: 'Clean Team Confidentiality Agreement',
    status: 'SIGNED',
    signedAt: new Date('2026-02-14T09:00:00Z'),
    expiresAt: new Date(Date.now() + 270 * 86400000),
    documentHash: '384918237461928374aefb10293847120938471abc92837461524312e3b0c442',
    previousHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    governingLaw: 'England and Wales (SRA Compliant)',
    auditEntries: [
      {
        action: 'NDA_SIGNED',
        performedBy: 'Julian Sterling',
        performedByRole: 'RECRUITER',
        timestamp: new Date('2026-02-14T09:00:00Z'),
        notes: 'Bilateral signature received from lateral candidate',
        hash: '384918237461928374aefb10293847120938471abc92837461524312e3b0c442',
      },
    ],
    createdAt: new Date('2026-02-14T09:00:00Z'),
    updatedAt: new Date('2026-02-14T09:00:00Z'),
  },
];

async function ensureSeedConsentData() {
  if (mongoose.connection.readyState !== 1) return;
  const count = await ConsentRecordModel.countDocuments();
  if (count === 0) {
    for (const c of INITIAL_CONSENT_RECORDS) {
      await ConsentRecordModel.create({
        referenceCode: c.referenceCode,
        candidateRef: c.candidateRef,
        targetFirm: c.targetFirm,
        targetFirmTier: c.targetFirmTier,
        stage: c.stage,
        purpose: c.purpose,
        status: c.status,
        signatureMethod: c.signatureMethod,
        signedAt: c.signedAt,
        expiresAt: c.expiresAt,
        retentionExpiryDate: c.retentionExpiryDate,
        recordHash: c.recordHash,
        previousHash: c.previousHash,
        auditEntries: c.auditEntries,
      });
    }
  }

  const ndaCount = await NdaRecordModel.countDocuments();
  if (ndaCount === 0) {
    for (const n of INITIAL_NDA_RECORDS) {
      await NdaRecordModel.create({
        referenceCode: n.referenceCode,
        candidateRef: n.candidateRef,
        firmName: n.firmName,
        firmTier: n.firmTier,
        type: n.type,
        status: n.status,
        signedAt: n.signedAt,
        executedAt: n.executedAt,
        expiresAt: n.expiresAt,
        documentHash: n.documentHash,
        previousHash: n.previousHash,
        governingLaw: n.governingLaw,
        auditEntries: n.auditEntries,
      });
    }
  }
}

/* -------------------------------------------------------------------------- */
/*                               CONSENT ROUTES                               */
/* -------------------------------------------------------------------------- */

// GET /api/v1/consents/summary
consentRouter.get('/summary', authenticate, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureSeedConsentData();
    if (mongoose.connection.readyState === 1) {
      const all = await ConsentRecordModel.find().lean();
      const total = all.length;
      const pending = all.filter((c) => c.status === 'PENDING_REVIEW' || c.status === 'REQUESTED').length;
      const executed = all.filter((c) => c.status === 'EXECUTED_SEALED' || c.status === 'APPROVED').length;
      const withdrawn = all.filter((c) => c.status === 'WITHDRAWN').length;
      const now = Date.now();
      const in30Days = now + 30 * 86400000;
      const expiringSoon = all.filter(
        (c) => c.expiresAt && new Date(c.expiresAt).getTime() > now && new Date(c.expiresAt).getTime() <= in30Days
      ).length;

      return res.status(200).json({
        success: true,
        data: {
          total,
          pending,
          executed,
          withdrawn,
          expiringSoon,
        },
      });
    }

    // Offline fallback
    const total = INITIAL_CONSENT_RECORDS.length;
    const pending = INITIAL_CONSENT_RECORDS.filter((c) => c.status === 'PENDING_REVIEW').length;
    const executed = INITIAL_CONSENT_RECORDS.filter((c) => c.status === 'EXECUTED_SEALED' || c.status === 'APPROVED').length;

    res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        executed,
        withdrawn: 0,
        expiringSoon: 1,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/consents
consentRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureSeedConsentData();
    const { status, candidateRef, search, caseId, caseNumber, referenceCode } = req.query;
    const refFilter = typeof candidateRef === 'string' && candidateRef.trim() ? candidateRef.trim() : undefined;
    const codeFilter =
      typeof caseNumber === 'string' && caseNumber.trim()
        ? caseNumber.trim()
        : typeof referenceCode === 'string' && referenceCode.trim()
        ? referenceCode.trim()
        : undefined;
    const idFilter = typeof caseId === 'string' && caseId.trim() ? caseId.trim() : undefined;

    if (mongoose.connection.readyState === 1) {
      const filter: Record<string, unknown> = {};
      if (status && status !== 'ALL') {
        filter.status = status;
      }
      if (refFilter) {
        filter.$or = [
          { candidateRef: refFilter.toUpperCase() },
          { candidateId: refFilter },
        ];
      }
      if (codeFilter) {
        filter.referenceCode = codeFilter.toUpperCase();
      }
      if (idFilter && mongoose.Types.ObjectId.isValid(idFilter)) {
        filter._id = new mongoose.Types.ObjectId(idFilter);
      }
      if (search) {
        const searchOr = [
          { referenceCode: { $regex: search, $options: 'i' } },
          { candidateRef: { $regex: search, $options: 'i' } },
          { targetFirm: { $regex: search, $options: 'i' } },
        ];
        if (filter.$or) {
          filter.$and = [{ $or: filter.$or as unknown[] }, { $or: searchOr }];
          delete filter.$or;
        } else {
          filter.$or = searchOr;
        }
      }

      const records = await ConsentRecordModel.find(filter).sort({ createdAt: -1 }).lean();
      return res.status(200).json({
        success: true,
        data: records.map((r) => ({
          ...r,
          id: r._id.toString(),
        })),
        total: records.length,
      });
    }

    let results = [...INITIAL_CONSENT_RECORDS];
    if (status && status !== 'ALL') {
      results = results.filter((c) => c.status === status);
    }
    if (refFilter) {
      results = results.filter(
        (c) =>
          c.candidateRef?.toUpperCase() === refFilter.toUpperCase() ||
          c.candidateId === refFilter
      );
    }
    if (codeFilter) {
      results = results.filter((c) => c.referenceCode?.toUpperCase() === codeFilter.toUpperCase());
    }
    if (idFilter) {
      results = results.filter((c) => c.id === idFilter);
    }

    res.status(200).json({
      success: true,
      data: results,
      total: results.length,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/consents/:id
consentRouter.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const record = await ConsentRecordModel.findById(id).lean();
      if (record) {
        return res.status(200).json({
          success: true,
          data: { ...record, id: record._id.toString() },
        });
      }
    }

    const fallback = INITIAL_CONSENT_RECORDS.find((c) => c.id === id || c.referenceCode === id);
    if (!fallback) {
      return next(new AppError('Consent record not found', 404, 'NOT_FOUND'));
    }

    res.status(200).json({
      success: true,
      data: fallback,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/consents
const createConsentSchema = z.object({
  candidateRef: z.string().min(3),
  targetFirm: z.string().min(2),
  targetFirmTier: z.string().optional(),
  stage: z.string().optional(),
  purpose: z.string().optional(),
  signatureMethod: z.string().optional(),
  retentionDays: z.number().optional().default(180),
});

consentRouter.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createConsentSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid consent payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const { candidateRef, targetFirm, targetFirmTier, stage, purpose, signatureMethod, retentionDays } = parsed.data;

    const referenceCode = `AUTH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + retentionDays * 86400000);

    let previousHash = '0000000000000000000000000000000000000000000000000000000000000000';
    if (mongoose.connection.readyState === 1) {
      const last = await ConsentRecordModel.findOne().sort({ createdAt: -1 });
      if (last?.recordHash) previousHash = last.recordHash;
    }

    const recordHash = computeConsentHash({
      referenceCode,
      candidateRef,
      targetFirm,
      stage: stage || 'Staged Anonymized Disclosure',
      status: 'PENDING_REVIEW',
      previousHash,
      timestamp: now.toISOString(),
    });

    const auditEntry = {
      action: 'CONSENT_REQUESTED',
      performedBy: req.user?.fullName || req.user?.email || 'User',
      performedByRole: req.user?.role || 'RECRUITER',
      timestamp: now,
      notes: purpose || 'DPDP affirmative consent initiated',
      hash: recordHash,
    };

    if (mongoose.connection.readyState === 1) {
      const created = await ConsentRecordModel.create({
        referenceCode,
        candidateRef,
        targetFirm,
        targetFirmTier: targetFirmTier || 'AmLaw / Magic Circle',
        stage: stage || 'Staged Anonymized Disclosure',
        purpose: purpose || 'DPDP 2023 Explicit Candidate Consent for Partner Evaluation',
        status: 'PENDING_REVIEW',
        signatureMethod: signatureMethod || 'DocuSign Qualified Electronic Signature (QES)',
        signedAt: now,
        expiresAt,
        retentionExpiryDate: expiresAt,
        recordHash,
        previousHash,
        auditEntries: [auditEntry],
      });

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'CONSENT_REQUEST_INITIATED',
          resource: 'CONSENT',
          resourceId: created._id.toString(),
          details: { referenceCode, candidateRef, targetFirm },
          status: 'SUCCESS',
        });
      } catch {
        // continue
      }

      return res.status(201).json({
        success: true,
        data: { ...created.toObject(), id: created._id.toString() },
      });
    }

    const memCreated = {
      id: `cst-${Date.now()}`,
      referenceCode,
      candidateRef,
      targetFirm,
      targetFirmTier: targetFirmTier || 'AmLaw / Magic Circle',
      stage: stage || 'Staged Anonymized Disclosure',
      purpose: purpose || 'DPDP 2023 Explicit Candidate Consent for Partner Evaluation',
      status: 'PENDING_REVIEW' as ConsentStatus,
      signatureMethod: signatureMethod || 'DocuSign Qualified Electronic Signature (QES)',
      signedAt: now,
      expiresAt,
      retentionExpiryDate: expiresAt,
      recordHash,
      previousHash,
      auditEntries: [auditEntry],
      createdAt: now,
      updatedAt: now,
    };

    INITIAL_CONSENT_RECORDS.unshift(memCreated);

    res.status(201).json({
      success: true,
      data: memCreated,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/consents/:id/review
const reviewSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'ESCALATE', 'SEAL']),
  notes: z.string().optional(),
});

consentRouter.patch(
  '/:id/review',
  authenticate,
  requireRole('COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const parsed = reviewSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid review action', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { action, notes } = parsed.data;
      const now = new Date();

      let targetStatus: ConsentStatus;
      switch (action) {
        case 'APPROVE':
          targetStatus = 'APPROVED';
          break;
        case 'REJECT':
          targetStatus = 'REJECTED';
          break;
        case 'ESCALATE':
          targetStatus = 'ESCALATED';
          break;
        case 'SEAL':
          targetStatus = 'EXECUTED_SEALED';
          break;
      }

      if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
        const record = await ConsentRecordModel.findById(id);
        if (!record) {
          return next(new AppError('Consent record not found', 404, 'NOT_FOUND'));
        }

        if (record.status === 'EXECUTED_SEALED' && action !== 'SEAL') {
          return next(
            new AppError('Cannot modify an EXECUTED & SEALED consent record except via statutory withdrawal.', 400, 'STATE_IMMUTABLE')
          );
        }

        const newHash = computeConsentHash({
          referenceCode: record.referenceCode,
          candidateRef: record.candidateRef,
          targetFirm: record.targetFirm,
          stage: record.stage,
          status: targetStatus,
          previousHash: record.recordHash,
          timestamp: now.toISOString(),
        });

        record.previousHash = record.recordHash;
        record.recordHash = newHash;
        record.status = targetStatus;
        record.auditEntries.push({
          action: `CONSENT_${action}D`,
          performedBy: req.user?.fullName || req.user?.email || 'Compliance Officer',
          performedByRole: req.user?.role || 'COMPLIANCE_OFFICER',
          timestamp: now,
          notes: notes || `Compliance review action: ${action}`,
          hash: newHash,
        });

        await record.save();

        try {
          await AuditLogModel.createAuditEntry({
            userId: req.user!.id,
            userEmail: req.user!.email,
            userRole: req.user!.role,
            action: `CONSENT_${action}D`,
            resource: 'CONSENT',
            resourceId: record._id.toString(),
            details: { action, notes, referenceCode: record.referenceCode },
            status: 'SUCCESS',
          });
        } catch {
          // continue
        }

        return res.status(200).json({
          success: true,
          data: { ...record.toObject(), id: record._id.toString() },
        });
      }

      // Offline fallback
      const record = INITIAL_CONSENT_RECORDS.find((c) => c.id === id || c.referenceCode === id);
      if (!record) {
        return next(new AppError('Consent record not found', 404, 'NOT_FOUND'));
      }

      record.status = targetStatus;
      record.auditEntries = record.auditEntries || [];
      record.auditEntries.push({
        action: `CONSENT_${action}D`,
        performedBy: req.user?.fullName || req.user?.email || 'Compliance Officer',
        performedByRole: req.user?.role || 'COMPLIANCE_OFFICER',
        timestamp: now,
        notes: notes || `Compliance review action: ${action}`,
        hash: 'audit_' + Date.now(),
      });

      res.status(200).json({
        success: true,
        data: record,
      });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/v1/consents/:id/withdraw (DPDP statutory right of withdrawal)
consentRouter.patch('/:id/withdraw', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const now = new Date();

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const record = await ConsentRecordModel.findById(id);
      if (!record) {
        return next(new AppError('Consent record not found', 404, 'NOT_FOUND'));
      }

      const newHash = computeConsentHash({
        referenceCode: record.referenceCode,
        candidateRef: record.candidateRef,
        targetFirm: record.targetFirm,
        stage: record.stage,
        status: 'WITHDRAWN',
        previousHash: record.recordHash,
        timestamp: now.toISOString(),
      });

      record.previousHash = record.recordHash;
      record.recordHash = newHash;
      record.status = 'WITHDRAWN';
      record.auditEntries.push({
        action: 'CONSENT_WITHDRAWN',
        performedBy: req.user?.fullName || req.user?.email || 'User',
        performedByRole: req.user?.role || 'CANDIDATE',
        timestamp: now,
        notes: notes || 'Statutory DPDP consent withdrawal exercised by candidate or compliance officer',
        hash: newHash,
      });

      await record.save();
      return res.status(200).json({
        success: true,
        data: { ...record.toObject(), id: record._id.toString() },
      });
    }

    const record = INITIAL_CONSENT_RECORDS.find((c) => c.id === id || c.referenceCode === id);
    if (!record) {
      return next(new AppError('Consent record not found', 404, 'NOT_FOUND'));
    }

    record.status = 'WITHDRAWN';
    res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                                 NDA ROUTES                                 */
/* -------------------------------------------------------------------------- */

// GET /api/v1/ndas/summary
ndaRouter.get('/summary', authenticate, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureSeedConsentData();
    if (mongoose.connection.readyState === 1) {
      const all = await NdaRecordModel.find().lean();
      return res.status(200).json({
        success: true,
        data: {
          total: all.length,
          executed: all.filter((n) => n.status === 'EXECUTED').length,
          signed: all.filter((n) => n.status === 'SIGNED').length,
          pending: all.filter((n) => n.status === 'PENDING').length,
          expired: all.filter((n) => n.status === 'EXPIRED').length,
        },
      });
    }

    res.status(200).json({
      success: true,
      data: {
        total: INITIAL_NDA_RECORDS.length,
        executed: 1,
        signed: 1,
        pending: 0,
        expired: 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/ndas
ndaRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureSeedConsentData();
    const { status, candidateRef } = req.query;

    if (mongoose.connection.readyState === 1) {
      const filter: Record<string, unknown> = {};
      if (status && status !== 'ALL') filter.status = status;
      if (candidateRef) filter.candidateRef = candidateRef;

      const records = await NdaRecordModel.find(filter).sort({ createdAt: -1 }).lean();
      return res.status(200).json({
        success: true,
        data: records.map((r) => ({ ...r, id: r._id.toString() })),
        total: records.length,
      });
    }

    let results = [...INITIAL_NDA_RECORDS];
    if (status && status !== 'ALL') results = results.filter((n) => n.status === status);
    if (candidateRef) results = results.filter((n) => n.candidateRef === candidateRef);

    res.status(200).json({
      success: true,
      data: results,
      total: results.length,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/ndas/:id/status
ndaRouter.patch('/:id/status', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const now = new Date();

    if (!['PENDING', 'SIGNED', 'EXECUTED', 'EXPIRED', 'TERMINATED'].includes(status)) {
      return next(new AppError('Invalid NDA status', 400, 'VALIDATION_ERROR'));
    }

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const record = await NdaRecordModel.findById(id);
      if (!record) return next(new AppError('NDA record not found', 404, 'NOT_FOUND'));

      const newHash = computeNdaHash({
        referenceCode: record.referenceCode,
        candidateRef: record.candidateRef,
        firmName: record.firmName,
        type: record.type,
        status,
        previousHash: record.documentHash,
        timestamp: now.toISOString(),
      });

      record.previousHash = record.documentHash;
      record.documentHash = newHash;
      record.status = status as NdaStatus;
      if (status === 'SIGNED' && !record.signedAt) record.signedAt = now;
      if (status === 'EXECUTED' && !record.executedAt) record.executedAt = now;

      record.auditEntries.push({
        action: `NDA_STATUS_${status}`,
        performedBy: req.user?.fullName || req.user?.email || 'User',
        performedByRole: req.user?.role || 'COMPLIANCE_OFFICER',
        timestamp: now,
        notes: notes || `NDA transition to ${status}`,
        hash: newHash,
      });

      await record.save();
      return res.status(200).json({
        success: true,
        data: { ...record.toObject(), id: record._id.toString() },
      });
    }

    const memNda = INITIAL_NDA_RECORDS.find((n) => n.id === id || n.referenceCode === id);
    if (!memNda) return next(new AppError('NDA record not found', 404, 'NOT_FOUND'));

    memNda.status = status as NdaStatus;
    res.status(200).json({
      success: true,
      data: memNda,
    });
  } catch (error) {
    next(error);
  }
});
