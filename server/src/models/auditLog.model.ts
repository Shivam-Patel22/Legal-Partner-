import mongoose, { Schema, Document, Model } from 'mongoose';
import crypto from 'node:crypto';

export type AuditStatus = 'SUCCESS' | 'FAILURE' | 'WARNING';

export interface IAuditLog extends Document {
  timestamp: Date;
  userId: string;
  userEmail: string;
  userRole: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  status: AuditStatus;
  ipAddress?: string;
  userAgent?: string;
  previousHash: string;
  hash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAuditDiscrepancy {
  recordId: string;
  index: number;
  action?: string;
  resource?: string;
  reason: string;
  expectedHash?: string;
  actualHash?: string;
}

export interface IAuditVerificationResult {
  valid: boolean;
  totalChecked: number;
  merkleRoot: string;
  treeDepth: number;
  chainState: 'CRYPTO_UNBROKEN' | 'INTEGRITY_VIOLATION_DETECTED';
  brokenAt?: string;
  discrepancies: IAuditDiscrepancy[];
  verifiedAt: string;
  algorithm: string;
}

interface IAuditLogModel extends Model<IAuditLog> {
  createAuditEntry(data: {
    userId: string;
    userEmail: string;
    userRole: string;
    action: string;
    resource: string;
    resourceId?: string;
    details?: Record<string, unknown>;
    status?: AuditStatus;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<IAuditLog>;
  verifyIntegrity(): Promise<IAuditVerificationResult>;
}

const AuditLogSchema = new Schema<IAuditLog, IAuditLogModel>(
  {
    timestamp: { type: Date, default: Date.now, required: true },
    userId: { type: String, required: true, index: true },
    userEmail: { type: String, required: true },
    userRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    resource: { type: String, required: true, index: true },
    resourceId: { type: String },
    details: { type: Schema.Types.Mixed },
    status: { type: String, enum: ['SUCCESS', 'FAILURE', 'WARNING'], default: 'SUCCESS', required: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    previousHash: { type: String, required: true },
    hash: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

export {
  calculateHash,
  computeMerkleRoot,
  verifyAuditEntriesIntegrity,
  IAuditEntryLike,
} from '../utils/auditIntegrity.js';

import {
  calculateHash,
  verifyAuditEntriesIntegrity,
} from '../utils/auditIntegrity.js';

let chainLock: Promise<void> = Promise.resolve();

AuditLogSchema.statics.createAuditEntry = async function (data: {
  userId: string;
  userEmail: string;
  userRole: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  status?: AuditStatus;
  ipAddress?: string;
  userAgent?: string;
}): Promise<IAuditLog> {
  return new Promise((resolve, reject) => {
    chainLock = chainLock
      .then(async () => {
        const latest = await this.findOne().sort({ createdAt: -1, _id: -1 });
        const previousHash = latest ? latest.hash : '0000000000000000000000000000000000000000000000000000000000000000';
        const timestamp = new Date();

        const hash = calculateHash(
          previousHash,
          {
            userId: data.userId,
            userEmail: data.userEmail,
            action: data.action,
            resource: data.resource,
            resourceId: data.resourceId,
            status: data.status || 'SUCCESS',
            details: data.details,
          },
          timestamp
        );

        const entry = await this.create({
          ...data,
          timestamp,
          status: data.status || 'SUCCESS',
          previousHash,
          hash,
        });

        resolve(entry);
      })
      .catch(reject);
  });
};

AuditLogSchema.statics.verifyIntegrity = async function (): Promise<IAuditVerificationResult> {
  const logs = await this.find().sort({ createdAt: 1 });
  return verifyAuditEntriesIntegrity(logs);
};

export const AuditLogModel = mongoose.model<IAuditLog, IAuditLogModel>('AuditLog', AuditLogSchema);
