import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ConsentRecordModel } from '../models/dpdp.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export async function runRetentionSweep(): Promise<{
  scanned: number;
  expiredCount: number;
  completedAt: Date;
}> {
  const isDirectRun = !mongoose.connection.readyState;
  if (isDirectRun) {
    await mongoose.connect(env.MONGODB_URI);
  }

  const now = new Date();
  const expiredConsents = await ConsentRecordModel.find({
    status: 'ACTIVE',
    retentionExpiryDate: { $lte: now },
  });

  let expiredCount = 0;
  for (const consent of expiredConsents) {
    consent.status = 'WITHDRAWN';
    consent.withdrawnAt = now;
    await consent.save();
    expiredCount++;
  }

  try {
    await AuditLogModel.createAuditEntry({
      userId: 'system_retention_sweep',
      userEmail: 'system@legalpartner.local',
      userRole: 'COMPLIANCE_OFFICER',
      action: 'DPDP_RETENTION_SWEEP_EXECUTED',
      resource: 'CONSENT_LEDGER',
      details: {
        scannedCount: expiredConsents.length,
        expiredCount,
        sweepDate: now.toISOString(),
      },
      status: 'SUCCESS',
    });
  } catch {
    // Ignore background audit fail in sweep
  }

  if (isDirectRun) {
    await mongoose.disconnect();
  }

  return {
    scanned: expiredConsents.length,
    expiredCount,
    completedAt: now,
  };
}

if (process.argv[1]?.endsWith('retentionSweep.ts')) {
  runRetentionSweep()
    .then((res) => {
      // eslint-disable-next-line no-console
      console.log(`Retention sweep completed: Scanned ${res.scanned}, Expired ${res.expiredCount}`);
      process.exit(0);
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('Retention sweep failed:', err);
      process.exit(1);
    });
}
