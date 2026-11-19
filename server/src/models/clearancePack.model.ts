import mongoose, { Schema, Document } from 'mongoose';

export type ClearanceStatus = 'DRAFT' | 'READY' | 'SUBMITTED' | 'CLEARED' | 'BLOCKED';
export type PartyConflictStatus = 'CLEAR' | 'POTENTIAL_CONFLICT' | 'BLOCKED';

export interface IAssessedParty {
  name: string;
  role: string;
  matterType?: string;
  status: PartyConflictStatus;
  notes?: string;
}

export interface IClearancePack extends Document {
  candidateId: mongoose.Types.ObjectId;
  mandateId?: mongoose.Types.ObjectId;
  firmId: mongoose.Types.ObjectId;
  createdBy: string;
  partiesAssessed: IAssessedParty[];
  ethicalWallsRequired: boolean;
  ethicalWallDetails?: string;
  status: ClearanceStatus;
  minimumNecessaryScope: string;
  clearedAt?: Date;
  submittedAt?: Date;
  disclaimer: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IClearanceTimeline extends Document {
  clearancePackId: mongoose.Types.ObjectId;
  milestones: Array<{
    stage: string;
    timestamp: Date;
    actor: string;
    notes?: string;
  }>;
  elapsedHours: number;
  timeToClearDays?: number;
  createdAt: Date;
  updatedAt: Date;
}

const ClearancePackSchema = new Schema<IClearancePack>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    mandateId: { type: Schema.Types.ObjectId, ref: 'Mandate', index: true },
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm', required: true, index: true },
    createdBy: { type: String, required: true },
    partiesAssessed: [
      {
        name: { type: String, required: true },
        role: { type: String, required: true },
        matterType: { type: String },
        status: { type: String, enum: ['CLEAR', 'POTENTIAL_CONFLICT', 'BLOCKED'], default: 'CLEAR' },
        notes: { type: String },
      },
    ],
    ethicalWallsRequired: { type: Boolean, default: false },
    ethicalWallDetails: { type: String },
    status: {
      type: String,
      enum: ['DRAFT', 'READY', 'SUBMITTED', 'CLEARED', 'BLOCKED'],
      default: 'DRAFT',
      index: true,
    },
    minimumNecessaryScope: {
      type: String,
      default: 'Standard anonymised client and matter disclosure under confidentiality protocol.',
    },
    clearedAt: { type: Date },
    submittedAt: { type: Date },
    disclaimer: {
      type: String,
      default:
        "Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team.",
    },
  },
  { timestamps: true }
);

const ClearanceTimelineSchema = new Schema<IClearanceTimeline>(
  {
    clearancePackId: {
      type: Schema.Types.ObjectId,
      ref: 'ClearancePack',
      required: true,
      index: true,
      unique: true,
    },
    milestones: [
      {
        stage: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        actor: { type: String, required: true },
        notes: { type: String },
      },
    ],
    elapsedHours: { type: Number, default: 0 },
    timeToClearDays: { type: Number },
  },
  { timestamps: true }
);

export const ClearancePackModel = mongoose.model<IClearancePack>('ClearancePack', ClearancePackSchema);
export const ClearanceTimelineModel = mongoose.model<IClearanceTimeline>(
  'ClearanceTimeline',
  ClearanceTimelineSchema
);
