import mongoose, { Schema, Document } from 'mongoose';
import crypto from 'node:crypto';

export type EvidenceTier =
  | 'VERIFIED'
  | 'FIRM_REPORTED'
  | 'CANDIDATE_REPORTED'
  | 'ESTIMATED'
  | 'UNVERIFIED';

export type AssessmentStatus =
  | 'DRAFT'
  | 'UNDER_VALIDATION'
  | 'AUDITED_AND_VERIFIED'
  | 'DISCREPANCY_FLAGGED';

export interface IPortabilityDimension {
  dimension: string;
  score: number; // 0 - 100
  evidence: EvidenceTier;
  notes: string;
  certifiedBy?: string;
  certifiedAt?: Date;
}

export interface IPortabilityAssessment extends Document {
  candidateRef: string;
  candidateId?: mongoose.Types.ObjectId;
  mandateId?: string;
  practiceArea: string;
  seniority: string;
  baseBookLow: number; // e.g. 4.5 in £M
  baseBookHigh: number; // e.g. 6.0 in £M
  projectedBook: number; // e.g. 5.2 in £M
  evidenceConfidenceIndex: number; // calculated 0 - 100
  verifiedDimensionCount: number; // calculated 0 - 10
  dimensions: IPortabilityDimension[];
  integrityFlags: string[];
  status: AssessmentStatus;
  reviewNotes?: string;
  auditedBy?: string;
  lastAuditedAt?: Date;
  assessmentHash: string;
  previousHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export const EVIDENCE_WEIGHTS: Record<EvidenceTier, number> = {
  VERIFIED: 1.0,
  FIRM_REPORTED: 0.75,
  CANDIDATE_REPORTED: 0.5,
  ESTIMATED: 0.25,
  UNVERIFIED: 0.0,
};

export const STANDARD_DIMENSIONS: string[] = [
  'Institutional Client Portability',
  'Practice Synergy',
  'Team Portability',
  'Realization Consistency',
  'Panel Retention',
  'Regulatory Restrictive Covenants',
  'Cross-Selling Multiplier',
  'Client Concentration Risk',
  'Matter Complexity Index',
  'Billing Rate Defensibility',
];

export function calculateEvidenceConfidence(dimensions: IPortabilityDimension[]): {
  index: number;
  verifiedCount: number;
  flags: string[];
} {
  if (!dimensions || dimensions.length === 0) {
    return {
      index: 0,
      verifiedCount: 0,
      flags: ['No portability dimensions evaluated'],
    };
  }

  let totalWeight = 0;
  let verifiedCount = 0;
  const flags: string[] = [];

  dimensions.forEach((d) => {
    const weight = EVIDENCE_WEIGHTS[d.evidence] ?? 0;
    totalWeight += weight;
    if (d.evidence === 'VERIFIED') {
      verifiedCount += 1;
    }

    if ((d.evidence === 'ESTIMATED' || d.evidence === 'UNVERIFIED') && d.score >= 80) {
      flags.push(`High score (${d.score}) on uncertified dimension: ${d.dimension}`);
    }
  });

  if (dimensions.length < 10) {
    flags.push(`Incomplete dimension audit (${dimensions.length}/10 evaluated)`);
  }

  const index = Math.round((totalWeight / dimensions.length) * 100 * 10) / 10;
  return { index, verifiedCount, flags };
}

export function computeAssessmentHash(data: {
  candidateRef: string;
  baseBookLow: number;
  baseBookHigh: number;
  projectedBook: number;
  evidenceConfidenceIndex: number;
  status: string;
  previousHash: string;
  timestamp: string;
}): string {
  const payload = JSON.stringify({
    candidateRef: data.candidateRef,
    baseBookLow: data.baseBookLow,
    baseBookHigh: data.baseBookHigh,
    projectedBook: data.projectedBook,
    evidenceConfidenceIndex: data.evidenceConfidenceIndex,
    status: data.status,
    previousHash: data.previousHash,
    timestamp: data.timestamp,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

const PortabilityAssessmentSchema = new Schema<IPortabilityAssessment>(
  {
    candidateRef: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User' },
    mandateId: { type: String, trim: true },
    practiceArea: { type: String, required: true, trim: true },
    seniority: { type: String, required: true, trim: true, default: 'Equity Partner' },
    baseBookLow: { type: Number, required: true, default: 3.5 },
    baseBookHigh: { type: Number, required: true, default: 5.5 },
    projectedBook: { type: Number, required: true, default: 4.8 },
    evidenceConfidenceIndex: { type: Number, required: true, default: 0 },
    verifiedDimensionCount: { type: Number, required: true, default: 0 },
    dimensions: [
      {
        dimension: { type: String, required: true },
        score: { type: Number, required: true, min: 0, max: 100 },
        evidence: {
          type: String,
          required: true,
          enum: ['VERIFIED', 'FIRM_REPORTED', 'CANDIDATE_REPORTED', 'ESTIMATED', 'UNVERIFIED'],
        },
        notes: { type: String, required: true },
        certifiedBy: { type: String },
        certifiedAt: { type: Date },
      },
    ],
    integrityFlags: [{ type: String }],
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'UNDER_VALIDATION', 'AUDITED_AND_VERIFIED', 'DISCREPANCY_FLAGGED'],
      default: 'UNDER_VALIDATION',
      index: true,
    },
    reviewNotes: { type: String },
    auditedBy: { type: String },
    lastAuditedAt: { type: Date },
    assessmentHash: { type: String, required: true },
    previousHash: { type: String, default: '0000000000000000000000000000000000000000000000000000000000000000' },
  },
  { timestamps: true }
);

export const PortabilityAssessmentModel = mongoose.model<IPortabilityAssessment>(
  'PortabilityAssessment',
  PortabilityAssessmentSchema
);
