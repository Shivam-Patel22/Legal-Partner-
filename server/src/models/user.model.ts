import mongoose, { Schema, Document } from 'mongoose';

export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'RECRUITER'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  firmId?: mongoose.Types.ObjectId;
  candidateId?: mongoose.Types.ObjectId;
  mfaEnabled: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: [
        'PLATFORM_ADMIN',
        'RECRUITER',
        'RESEARCH_ANALYST',
        'ACCOUNT_MANAGER',
        'FIRM_USER',
        'CANDIDATE',
        'COMPLIANCE_OFFICER',
      ],
    },
    fullName: { type: String, required: true, trim: true },
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm' },
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
    mfaEnabled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<IUser>('User', UserSchema);
