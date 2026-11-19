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

export function calculateHash(previousHash: string, data: Record<string, unknown>, timestamp: Date): string {
  const payload = JSON.stringify({
    previousHash,
    data,
    timestamp: timestamp.toISOString(),
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export function computeMerkleRoot(hashes: string[]): { root: string; depth: number } {
  if (hashes.length === 0) {
    return {
      root: '0000000000000000000000000000000000000000000000000000000000000000',
      depth: 0,
    };
  }

  let currentLevel = [...hashes];
  let depth = 0;

  while (currentLevel.length > 1) {
    depth++;
    const nextLevel: string[] = [];
    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      const right = i + 1 < currentLevel.length ? currentLevel[i + 1] : left;
      const combined = crypto
        .createHash('sha256')
        .update(left + right)
        .digest('hex');
      nextLevel.push(combined);
    }
    currentLevel = nextLevel;
  }

  return {
    root: currentLevel[0],
    depth,
  };
}

export interface IAuditEntryLike {
  _id?: unknown;
  id?: string;
  timestamp: Date | string;
  userId: string;
  userEmail: string;
  userRole?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  status: AuditStatus;
  previousHash: string;
  hash: string;
}

export function verifyAuditEntriesIntegrity(logs: Array<IAuditLog | IAuditEntryLike>): IAuditVerificationResult {
  const verifiedAt = new Date().toISOString();
  const algorithm = 'SHA-256 Merkle Hash Chaining (FIPS 180-4)';

  if (!logs || logs.length === 0) {
    return {
      valid: true,
      totalChecked: 0,
      merkleRoot: '0000000000000000000000000000000000000000000000000000000000000000',
      treeDepth: 0,
      chainState: 'CRYPTO_UNBROKEN',
      discrepancies: [],
      verifiedAt,
      algorithm,
    };
  }

  let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
  const leafHashes: string[] = [];
  const discrepancies: IAuditDiscrepancy[] = [];

  for (let i = 0; i < logs.length; i++) {
    const entry = logs[i];
    leafHashes.push(entry.hash);

    // 1. Verify previous hash chaining link
    if (entry.previousHash !== prevHash) {
      discrepancies.push({
        recordId: (entry._id ? entry._id.toString() : entry.id) || `entry_${i}`,
        index: i,
        action: entry.action,
        resource: entry.resource,
        reason: `Cryptographic link broken: expected previousHash '${prevHash.slice(0, 16)}...', got '${entry.previousHash?.slice(0, 16)}...'`,
        expectedHash: prevHash,
        actualHash: entry.previousHash,
      });
    }

    // 2. Canonical recalculation of the record's payload SHA-256 hash
    const entryDate = entry.timestamp instanceof Date ? entry.timestamp : new Date(entry.timestamp);
    const computed = calculateHash(
      entry.previousHash,
      {
        userId: entry.userId,
        userEmail: entry.userEmail,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId,
        status: entry.status,
        details: entry.details,
      },
      entryDate
    );

    if (computed !== entry.hash) {
      discrepancies.push({
        recordId: (entry._id ? entry._id.toString() : entry.id) || `entry_${i}`,
        index: i,
        action: entry.action,
        resource: entry.resource,
        reason: `Record content tampering detected: computed SHA-256 '${computed.slice(0, 16)}...' does not match stored hash '${entry.hash?.slice(0, 16)}...'`,
        expectedHash: computed,
        actualHash: entry.hash,
      });
    }

    prevHash = entry.hash;
  }

  const { root: merkleRoot, depth: treeDepth } = computeMerkleRoot(leafHashes);
  const isValid = discrepancies.length === 0;

  return {
    valid: isValid,
    totalChecked: logs.length,
    merkleRoot,
    treeDepth,
    chainState: isValid ? 'CRYPTO_UNBROKEN' : 'INTEGRITY_VIOLATION_DETECTED',
    brokenAt: discrepancies.length > 0 ? discrepancies[0].recordId : undefined,
    discrepancies,
    verifiedAt,
    algorithm,
  };
}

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
