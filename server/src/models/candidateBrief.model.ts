import mongoose, { Schema, Document } from 'mongoose';

export type EvidenceLabel =
  | 'verified'
  | 'candidate-reported'
  | 'firm-reported'
  | 'estimated'
  | 'unverified';

export interface ICommercialIndicator {
  metricName: string; // e.g. "Portable Book (Annual)", "Historical Personal Billing", "Origination Ratio"
  value: string; // e.g. "₹8 Cr – ₹12 Cr", "70% Origination / 30% Execution"
  currency?: string; // e.g. "INR", "USD"
  evidenceLabel: EvidenceLabel;
  source: string; // e.g. "Partner Intake Form", "SRA Filing", "Peer Benchmark"
  recordedDate: string;
  notes?: string;
}

export interface IRepresentativeMatter {
  title: string; // e.g. "Cross-Border Private Equity Buyout ($250M)"
  practiceArea: string;
  sector: string;
  valueRange?: string;
  roleDescription: string; // e.g. "Lead Partner advising PE sponsor"
  year: number;
  isPublic: boolean;
}

export interface ITimelineEntry {
  title: string; // e.g. "Equity Partner", "Salaried Partner", "Senior Counsel"
  firmTier: string; // e.g. "Tier 1 National", "Top 5 Corporate", "Boutique"
  startYear: number;
  endYear?: number;
  isCurrent: boolean;
}

export interface ICandidateBrief extends Document {
  candidateId: mongoose.Types.ObjectId;
  professionalOverview: string;
  experienceTimeline: ITimelineEntry[];
  representativeMatters: IRepresentativeMatter[];
  leadershipExperience: string[];
  qualifications: Array<{
    degree: string;
    institution: string;
    year: number;
    barAdmissions: string[];
  }>;
  commercialIndicators: ICommercialIndicator[];
  createdAt: Date;
  updatedAt: Date;
}

const CommercialIndicatorSchema = new Schema<ICommercialIndicator>(
  {
    metricName: { type: String, required: true },
    value: { type: String, required: true },
    currency: { type: String, default: 'INR' },
    evidenceLabel: {
      type: String,
      required: true,
      enum: ['verified', 'candidate-reported', 'firm-reported', 'estimated', 'unverified'],
    },
    source: { type: String, required: true },
    recordedDate: { type: String, required: true },
    notes: { type: String },
  },
  { _id: false }
);

const RepresentativeMatterSchema = new Schema<IRepresentativeMatter>(
  {
    title: { type: String, required: true },
    practiceArea: { type: String, required: true },
    sector: { type: String, required: true },
    valueRange: { type: String },
    roleDescription: { type: String, required: true },
    year: { type: Number, required: true },
    isPublic: { type: Boolean, default: true },
  },
  { _id: false }
);

const TimelineEntrySchema = new Schema<ITimelineEntry>(
  {
    title: { type: String, required: true },
    firmTier: { type: String, required: true },
    startYear: { type: Number, required: true },
    endYear: { type: Number },
    isCurrent: { type: Boolean, default: false },
  },
  { _id: false }
);

const CandidateBriefSchema = new Schema<ICandidateBrief>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, unique: true, index: true },
    professionalOverview: { type: String, required: true },
    experienceTimeline: [TimelineEntrySchema],
    representativeMatters: [RepresentativeMatterSchema],
    leadershipExperience: [{ type: String }],
    qualifications: [
      {
        degree: { type: String, required: true },
        institution: { type: String, required: true },
        year: { type: Number, required: true },
        barAdmissions: [{ type: String }],
      },
    ],
    commercialIndicators: [CommercialIndicatorSchema],
  },
  { timestamps: true }
);

export const CandidateBriefModel = mongoose.model<ICandidateBrief>(
  'CandidateBrief',
  CandidateBriefSchema
);
