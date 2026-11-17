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
  verifyIntegrity(): Promise<{ valid: boolean; totalChecked: number; brokenAt?: string }>;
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

function calculateHash(previousHash: string, data: Record<string, unknown>, timestamp: Date): string {
  const payload = JSON.stringify({
    previousHash,
    data,
    timestamp: timestamp.toISOString(),
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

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
  const latest = await this.findOne().sort({ createdAt: -1 });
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

  return this.create({
    ...data,
    timestamp,
    status: data.status || 'SUCCESS',
    previousHash,
    hash,
  });
};

AuditLogSchema.statics.verifyIntegrity = async function (): Promise<{
  valid: boolean;
  totalChecked: number;
  brokenAt?: string;
}> {
  const logs = await this.find().sort({ createdAt: 1 });
  if (logs.length === 0) {
    return { valid: true, totalChecked: 0 };
  }

  let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
  for (let i = 0; i < logs.length; i++) {
    const entry = logs[i];
    if (entry.previousHash !== prevHash) {
      return { valid: false, totalChecked: i, brokenAt: entry._id.toString() };
    }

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
      entry.timestamp
    );

    if (computed !== entry.hash) {
      return { valid: false, totalChecked: i, brokenAt: entry._id.toString() };
    }
    prevHash = entry.hash;
  }

  return { valid: true, totalChecked: logs.length };
};

export const AuditLogModel = mongoose.model<IAuditLog, IAuditLogModel>('AuditLog', AuditLogSchema);
