import mongoose, { Schema, Document } from 'mongoose';

export interface ITrustedDevice extends Document {
  userId: string;
  tokenHash: string;
  deviceName?: string;
  verifiedAt: Date;
  expiresAt: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TrustedDeviceSchema = new Schema<ITrustedDevice>(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    deviceName: { type: String, trim: true, maxlength: 200 },
    verifiedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
  },
  { timestamps: true }
);

// Automatically expire documents once expiresAt is reached
TrustedDeviceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
TrustedDeviceSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });

export const TrustedDeviceModel = mongoose.model<ITrustedDevice>(
  'TrustedDevice',
  TrustedDeviceSchema
);
