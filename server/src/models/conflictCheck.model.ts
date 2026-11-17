import mongoose, { Schema, Document } from 'mongoose';

export type ConflictStatus = 'CLEARED' | 'POTENTIAL_ADVERSE_CONFLICT' | 'ETHICAL_WALL_REQUIRED' | 'PENDING_REVIEW';
export type ScreeningScope = 'FULL_LATERAL_CLEARANCE' | 'STAGE_2_LIMITED' | 'ETHICAL_WALL_SCREENING';

export interface IConflictCheck extends Document {
  referenceCode: string;
  mandateId: string;
  candidateRef: string;
  practiceArea: string;
  adverseParties: string[];
  screeningScope: ScreeningScope;
  status: ConflictStatus;
  notes?: string;
  loggedByUserId?: mongoose.Types.ObjectId;
  loggedByName: string;
  loggedByRole: string;
  ethicalWallRequired: boolean;
  auditHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const ConflictCheckSchema = new Schema<IConflictCheck>(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    mandateId: { type: String, required: true, index: true },
    candidateRef: { type: String, required: true, index: true },
    practiceArea: { type: String, required: true },
    adverseParties: [{ type: String, required: true }],
    screeningScope: {
      type: String,
      required: true,
      enum: ['FULL_LATERAL_CLEARANCE', 'STAGE_2_LIMITED', 'ETHICAL_WALL_SCREENING'],
      default: 'FULL_LATERAL_CLEARANCE',
    },
    status: {
      type: String,
      required: true,
      enum: ['CLEARED', 'POTENTIAL_ADVERSE_CONFLICT', 'ETHICAL_WALL_REQUIRED', 'PENDING_REVIEW'],
      default: 'CLEARED',
    },
    notes: { type: String, default: '' },
    loggedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    loggedByName: { type: String, required: true, default: 'Authorized Legal Officer' },
    loggedByRole: { type: String, required: true, default: 'COMPLIANCE_OFFICER' },
    ethicalWallRequired: { type: Boolean, default: false },
    auditHash: { type: String, required: true },
  },
  { timestamps: true }
);

export const ConflictCheckModel = mongoose.model<IConflictCheck>('ConflictCheck', ConflictCheckSchema);
