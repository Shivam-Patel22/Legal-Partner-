import mongoose, { Schema, Document } from 'mongoose';

export interface ICandidate extends Document {
  referenceId: string; // e.g. "LP-MUM-MA-001"
  seniority: 'PARTNER' | 'SENIOR_PARTNER' | 'EQUITY_PARTNER' | 'SALARIED_PARTNER' | 'COUNSEL' | 'SENIOR_ASSOCIATE';
  pqeYears: number; // Post-qualification experience in years
  practiceAreas: string[];
  sectors: string[];
  primaryLocation: string;
  secondaryLocations?: string[];
  currentFirmTier: 'TIER_1' | 'TIER_2' | 'TIER_3' | 'BOUTIQUE' | 'IN_HOUSE';
  statedMobility: 'ACTIVELY_EXPLORING' | 'SELECTIVELY_OPEN' | 'NOT_LOOKING';
  anonymisedSummary: string;
  hasIdentityLinked: boolean;
  isActive: boolean;
  aiReadiness?: {
    toolsUsed: string[];
    workflowIntegrationExperience: boolean;
    notes?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const CandidateSchema = new Schema<ICandidate>(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    seniority: {
      type: String,
      required: true,
      enum: ['PARTNER', 'SENIOR_PARTNER', 'EQUITY_PARTNER', 'SALARIED_PARTNER', 'COUNSEL', 'SENIOR_ASSOCIATE'],
      index: true,
    },
    pqeYears: { type: Number, required: true, min: 0 },
    practiceAreas: [{ type: String, required: true, index: true }],
    sectors: [{ type: String, required: true, index: true }],
    primaryLocation: { type: String, required: true, index: true },
    secondaryLocations: [{ type: String }],
    currentFirmTier: {
      type: String,
      required: true,
      enum: ['TIER_1' , 'TIER_2', 'TIER_3', 'BOUTIQUE', 'IN_HOUSE'],
    },
    statedMobility: {
      type: String,
      required: true,
      enum: ['ACTIVELY_EXPLORING', 'SELECTIVELY_OPEN', 'NOT_LOOKING'],
      default: 'SELECTIVELY_OPEN',
    },
    anonymisedSummary: { type: String, required: true },
    hasIdentityLinked: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    aiReadiness: {
      toolsUsed: [{ type: String }],
      workflowIntegrationExperience: { type: Boolean, default: false },
      notes: { type: String },
    },
  },
  { timestamps: true }
);

export const CandidateModel = mongoose.model<ICandidate>('Candidate', CandidateSchema);
