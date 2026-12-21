import mongoose, { Schema, Document } from 'mongoose';

export interface IEmailOtpChallenge extends Document {
  userId: string;
  email: string;
  role: string;
  fullName: string;
  companyId?: string;
  firmId?: string;
  otpHash: string;
  attempts: number;
  resendCount: number;
  lastSentAt: Date;
  expiresAt: Date;
  consumedAt?: Date;
  ipAddress?: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmailOtpChallengeSchema = new Schema<IEmailOtpChallenge>(
  {
    userId: { type: String, required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, required: true },
    fullName: { type: String, required: true },
    companyId: { type: String },
    firmId: { type: String },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    resendCount: { type: Number, default: 0, min: 0 },
    lastSentAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

EmailOtpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export const EmailOtpChallengeModel = mongoose.model<IEmailOtpChallenge>(
  'EmailOtpChallenge',
  EmailOtpChallengeSchema
);
