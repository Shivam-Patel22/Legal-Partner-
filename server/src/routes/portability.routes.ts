import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  PortabilityAssessmentModel,
  IPortabilityAssessment,
  IPortabilityDimension,
  AssessmentStatus,
  calculateEvidenceConfidence,
  computeAssessmentHash,
} from '../models/portabilityAssessment.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const portabilityRouter = Router();

const SRA_DPDP_DISCLAIMER =
  'Regulatory Notice: Lateral partner portability assessments are subject to Solicitors Regulation Authority (SRA) Standards & Regulations 2019 (Principles 2, 4, and 5) and the Digital Personal Data Protection Act 2023. Client instructions remain strictly confidential and client choice is unfettered.';

const BASE_REF_7718_DIMENSIONS = [
  {
    dimension: 'Institutional Client Portability',
    score: 95,
    evidence: 'VERIFIED',
    notes: '3 anchor private equity sponsors confirmed transferable with non-exclusive engagement provisions.',
  },
  {
    dimension: 'Practice Synergy',
    score: 90,
    evidence: 'VERIFIED',
    notes: 'Target firm London corporate bench has immediate capacity to absorb mid-market buyout volume.',
  },
  {
    dimension: 'Team Portability',
    score: 85,
    evidence: 'FIRM_REPORTED',
    notes: '1 Counsel and 2 Senior Associates identified in staged lift-out subject to notice period staggered rollout.',
  },
  {
    dimension: 'Realization Consistency',
    score: 92,
    evidence: 'VERIFIED',
    notes: 'Audited historical 3-year collection average of 94.2% across transactional matters.',
  },
  {
    dimension: 'Panel Retention',
    score: 88,
    evidence: 'VERIFIED',
    notes: 'Lead relationship partner on 2 top-tier European sponsor formal legal panels.',
  },
  {
    dimension: 'Regulatory Restrictive Covenants',
    score: 75,
    evidence: 'VERIFIED',
    notes: '6-month non-solicit expires Q3; garden leave enforceable but manageable under SRA guidance.',
  },
  {
    dimension: 'Cross-Selling Multiplier',
    score: 82,
    evidence: 'CANDIDATE_REPORTED',
    notes: 'Potential debt finance and tax structuring cross-sell estimated at £1.2M annually.',
  },
  {
    dimension: 'Client Concentration Risk',
    score: 78,
    evidence: 'VERIFIED',
    notes: 'Top client accounts for 34% of historical billings; diversified secondary institutional client base.',
  },
  {
    dimension: 'Matter Complexity Index',
    score: 94,
    evidence: 'VERIFIED',
    notes: 'Cross-border multi-jurisdictional buyout specialist across UK, EU, and US regulatory clearance.',
  },
  {
    dimension: 'Billing Rate Defensibility',
    score: 89,
    evidence: 'FIRM_REPORTED',
    notes: 'Standard £950/hr partner rate validated against target firm London City rate card.',
  },
] as IPortabilityDimension[];

function buildCandidateDimensions(scoreOffset: number, leadEvidence: IPortabilityDimension['evidence']): IPortabilityDimension[] {
  return BASE_REF_7718_DIMENSIONS.map((d, idx) => ({
    ...d,
    score: Math.max(55, Math.min(98, d.score + scoreOffset + (idx % 2 === 0 ? 1 : -2))),
    evidence: idx < 4 ? leadEvidence : d.evidence,
  }));
}

// Default initial assessments matching web & mobile candidate selectors
const SEED_ASSESSMENTS: Record<string, Partial<IPortabilityAssessment>> = {
  'REF-7718': {
    candidateRef: 'REF-7718',
    practiceArea: 'Private Equity / Cross-Border M&A',
    seniority: 'Equity Partner',
    baseBookLow: 4.5,
    baseBookHigh: 6.0,
    projectedBook: 5.2,
    status: 'AUDITED_AND_VERIFIED',
    auditedBy: 'Eleanor Vance (Compliance & Ethics Officer)',
    lastAuditedAt: new Date('2026-02-12T10:00:00Z'),
    reviewNotes: 'Certified against 3-year audited historical fee collections and independent panel retention records.',
    dimensions: BASE_REF_7718_DIMENSIONS,
  },
  'REF-9021': {
    candidateRef: 'REF-9021',
    practiceArea: 'International Arbitration & White Collar',
    seniority: 'Senior Partner',
    baseBookLow: 3.1,
    baseBookHigh: 4.4,
    projectedBook: 3.8,
    status: 'UNDER_VALIDATION',
    auditedBy: 'Pooja Iyer (Compliance Officer)',
    lastAuditedAt: new Date('2026-02-18T11:30:00Z'),
    reviewNotes: 'Awaiting independent panel confirmation for two sovereign energy disputes.',
    dimensions: buildCandidateDimensions(-6, 'FIRM_REPORTED'),
  },
  'REF-8492': {
    candidateRef: 'REF-8492',
    practiceArea: 'Restructuring & Special Situations',
    seniority: 'Equity Partner',
    baseBookLow: 3.8,
    baseBookHigh: 5.4,
    projectedBook: 4.6,
    status: 'AUDITED_AND_VERIFIED',
    auditedBy: 'Eleanor Vance (Compliance & Ethics Officer)',
    lastAuditedAt: new Date('2026-02-20T09:15:00Z'),
    reviewNotes: 'Syndicated lender panel mandates verified with low client concentration risk.',
    dimensions: buildCandidateDimensions(-3, 'VERIFIED'),
  },
  'LP-MUM-MA-001': {
    candidateRef: 'LP-MUM-MA-001',
    practiceArea: 'Corporate M&A / Private Equity',
    seniority: 'Equity Partner',
    baseBookLow: 3.2,
    baseBookHigh: 4.5,
    projectedBook: 3.9,
    status: 'AUDITED_AND_VERIFIED',
    auditedBy: 'Pooja Iyer (Compliance Officer)',
    lastAuditedAt: new Date('2026-02-15T14:00:00Z'),
    reviewNotes: 'Mumbai sponsor-backed buyout portfolio verified against 36-month realization ledger.',
    dimensions: buildCandidateDimensions(-2, 'VERIFIED'),
  },
  'LP-LON-PE-091': {
    candidateRef: 'LP-LON-PE-091',
    practiceArea: 'European Buyouts & Fund Formation',
    seniority: 'Senior Equity Partner',
    baseBookLow: 4.8,
    baseBookHigh: 6.4,
    projectedBook: 5.6,
    status: 'AUDITED_AND_VERIFIED',
    auditedBy: 'Eleanor Vance (Compliance & Ethics Officer)',
    lastAuditedAt: new Date('2026-02-21T16:45:00Z'),
    reviewNotes: 'Tier-1 sponsor relationships verified with minimal garden-leave exposure.',
    dimensions: buildCandidateDimensions(2, 'VERIFIED'),
  },
  'LP-DEL-DIS-002': {
    candidateRef: 'LP-DEL-DIS-002',
    practiceArea: 'Commercial Litigation & Arbitration',
    seniority: 'Partner',
    baseBookLow: 2.4,
    baseBookHigh: 3.6,
    projectedBook: 2.9,
    status: 'UNDER_VALIDATION',
    auditedBy: 'Compliance Governance Committee',
    lastAuditedAt: new Date('2026-02-19T12:10:00Z'),
    reviewNotes: 'Pending final conflict clearance on PSU infrastructure arbitration docket.',
    dimensions: buildCandidateDimensions(-9, 'CANDIDATE_REPORTED'),
  },
};

async function ensureSeedAssessment(candidateRef: string): Promise<mongoose.HydratedDocument<IPortabilityAssessment> | null> {
  if (mongoose.connection.readyState !== 1) return null;
  let record = await PortabilityAssessmentModel.findOne({ candidateRef });
  if (!record && SEED_ASSESSMENTS[candidateRef]) {
    const seed = SEED_ASSESSMENTS[candidateRef];
    const { index, verifiedCount, flags } = calculateEvidenceConfidence(seed.dimensions as IPortabilityDimension[]);
    const now = new Date();
    const hash = computeAssessmentHash({
      candidateRef,
      baseBookLow: seed.baseBookLow || 4.5,
      baseBookHigh: seed.baseBookHigh || 6.0,
      projectedBook: seed.projectedBook || 5.2,
      evidenceConfidenceIndex: index,
      status: seed.status || 'AUDITED_AND_VERIFIED',
      previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
      timestamp: now.toISOString(),
    });

    record = await PortabilityAssessmentModel.create({
      ...seed,
      evidenceConfidenceIndex: index,
      verifiedDimensionCount: verifiedCount,
      integrityFlags: flags,
      assessmentHash: hash,
      previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
    });
  }
  return record;
}

// GET /api/v1/portability
portabilityRouter.get('/', authenticate, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState === 1) {
      await ensureSeedAssessment('REF-7718');
      const all = await PortabilityAssessmentModel.find().lean();
      return res.status(200).json({
        success: true,
        data: all.map((a) => ({ ...a, id: a._id.toString() })),
        disclaimer: SRA_DPDP_DISCLAIMER,
      });
    }

    res.status(200).json({
      success: true,
      data: Object.values(SEED_ASSESSMENTS),
      disclaimer: SRA_DPDP_DISCLAIMER,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/portability/:candidateRef
portabilityRouter.get('/:candidateRef', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { candidateRef } = req.params;

    if (mongoose.connection.readyState === 1) {
      let record = await PortabilityAssessmentModel.findOne({ candidateRef });
      if (!record) {
        record = await ensureSeedAssessment(candidateRef);
      }

      if (record) {
        // Re-evaluate confidence and integrity flags dynamically
        const { index, verifiedCount, flags } = calculateEvidenceConfidence(record.dimensions);

        // Additional checks:
        if (record.baseBookHigh > 2 * record.baseBookLow) {
          flags.push('Excessive variance: high estimate exceeds 2x low base book');
        }
        if (record.lastAuditedAt && Date.now() - new Date(record.lastAuditedAt).getTime() > 180 * 86400000) {
          flags.push('Audit expired: assessment certification exceeds 180-day SRA threshold');
        }

        return res.status(200).json({
          success: true,
          data: {
            ...record.toObject(),
            id: record._id.toString(),
            evidenceConfidenceIndex: index,
            verifiedDimensionCount: verifiedCount,
            integrityFlags: flags,
          },
          disclaimer: SRA_DPDP_DISCLAIMER,
        });
      }
    }

    const fallback = SEED_ASSESSMENTS[candidateRef] || SEED_ASSESSMENTS['REF-7718'];
    const { index, verifiedCount, flags } = calculateEvidenceConfidence(fallback.dimensions as IPortabilityDimension[]);

    res.status(200).json({
      success: true,
      data: {
        ...fallback,
        candidateRef,
        evidenceConfidenceIndex: index,
        verifiedDimensionCount: verifiedCount,
        integrityFlags: flags,
      },
      disclaimer: SRA_DPDP_DISCLAIMER,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/portability/:candidateRef
const updateDimensionsSchema = z.object({
  practiceArea: z.string().optional(),
  seniority: z.string().optional(),
  baseBookLow: z.number().min(0).optional(),
  baseBookHigh: z.number().min(0).optional(),
  projectedBook: z.number().min(0).optional(),
  dimensions: z
    .array(
      z.object({
        dimension: z.string(),
        score: z.number().min(0).max(100),
        evidence: z.enum(['VERIFIED', 'FIRM_REPORTED', 'CANDIDATE_REPORTED', 'ESTIMATED', 'UNVERIFIED']),
        notes: z.string(),
        certifiedBy: z.string().optional(),
        certifiedAt: z.string().or(z.date()).optional(),
      })
    )
    .optional(),
});

portabilityRouter.put(
  '/:candidateRef',
  authenticate,
  requireRole('RECRUITER', 'SENIOR_CONSULTANT', 'PLATFORM_ADMIN', 'SUPER_ADMIN', 'COMPLIANCE_OFFICER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { candidateRef } = req.params;
      const parsed = updateDimensionsSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid assessment payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const updates = parsed.data;
      const now = new Date();

      if (mongoose.connection.readyState === 1) {
        let record = await PortabilityAssessmentModel.findOne({ candidateRef });
        if (!record) {
          record = await ensureSeedAssessment(candidateRef);
        }

        if (!record) {
          // Create new record
          const dims: IPortabilityDimension[] = (updates.dimensions as IPortabilityDimension[]) || [];
          const { index, verifiedCount, flags } = calculateEvidenceConfidence(dims);
          const hash = computeAssessmentHash({
            candidateRef,
            baseBookLow: updates.baseBookLow || 4.0,
            baseBookHigh: updates.baseBookHigh || 6.0,
            projectedBook: updates.projectedBook || 5.0,
            evidenceConfidenceIndex: index,
            status: 'UNDER_VALIDATION',
            previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
            timestamp: now.toISOString(),
          });

          record = await PortabilityAssessmentModel.create({
            candidateRef,
            practiceArea: updates.practiceArea || 'Corporate M&A',
            seniority: updates.seniority || 'Equity Partner',
            baseBookLow: updates.baseBookLow || 4.0,
            baseBookHigh: updates.baseBookHigh || 6.0,
            projectedBook: updates.projectedBook || 5.0,
            dimensions: dims,
            evidenceConfidenceIndex: index,
            verifiedDimensionCount: verifiedCount,
            integrityFlags: flags,
            status: 'UNDER_VALIDATION',
            assessmentHash: hash,
            previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
          });
        } else {
          if (updates.practiceArea) record.practiceArea = updates.practiceArea;
          if (updates.seniority) record.seniority = updates.seniority;
          if (updates.baseBookLow !== undefined) record.baseBookLow = updates.baseBookLow;
          if (updates.baseBookHigh !== undefined) record.baseBookHigh = updates.baseBookHigh;
          if (updates.projectedBook !== undefined) record.projectedBook = updates.projectedBook;
          if (updates.dimensions) {
            const existingMap = new Map((record.dimensions || []).map((d) => [d.dimension, d]));
            for (const d of updates.dimensions) {
              const existing = existingMap.get(d.dimension);
              const base = existing
                ? (JSON.parse(JSON.stringify(existing)) as Partial<IPortabilityDimension>)
                : {};
              existingMap.set(d.dimension, {
                ...base,
                ...d,
                certifiedAt: d.certifiedAt ? new Date(d.certifiedAt) : existing?.certifiedAt,
              } as IPortabilityDimension);
            }
            record.dimensions = Array.from(existingMap.values());
          }

          const { index, verifiedCount, flags } = calculateEvidenceConfidence(record.dimensions);
          record.evidenceConfidenceIndex = index;
          record.verifiedDimensionCount = verifiedCount;
          record.integrityFlags = flags;

          const newHash = computeAssessmentHash({
            candidateRef,
            baseBookLow: record.baseBookLow,
            baseBookHigh: record.baseBookHigh,
            projectedBook: record.projectedBook,
            evidenceConfidenceIndex: index,
            status: record.status,
            previousHash: record.assessmentHash,
            timestamp: now.toISOString(),
          });

          record.previousHash = record.assessmentHash;
          record.assessmentHash = newHash;
          await record.save();
        }

        return res.status(200).json({
          success: true,
          data: { ...record.toObject(), id: record._id.toString() },
          disclaimer: SRA_DPDP_DISCLAIMER,
        });
      }

      // Offline fallback
      res.status(200).json({
        success: true,
        data: {
          candidateRef,
          ...updates,
          evidenceConfidenceIndex: 85,
          verifiedDimensionCount: 5,
          integrityFlags: [],
        },
        disclaimer: SRA_DPDP_DISCLAIMER,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/portability/:candidateRef/review (Compliance Officer audit action)
const reviewAssessmentSchema = z.object({
  status: z.enum(['AUDITED_AND_VERIFIED', 'DISCREPANCY_FLAGGED', 'UNDER_VALIDATION']),
  reviewNotes: z.string().min(5),
});

portabilityRouter.post(
  '/:candidateRef/review',
  authenticate,
  requireRole('COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { candidateRef } = req.params;
      const parsed = reviewAssessmentSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid review payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { status, reviewNotes } = parsed.data;
      const now = new Date();
      const reviewerName = req.user?.fullName || req.user?.email || 'Compliance Officer';

      if (mongoose.connection.readyState === 1) {
        let record = await PortabilityAssessmentModel.findOne({ candidateRef });
        if (!record) {
          record = await ensureSeedAssessment(candidateRef);
        }

        if (!record) {
          return next(new AppError('Assessment record not found', 404, 'NOT_FOUND'));
        }

        record.status = status as AssessmentStatus;
        record.reviewNotes = reviewNotes;
        record.auditedBy = `${reviewerName} (${req.user?.role})`;
        record.lastAuditedAt = now;

        const newHash = computeAssessmentHash({
          candidateRef,
          baseBookLow: record.baseBookLow,
          baseBookHigh: record.baseBookHigh,
          projectedBook: record.projectedBook,
          evidenceConfidenceIndex: record.evidenceConfidenceIndex,
          status,
          previousHash: record.assessmentHash,
          timestamp: now.toISOString(),
        });

        record.previousHash = record.assessmentHash;
        record.assessmentHash = newHash;
        await record.save();

        try {
          await AuditLogModel.createAuditEntry({
            userId: req.user!.id,
            userEmail: req.user!.email,
            userRole: req.user!.role,
            action: 'PORTABILITY_VERIFICATION_UPDATED',
            resource: 'PORTABILITY',
            resourceId: record._id.toString(),
            details: { candidateRef, status, reviewNotes },
            status: 'SUCCESS',
          });
        } catch {
          // continue
        }

        return res.status(200).json({
          success: true,
          data: { ...record.toObject(), id: record._id.toString() },
          message: `Portability assessment for ${candidateRef} updated to ${status}`,
          disclaimer: SRA_DPDP_DISCLAIMER,
        });
      }

      res.status(200).json({
        success: true,
        data: {
          candidateRef,
          status,
          reviewNotes,
          auditedBy: reviewerName,
          lastAuditedAt: now,
        },
        message: `Portability assessment for ${candidateRef} updated to ${status}`,
        disclaimer: SRA_DPDP_DISCLAIMER,
      });
    } catch (error) {
      next(error);
    }
  }
);
