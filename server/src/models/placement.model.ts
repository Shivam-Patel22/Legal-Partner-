import mongoose, { Schema, Document } from 'mongoose';

export type PlacementStatus = 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
export type ConfidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type EvidenceLabel = 'verified' | 'candidate-reported' | 'firm-reported' | 'estimated' | 'unverified';
export type CheckpointDay = 30 | 90 | 180 | 365;

export interface IPlacement extends Document {
  candidateRef: string;
  mandateRef: string;
  firmId: string;
  practiceArea?: string;
  placedAt: Date;
  status: PlacementStatus;
  latestEstimateId?: mongoose.Types.ObjectId;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPortabilityEstimate extends Document {
  placementId: mongoose.Types.ObjectId;
  createdBy: string; // Recruiter userId
  revision?: number;
  createdAt: Date;
  scenarios: {
    conservative: string; // Recruiter-entered origination e.g. "£3.5M"
    expected: string;     // Recruiter-entered origination e.g. "£4.5M"
    optimistic: string;   // Recruiter-entered origination e.g. "£6.0M"
  };
  confidenceLevel: ConfidenceLevel;
  evidenceMix: {
    verified: number;
    candidateReported: number;
    firmReported: number;
    estimated: number;
    unverified: number;
  };
  assumptions: string[];
  riskFlags: string[];
  lockedAt: Date | null;
  previousRevisionId?: mongoose.Types.ObjectId;
}

export interface IOutcomeCheckpoint extends Document {
  placementId: mongoose.Types.ObjectId;
  day: CheckpointDay;
  actualOrigination: string; // e.g. "£4.2M"
  clientsRetained: number;
  teamMembersRetained: number;
  notes: string;
  evidenceLabel: EvidenceLabel;
  recordedBy: string;
  recordedAt: Date;
}

const PlacementSchema = new Schema<IPlacement>(
  {
    candidateRef: { type: String, required: true, index: true },
    mandateRef: { type: String, required: true, index: true },
    firmId: { type: String, required: true, index: true },
    practiceArea: { type: String, default: 'General Corporate' },
    placedAt: { type: Date, default: () => new Date() },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'TERMINATED', 'PLACED'],
      default: 'ACTIVE',
    },
    latestEstimateId: { type: Schema.Types.ObjectId, ref: 'PortabilityEstimate' },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const PortabilityEstimateSchema = new Schema<IPortabilityEstimate>(
  {
    placementId: { type: Schema.Types.ObjectId, ref: 'Placement', required: true, index: true },
    createdBy: { type: String, default: 'recruiter' },
    revision: { type: Number, default: 1 },
    scenarios: {
      conservative: { type: Schema.Types.Mixed, required: true },
      expected: { type: Schema.Types.Mixed, required: true },
      optimistic: { type: Schema.Types.Mixed, required: true },
    },
    confidenceLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'MEDIUM',
    },
    evidenceMix: { type: Schema.Types.Mixed },
    assumptions: [{ type: String }],
    riskFlags: [{ type: String }],
    lockedAt: { type: Date, default: null },
    previousRevisionId: { type: Schema.Types.ObjectId, ref: 'PortabilityEstimate' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const OutcomeCheckpointSchema = new Schema<IOutcomeCheckpoint>(
  {
    placementId: { type: Schema.Types.ObjectId, ref: 'Placement', required: true, index: true },
    day: { type: Schema.Types.Mixed, required: true },
    actualOrigination: { type: Schema.Types.Mixed, required: true },
    clientsRetained: { type: Number, default: 0 },
    teamMembersRetained: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    evidenceLabel: {
      type: String,
      default: 'verified',
    },
    recordedBy: { type: String, default: 'recruiter' },
    recordedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: false }
);

// Compound index so one placement cannot have duplicate checkpoints for the same day
OutcomeCheckpointSchema.index({ placementId: 1, day: 1 }, { unique: true });

export const PlacementModel =
  mongoose.models.Placement || mongoose.model<IPlacement>('Placement', PlacementSchema);

export const PortabilityEstimateModel =
  mongoose.models.PortabilityEstimate ||
  mongoose.model<IPortabilityEstimate>('PortabilityEstimate', PortabilityEstimateSchema);

export const OutcomeCheckpointModel =
  mongoose.models.OutcomeCheckpoint ||
  mongoose.model<IOutcomeCheckpoint>('OutcomeCheckpoint', OutcomeCheckpointSchema);
