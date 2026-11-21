import mongoose, { Schema, Document } from 'mongoose';
import crypto from 'node:crypto';
import {
  ConsentRecordModel,
  IConsentRecord,
  IConsentAuditEntry,
  ConsentStatus,
} from './dpdp.model.js';

export { ConsentRecordModel, IConsentRecord, IConsentAuditEntry, ConsentStatus };

export type NdaStatus =
  | 'PENDING'
  | 'SIGNED'
  | 'EXECUTED'
  | 'EXPIRED'
  | 'TERMINATED';

export interface INdaRecord extends Document {
  referenceCode: string;
  candidateRef: string;
  candidateId?: mongoose.Types.ObjectId;
  mandateId?: string;
  mandateRef?: string;
  firmName: string;
  firmTier?: string;
  type: string;
  status: NdaStatus;
  signedAt?: Date;
  executedAt?: Date;
  expiresAt?: Date;
  documentHash: string;
  previousHash: string;
  governingLaw: string;
  auditEntries: IConsentAuditEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export function computeConsentHash(data: {
  referenceCode: string;
  candidateRef: string;
  targetFirm: string;
  stage: string;
  status: string;
  previousHash: string;
  timestamp: string;
}): string {
  const payload = JSON.stringify({
    referenceCode: data.referenceCode,
    candidateRef: data.candidateRef,
    targetFirm: data.targetFirm,
    stage: data.stage,
    status: data.status,
    previousHash: data.previousHash,
    timestamp: data.timestamp,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export function computeNdaHash(data: {
  referenceCode: string;
  candidateRef: string;
  firmName: string;
  type: string;
  status: string;
  previousHash: string;
  timestamp: string;
}): string {
  const payload = JSON.stringify({
    referenceCode: data.referenceCode,
    candidateRef: data.candidateRef,
    firmName: data.firmName,
    type: data.type,
    status: data.status,
    previousHash: data.previousHash,
    timestamp: data.timestamp,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

const NdaRecordSchema = new Schema<INdaRecord>(
  {
    referenceCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    candidateRef: { type: String, required: true, uppercase: true, trim: true, index: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User' },
    mandateId: { type: String, trim: true },
    mandateRef: { type: String, trim: true },
    firmName: { type: String, required: true, trim: true },
    firmTier: { type: String, trim: true, default: 'Magic Circle (City)' },
    type: { type: String, required: true, default: 'Bilateral Institutional Lateral NDA' },
    status: {
      type: String,
      required: true,
      enum: ['PENDING', 'SIGNED', 'EXECUTED', 'EXPIRED', 'TERMINATED'],
      default: 'PENDING',
      index: true,
    },
    signedAt: { type: Date },
    executedAt: { type: Date },
    expiresAt: { type: Date },
    documentHash: { type: String, required: true },
    previousHash: { type: String, default: '0000000000000000000000000000000000000000000000000000000000000000' },
    governingLaw: { type: String, default: 'England and Wales (SRA Compliant)' },
    auditEntries: [
      {
        action: { type: String, required: true },
        performedBy: { type: String, required: true },
        performedByRole: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        notes: { type: String },
        hash: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

export const NdaRecordModel = mongoose.model<INdaRecord>('NdaRecord', NdaRecordSchema);
