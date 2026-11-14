import mongoose, { Schema, Document } from 'mongoose';

export interface IFirm extends Document {
  name: string;
  tier: string;
  headquarters: string;
  locations: string[];
  practiceStrengths: string[];
  partnerCompensationModel: 'LOCKSTEP' | 'MODIFIED_LOCKSTEP' | 'EAT_WHAT_YOU_KILL' | 'MERIT_BASED';
  cultureNotes?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FirmSchema = new Schema<IFirm>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    tier: { type: String, required: true },
    headquarters: { type: String, required: true },
    locations: [{ type: String, required: true }],
    practiceStrengths: [{ type: String, required: true }],
    partnerCompensationModel: {
      type: String,
      required: true,
      enum: ['LOCKSTEP', 'MODIFIED_LOCKSTEP', 'EAT_WHAT_YOU_KILL', 'MERIT_BASED'],
      default: 'MODIFIED_LOCKSTEP',
    },
    cultureNotes: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const FirmModel = mongoose.model<IFirm>('Firm', FirmSchema);
