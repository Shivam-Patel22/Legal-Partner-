import mongoose, { Schema, Document } from 'mongoose';

export type MandateStatus = 'OPEN' | 'SHORTLISTING' | 'INTERVIEWING' | 'OFFER' | 'CLOSED' | 'CANCELLED';

export interface IMandate extends Document {
  firmId: mongoose.Types.ObjectId;
  title: string;
  practiceArea: string;
  sectors: string[];
  targetSeniority: string;
  location: string;
  status: MandateStatus;
  description: string;
  minPqeYears: number;
  assignedRecruiterId?: mongoose.Types.ObjectId;
  bookRequirement?: string;
  clientFirmTier?: string;
  stage?: string;
  referenceCode?: string;
  aiReadiness?: {
    requiresAIFamiliarity: boolean;
    expectedTools: string[];
    maturityRequirement?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const MandateSchema = new Schema<IMandate>(
  {
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm', required: true, index: true },
    title: { type: String, required: true, trim: true },
    practiceArea: { type: String, required: true, index: true },
    sectors: [{ type: String, required: true }],
    targetSeniority: { type: String, required: true },
    location: { type: String, required: true, index: true },
    status: {
      type: String,
      required: true,
      enum: ['OPEN', 'SHORTLISTING', 'INTERVIEWING', 'OFFER', 'CLOSED', 'CANCELLED'],
      default: 'OPEN',
      index: true,
    },
    description: { type: String, required: true },
    minPqeYears: { type: Number, required: true, default: 8 },
    assignedRecruiterId: { type: Schema.Types.ObjectId, ref: 'User' },
    bookRequirement: { type: String, trim: true },
    clientFirmTier: { type: String, trim: true },
    stage: { type: String, trim: true, default: 'Active Sourcing' },
    referenceCode: { type: String, trim: true, index: true },
    aiReadiness: {
      requiresAIFamiliarity: { type: Boolean, default: false },
      expectedTools: [{ type: String }],
      maturityRequirement: { type: String },
    },
  },
  { timestamps: true }
);

export const MandateModel = mongoose.model<IMandate>('Mandate', MandateSchema);
