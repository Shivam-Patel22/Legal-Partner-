import mongoose, { Schema, Document } from 'mongoose';

export type ConsentStatus =
  | 'ACTIVE'
  | 'WITHDRAWN'
  | 'REQUESTED'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ESCALATED'
  | 'EXECUTED_SEALED';

export interface IConsentAuditEntry {
  action: string;
  performedBy: string;
  performedByRole: string;
  timestamp: Date;
  notes?: string;
  hash: string;
}

export type DataRequestType = 'ACCESS' | 'CORRECTION' | 'ERASURE' | 'WITHDRAW_CONSENT';
export type DataRequestStatus = 'PENDING' | 'FULFILLED' | 'REJECTED';
export type BreachStatus = 'RECORDED' | 'REPORTED_TO_DPB' | 'RESOLVED';
export type BreachSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IConsentRecord extends Document {
  candidateId?: string;
  candidateRef: string;
  referenceCode: string;
  firmId?: string;
  targetFirm: string;
  targetFirmTier?: string;
  stage: string;
  purpose: string;
  unbundledConsentFlags?: {
    lateralRepresentation: boolean;
    conflictReview: boolean;
    portabilityVerification: boolean;
  };
  status: ConsentStatus;
  grantedAt?: Date;
  withdrawnAt?: Date;
  retentionExpiryDate?: Date;
  ndaId?: mongoose.Types.ObjectId;
  ndaRef?: string;
  signatureMethod: string;
  signedAt?: Date;
  expiresAt?: Date;
  recordHash: string;
  previousHash: string;
  auditEntries: IConsentAuditEntry[];
  metadata?: Record<string, unknown>;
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
    candidateId: {
      type: String,
      index: true,
      default: function (this: IConsentRecord) {
        return this.candidateRef || 'unknown_candidate';
      },
    },
    candidateRef: {
      type: String,
      uppercase: true,
      trim: true,
      index: true,
      default: function (this: IConsentRecord) {
        return this.candidateId || 'REF-GEN';
      },
    },
    referenceCode: {
      type: String,
      uppercase: true,
      trim: true,
      index: true,
      default: function () {
        return `AUTH-${Date.now().toString().slice(-6)}`;
      },
    },
    firmId: { type: String, index: true },
    targetFirm: { type: String, trim: true, default: 'General Legal Partner Exchange' },
    targetFirmTier: { type: String, trim: true, default: 'AmLaw / Magic Circle' },
    stage: { type: String, default: 'Staged Anonymized Disclosure' },
    purpose: { type: String, required: true },
    unbundledConsentFlags: {
      lateralRepresentation: { type: Boolean, default: true },
      conflictReview: { type: Boolean, default: true },
      portabilityVerification: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: [
        'ACTIVE',
        'WITHDRAWN',
        'REQUESTED',
        'PENDING_REVIEW',
        'APPROVED',
        'REJECTED',
        'ESCALATED',
        'EXECUTED_SEALED',
      ],
      default: 'PENDING_REVIEW',
      index: true,
    },
    grantedAt: { type: Date, default: Date.now },
    withdrawnAt: { type: Date },
    retentionExpiryDate: { type: Date, index: true },
    ndaId: { type: Schema.Types.ObjectId, ref: 'NdaRecord' },
    ndaRef: { type: String, trim: true },
    signatureMethod: { type: String, default: 'DocuSign Qualified Electronic Signature (QES)' },
    signedAt: { type: Date },
    expiresAt: { type: Date },
    recordHash: { type: String, default: 'genesis' },
    previousHash: { type: String, default: '0000000000000000000000000000000000000000000000000000000000000000' },
    auditEntries: {
      type: [
        {
          action: { type: String, required: true },
          performedBy: { type: String, required: true },
          performedByRole: { type: String, required: true },
          timestamp: { type: Date, default: Date.now },
          notes: { type: String },
          hash: { type: String, required: true },
        },
      ],
      default: () => [],
    },
    metadata: { type: Schema.Types.Mixed },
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
