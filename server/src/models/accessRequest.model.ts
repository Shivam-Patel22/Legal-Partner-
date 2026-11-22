import mongoose, { Schema, Document } from 'mongoose';
import { UserRole } from './user.model.js';

export type AccessRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export const REQUESTABLE_ROLES: UserRole[] = [
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'RESEARCH_ANALYST',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
  'CANDIDATE',
  'COMPLIANCE_OFFICER',
];

export const POSITION_LABEL_MAP: Record<string, UserRole> = {
  'Recruiter': 'RECRUITER',
  'Senior Consultant': 'SENIOR_CONSULTANT',
  'Consultant': 'CONSULTANT',
  'Research Analyst': 'RESEARCH_ANALYST',
  'Account Manager': 'ACCOUNT_MANAGER',
  'Firm Hiring Committee Member': 'FIRM_USER',
  'Candidate': 'CANDIDATE',
  'Compliance and Ethics Officer': 'COMPLIANCE_OFFICER',
};

export interface IAccessRequest extends Document {
  fullName: string;
  position: string;
  requestedRole: UserRole;
  phone: string;
  email: string;
  passwordHash: string;
  status: AccessRequestStatus;
  submittedAt: Date;
  reviewedBy?: string;
  reviewedByRole?: string;
  reviewedAt?: Date;
  assignedRole?: string;
  assignedFirmId?: mongoose.Types.ObjectId;
  assignedCandidateId?: string;
  reviewNote?: string;
  rejectionReason?: string;
  createdUserId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AccessRequestSchema = new Schema<IAccessRequest>(
  {
    fullName: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    requestedRole: {
      type: String,
      required: true,
      enum: REQUESTABLE_ROLES,
    },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    submittedAt: { type: Date, default: Date.now, index: true },
    reviewedBy: { type: String, trim: true },
    reviewedByRole: { type: String, trim: true },
    reviewedAt: { type: Date },
    assignedRole: { type: String, trim: true },
    assignedFirmId: { type: Schema.Types.ObjectId, ref: 'Firm' },
    assignedCandidateId: { type: String, trim: true },
    reviewNote: { type: String, trim: true },
    rejectionReason: { type: String, trim: true },
    createdUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete (ret as Record<string, unknown>).passwordHash;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete (ret as Record<string, unknown>).passwordHash;
        return ret;
      },
    },
  }
);

export const AccessRequestModel = mongoose.model<IAccessRequest>('AccessRequest', AccessRequestSchema);
