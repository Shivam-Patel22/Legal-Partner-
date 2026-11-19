import mongoose, { Schema, Document } from 'mongoose';

export type LiftOutRole =
  | 'LEAD_PARTNER'
  | 'PARTNER'
  | 'OF_COUNSEL'
  | 'SENIOR_ASSOCIATE'
  | 'ASSOCIATE';

export type CriticalityLevel = 'KEY_PERSON' | 'ESSENTIAL' | 'COMPLEMENTARY';

export type LiftOutStatus =
  | 'FORMING'
  | 'MARKET_READY'
  | 'UNDER_EVALUATION'
  | 'PLACED'
  | 'DISBANDED';

export interface ILiftOutMember {
  candidateId: string;
  candidateName?: string;
  roleInGroup: LiftOutRole;
  portableBookEst?: string;
  noticePeriodMonths: number;
  criticality: CriticalityLevel;
}

export interface ILiftOutGroup extends Document {
  name: string;
  leadCandidateId: string;
  originatingFirmId?: string;
  targetFirmId?: string;
  practiceArea: string;
  members: ILiftOutMember[];
  aggregatedPortability: {
    totalEstimatedBook: string;
    combinedPortablePct: number;
    verifiedEvidenceMix: Record<string, number>;
  };
  keyPersonDependencies: string[];
  status: LiftOutStatus;
  disclaimer: string;
  createdAt: Date;
  updatedAt: Date;
}

const LiftOutGroupSchema = new Schema<ILiftOutGroup>(
  {
    name: { type: String, required: true },
    leadCandidateId: { type: String, required: true, index: true },
    originatingFirmId: { type: String, index: true },
    targetFirmId: { type: String, index: true },
    practiceArea: { type: String, required: true, index: true },
    members: [
      {
        candidateId: { type: String, required: true },
        candidateName: { type: String },
        roleInGroup: {
          type: String,
          enum: ['LEAD_PARTNER', 'PARTNER', 'OF_COUNSEL', 'SENIOR_ASSOCIATE', 'ASSOCIATE'],
          required: true,
        },
        portableBookEst: { type: String },
        noticePeriodMonths: { type: Number, default: 6 },
        criticality: {
          type: String,
          enum: ['KEY_PERSON', 'ESSENTIAL', 'COMPLEMENTARY'],
          default: 'ESSENTIAL',
        },
      },
    ],
    aggregatedPortability: {
      totalEstimatedBook: { type: String, default: '£0M' },
      combinedPortablePct: { type: Number, default: 70 },
      verifiedEvidenceMix: { type: Schema.Types.Mixed, default: {} },
    },
    keyPersonDependencies: [{ type: String }],
    status: {
      type: String,
      enum: ['FORMING', 'MARKET_READY', 'UNDER_EVALUATION', 'PLACED', 'DISBANDED'],
      default: 'FORMING',
      index: true,
    },
    disclaimer: {
      type: String,
      default:
        "Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team. Team portability is subject to individual restrictive covenants, notice periods, and independent client choice.",
    },
  },
  { timestamps: true }
);

export const LiftOutGroupModel = mongoose.model<ILiftOutGroup>('LiftOutGroup', LiftOutGroupSchema);
