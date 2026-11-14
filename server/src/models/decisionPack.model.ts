import mongoose, { Schema, Document } from 'mongoose';

export type RiskSeverity = 'HIGH' | 'MEDIUM' | 'LOW';
export type RiskCategory =
  | 'UNVERIFIED_COMMERCIAL_CLAIM'
  | 'TEAM_DEPENDENCY'
  | 'POTENTIAL_ADVERSE_CONFLICT'
  | 'RESTRICTIVE_COVENANT_OR_NOTICE'
  | 'INCOMPLETE_ASSESSMENT';

export interface IRiskGapFlag {
  candidateId: mongoose.Types.ObjectId;
  referenceId: string;
  category: RiskCategory;
  severity: RiskSeverity;
  description: string;
  recommendedDiligenceQuestions: string[];
}

export interface ICandidateComparisonItem {
  candidateId: mongoose.Types.ObjectId;
  referenceId: string;
  practiceFitPct: number; // e.g. 95%
  sectorFitPct: number; // e.g. 85%
  seniorityMatch: string; // e.g. "Exact (Equity Partner)"
  mattersCount: number;
  evidenceCompletenessPct: number; // e.g. 75%
  riskCount: number;
  strengths: string[];
  missingData: string[];
}

export interface ICommitteeNote {
  authorUserId: mongoose.Types.ObjectId;
  authorName: string;
  authorRole: string;
  note: string;
  timestamp: Date;
}

export interface IDecisionPack extends Document {
  mandateId: mongoose.Types.ObjectId;
  title: string;
  mandateSummary: {
    firmName: string;
    practiceArea: string;
    targetSeniority: string;
    location: string;
  };
  candidates: ICandidateComparisonItem[];
  riskFlags: IRiskGapFlag[];
  committeeNotes: ICommitteeNote[];
  status: 'DRAFT' | 'READY_FOR_COMMITTEE' | 'APPROVED' | 'REJECTED';
  watermark: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RiskGapFlagSchema = new Schema<IRiskGapFlag>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
    referenceId: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: [
        'UNVERIFIED_COMMERCIAL_CLAIM',
        'TEAM_DEPENDENCY',
        'POTENTIAL_ADVERSE_CONFLICT',
        'RESTRICTIVE_COVENANT_OR_NOTICE',
        'INCOMPLETE_ASSESSMENT',
      ],
    },
    severity: { type: String, required: true, enum: ['HIGH', 'MEDIUM', 'LOW'] },
    description: { type: String, required: true },
    recommendedDiligenceQuestions: [{ type: String, required: true }],
  },
  { _id: false }
);

const CandidateComparisonItemSchema = new Schema<ICandidateComparisonItem>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
    referenceId: { type: String, required: true },
    practiceFitPct: { type: Number, required: true },
    sectorFitPct: { type: Number, required: true },
    seniorityMatch: { type: String, required: true },
    mattersCount: { type: Number, required: true },
    evidenceCompletenessPct: { type: Number, required: true },
    riskCount: { type: Number, required: true },
    strengths: [{ type: String }],
    missingData: [{ type: String }],
  },
  { _id: false }
);

const CommitteeNoteSchema = new Schema<ICommitteeNote>(
  {
    authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    authorRole: { type: String, required: true },
    note: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const DecisionPackSchema = new Schema<IDecisionPack>(
  {
    mandateId: { type: Schema.Types.ObjectId, ref: 'Mandate', required: true, index: true },
    title: { type: String, required: true },
    mandateSummary: {
      firmName: { type: String, required: true },
      practiceArea: { type: String, required: true },
      targetSeniority: { type: String, required: true },
      location: { type: String, required: true },
    },
    candidates: [CandidateComparisonItemSchema],
    riskFlags: [RiskGapFlagSchema],
    committeeNotes: [CommitteeNoteSchema],
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'READY_FOR_COMMITTEE', 'APPROVED', 'REJECTED'],
      default: 'READY_FOR_COMMITTEE',
    },
    watermark: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const DecisionPackModel = mongoose.model<IDecisionPack>(
  'DecisionPack',
  DecisionPackSchema
);
