import mongoose, { Schema, Document } from 'mongoose';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'PLATFORM_ADMIN'
  | 'CUSTOMER'
  | 'PROVIDER'
  | 'PROVIDER_ADMIN'
  | 'PROVIDER_MEMBER'
  | 'RECRUITER'
  | 'SENIOR_CONSULTANT'
  | 'CONSULTANT'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER'
  | 'LEGAL_CONSULTANT';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  avatarUrl?: string;
  companyId?: mongoose.Types.ObjectId;
  companyName?: string;
  location?: string;
  bio?: string;
  firmId?: mongoose.Types.ObjectId;
  candidateId?: mongoose.Types.ObjectId;
  candidateRef?: string;
  department?: string;
  position?: string;
  phone?: string;
  approvedBy?: string;
  approvedAt?: Date;
  mfaEnabled: boolean;
  tokenVersion?: number;
  lastOtpVerifiedAt?: Date;
  isActive: boolean;
  isSuspended?: boolean;
  suspendedReason?: string;
  deletedAt?: Date;
  deletionStatus?: 'NONE' | 'COMPLETED';
  lastLoginAt?: Date;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  permissions?: string[];
  preferences?: {
    emailAlerts?: boolean;
    complianceDigest?: boolean;
    conflictNotification?: boolean;
    securityAlerts?: boolean;
    [key: string]: unknown;
  };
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
        'SUPER_ADMIN',
        'PLATFORM_ADMIN',
        'CUSTOMER',
        'PROVIDER',
        'PROVIDER_ADMIN',
        'PROVIDER_MEMBER',
        'RECRUITER',
        'SENIOR_CONSULTANT',
        'CONSULTANT',
        'RESEARCH_ANALYST',
        'ACCOUNT_MANAGER',
        'FIRM_USER',
        'CANDIDATE',
        'COMPLIANCE_OFFICER',
        'LEGAL_CONSULTANT',
      ],
    },
    fullName: { type: String, required: true, trim: true },
    avatarUrl: { type: String, trim: true, maxlength: 260000 },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    companyName: { type: String, trim: true },
    location: { type: String, trim: true },
    bio: { type: String, trim: true },
    firmId: { type: Schema.Types.ObjectId, ref: 'Firm' },
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
    candidateRef: { type: String, trim: true },
    department: { type: String, trim: true },
    position: { type: String, trim: true },
    phone: { type: String, trim: true },
    approvedBy: { type: String, trim: true },
    approvedAt: { type: Date },
    mfaEnabled: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    lastOtpVerifiedAt: { type: Date },
    isActive: { type: Boolean, default: true },
    isSuspended: { type: Boolean, default: false },
    suspendedReason: { type: String, trim: true },
    deletedAt: { type: Date },
    deletionStatus: { type: String, enum: ['NONE', 'COMPLETED'], default: 'NONE' },
    lastLoginAt: { type: Date },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    permissions: [{ type: String }],
    preferences: {
      type: Schema.Types.Mixed,
      default: () => ({
        emailAlerts: true,
        complianceDigest: true,
        conflictNotification: true,
        securityAlerts: true,
      }),
    },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, isActive: 1, isSuspended: 1 });
UserSchema.index({ companyId: 1 });
UserSchema.index({ firmId: 1 });
UserSchema.index({ candidateId: 1 });

export const UserModel = mongoose.model<IUser>('User', UserSchema);
