import mongoose, { Schema, Document } from 'mongoose';

export type ConsentStatus = 'ACTIVE' | 'WITHDRAWN';
export type DataRequestType = 'ACCESS' | 'CORRECTION' | 'ERASURE' | 'WITHDRAW_CONSENT';
export type DataRequestStatus = 'PENDING' | 'FULFILLED' | 'REJECTED';
export type BreachStatus = 'RECORDED' | 'REPORTED_TO_DPB' | 'RESOLVED';
export type BreachSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IConsentRecord extends Document {
  candidateId: string;
  firmId?: string;
  purpose: string;
  unbundledConsentFlags: {
    lateralRepresentation: boolean;
    conflictReview: boolean;
    portabilityVerification: boolean;
  };
  status: ConsentStatus;
  grantedAt: Date;
  withdrawnAt?: Date;
  retentionExpiryDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDataRequest extends Document {
  candidateId: string;
  requestType: DataRequestType;
  status: DataRequestStatus;
  deadlineAt: Date;
  requestedAt: Date;
  resolvedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBreachIncident extends Document {
  incidentRef: string;
  title: string;
  detectedAt: Date;
  deadline72h: Date;
  status: BreachStatus;
  affectedPrincipalsCount: number;
  severity: BreachSeverity;
  description: string;
  reportedToDPBAt?: Date;
  remediationSummary?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IErasureReceipt extends Document {
  receiptId: string;
  candidateRef: string;
  erasedAt: Date;
  erasedCategories: string[];
  retainedAuditSummary: string;
  cryptographicProof: string;
  createdAt: Date;
  updatedAt: Date;
}

const ConsentRecordSchema = new Schema<IConsentRecord>(
  {
    candidateId: { type: String, required: true, index: true },
    firmId: { type: String, index: true },
    purpose: { type: String, required: true },
    unbundledConsentFlags: {
      lateralRepresentation: { type: Boolean, default: true },
      conflictReview: { type: Boolean, default: true },
      portabilityVerification: { type: Boolean, default: true },
    },
    status: { type: String, enum: ['ACTIVE', 'WITHDRAWN'], default: 'ACTIVE', index: true },
    grantedAt: { type: Date, default: Date.now },
    withdrawnAt: { type: Date },
    retentionExpiryDate: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

const DataRequestSchema = new Schema<IDataRequest>(
  {
    candidateId: { type: String, required: true, index: true },
    requestType: {
      type: String,
      enum: ['ACCESS', 'CORRECTION', 'ERASURE', 'WITHDRAW_CONSENT'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'FULFILLED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    deadlineAt: { type: Date, required: true },
    requestedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

const BreachIncidentSchema = new Schema<IBreachIncident>(
  {
    incidentRef: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    detectedAt: { type: Date, default: Date.now },
    deadline72h: { type: Date, required: true },
    status: {
      type: String,
      enum: ['RECORDED', 'REPORTED_TO_DPB', 'RESOLVED'],
      default: 'RECORDED',
      index: true,
    },
    affectedPrincipalsCount: { type: Number, default: 0 },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    description: { type: String, required: true },
    reportedToDPBAt: { type: Date },
    remediationSummary: { type: String },
  },
  { timestamps: true }
);

const ErasureReceiptSchema = new Schema<IErasureReceipt>(
  {
    receiptId: { type: String, required: true, unique: true },
    candidateRef: { type: String, required: true, index: true },
    erasedAt: { type: Date, default: Date.now },
    erasedCategories: [{ type: String }],
    retainedAuditSummary: { type: String, required: true },
    cryptographicProof: { type: String, required: true },
  },
  { timestamps: true }
);

export const ConsentRecordModel = mongoose.model<IConsentRecord>('ConsentRecord', ConsentRecordSchema);
export const DataRequestModel = mongoose.model<IDataRequest>('DataRequest', DataRequestSchema);
export const BreachIncidentModel = mongoose.model<IBreachIncident>('BreachIncident', BreachIncidentSchema);
export const ErasureReceiptModel = mongoose.model<IErasureReceipt>('ErasureReceipt', ErasureReceiptSchema);
