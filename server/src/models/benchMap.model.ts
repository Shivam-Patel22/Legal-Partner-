import mongoose, { Schema, Document } from 'mongoose';

export type SuccessionUrgency = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IBenchMap extends Document {
  firmId: string;
  practiceArea: string;
  seniorPartnersCount: number;
  counselAssociatesCount: number;
  partnerRetirementHorizonYears: number;
  singlePartnerRisk: boolean;
  successionUrgency: SuccessionUrgency;
  successionRuleText: string;
  benchDepthRatio: number; // e.g. associates per partner
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BenchMapSchema = new Schema<IBenchMap>(
  {
    firmId: { type: String, required: true, index: true },
    practiceArea: { type: String, required: true, index: true },
    seniorPartnersCount: { type: Number, required: true, min: 0 },
    counselAssociatesCount: { type: Number, required: true, min: 0 },
    partnerRetirementHorizonYears: { type: Number, default: 5 },
    singlePartnerRisk: { type: Boolean, default: false, index: true },
    successionUrgency: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'LOW',
      index: true,
    },
    successionRuleText: {
      type: String,
      default:
        'Rule: Single-partner risk flagged when senior partner count <= 1 or retirement horizon <= 2 years without dedicated successor in place.',
    },
    benchDepthRatio: { type: Number, default: 0 },
    notes: { type: String },
  },
  { timestamps: true }
);

export const BenchMapModel = mongoose.model<IBenchMap>('BenchMap', BenchMapSchema);
