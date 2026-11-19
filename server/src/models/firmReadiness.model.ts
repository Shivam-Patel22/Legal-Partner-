import mongoose, { Schema, Document } from 'mongoose';

export type ReadinessRating = 'STRONG' | 'ADEQUATE' | 'GAP';

export interface IReadinessFactor {
  factorKey: string;
  factorName: string;
  rating: ReadinessRating;
  evidenceLabel: string;
  notes: string;
}

export interface IFirmReadiness extends Document {
  firmId: mongoose.Types.ObjectId;
  factors: IReadinessFactor[];
  overallRating: ReadinessRating;
  assessedByUserId: mongoose.Types.ObjectId;
  assessedByUserEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReadinessFactorSchema = new Schema<IReadinessFactor>(
  {
    factorKey: { type: String, required: true },
    factorName: { type: String, required: true },
    rating: { type: String, required: true, enum: ['STRONG', 'ADEQUATE', 'GAP'] },
    evidenceLabel: { type: String, required: true, default: 'SELF_REPORTED' },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const FirmReadinessSchema = new Schema<IFirmReadiness>(
  {
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm', required: true, unique: true, index: true },
    factors: { type: [ReadinessFactorSchema], default: [] },
    overallRating: { type: String, required: true, enum: ['STRONG', 'ADEQUATE', 'GAP'], default: 'ADEQUATE' },
    assessedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assessedByUserEmail: { type: String, required: true },
  },
  { timestamps: true }
);

export const FirmReadinessModel = mongoose.model<IFirmReadiness>('FirmReadiness', FirmReadinessSchema);

// Integration Plan Model
export interface IIntegrationMilestone {
  day: number;
  title: string;
  description: string;
  completed: boolean;
  completedAt?: Date;
  targetMetric?: string;
  actualMetric?: string;
  notes?: string;
}

export interface IConnectivityIndicator {
  key: string;
  name: string;
  status: 'CONNECTED' | 'IN_PROGRESS' | 'BLOCKED';
  notes?: string;
}

export interface IIntegrationPlan extends Document {
  placementId: mongoose.Types.ObjectId;
  candidateRef: string;
  mandateRef: string;
  firmId: mongoose.Types.ObjectId;
  sponsorName: string;
  sponsorRole?: string;
  milestones: IIntegrationMilestone[];
  connectivityIndicators: IConnectivityIndicator[];
  status: 'ACTIVE' | 'COMPLETED' | 'PAUSED';
  createdAt: Date;
  updatedAt: Date;
}

const IntegrationMilestoneSchema = new Schema<IIntegrationMilestone>(
  {
    day: { type: Number, required: true, enum: [30, 90, 180, 365] },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date },
    targetMetric: { type: String },
    actualMetric: { type: String },
    notes: { type: String },
  },
  { _id: false }
);

const ConnectivityIndicatorSchema = new Schema<IConnectivityIndicator>(
  {
    key: { type: String, required: true },
    name: { type: String, required: true },
    status: { type: String, required: true, enum: ['CONNECTED', 'IN_PROGRESS', 'BLOCKED'], default: 'IN_PROGRESS' },
    notes: { type: String },
  },
  { _id: false }
);

const IntegrationPlanSchema = new Schema<IIntegrationPlan>(
  {
    placementId: { type: Schema.Types.ObjectId, ref: 'Placement', required: true, unique: true, index: true },
    candidateRef: { type: String, required: true, index: true },
    mandateRef: { type: String, required: true },
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm', required: true, index: true },
    sponsorName: { type: String, required: true },
    sponsorRole: { type: String, default: 'Practice Head / Managing Partner' },
    milestones: { type: [IntegrationMilestoneSchema], default: [] },
    connectivityIndicators: { type: [ConnectivityIndicatorSchema], default: [] },
    status: { type: String, required: true, enum: ['ACTIVE', 'COMPLETED', 'PAUSED'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

export const IntegrationPlanModel = mongoose.model<IIntegrationPlan>('IntegrationPlan', IntegrationPlanSchema);
