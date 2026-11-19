import mongoose, { Schema, Document } from 'mongoose';

export interface IProfileAccessEvent extends Document {
  candidateId: string;
  viewerRole: string;
  viewerFirmTier?: string;
  practiceAreaViewed: string;
  context: string;
  viewedAt: Date;
  createdAt: Date;
}

const ProfileAccessEventSchema = new Schema<IProfileAccessEvent>(
  {
    candidateId: { type: String, required: true, index: true },
    viewerRole: { type: String, required: true },
    viewerFirmTier: {
      type: String,
      default: 'Tier 1 Commercial Practice',
    },
    practiceAreaViewed: { type: String, required: true },
    context: { type: String, default: 'Confidential Candidate Evaluation' },
    viewedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const ProfileAccessEventModel = mongoose.model<IProfileAccessEvent>(
  'ProfileAccessEvent',
  ProfileAccessEventSchema
);
