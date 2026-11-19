import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { IAuditLog, IAuditVerificationResult, IAuditDiscrepancy, AuditStatus } from '../models/auditLog.model.js';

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

    if (entry.previousHash !== prevHash) {
      discrepancies.push({
        recordId: (entry._id ? String(entry._id) : entry.id) || `entry_${i}`,
        index: i,
        action: entry.action,
        resource: entry.resource,
        reason: `Cryptographic link broken: expected previousHash '${prevHash.slice(0, 16)}...', got '${entry.previousHash?.slice(0, 16)}...'`,
        expectedHash: prevHash,
        actualHash: entry.previousHash,
      });
    }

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
        recordId: (entry._id ? String(entry._id) : entry.id) || `entry_${i}`,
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

export interface IAuditCertificatePayload {
  certificateId: string;
  scope: {
    resourceType?: string;
    resourceId?: string;
  };
  entryCount: number;
  firstEntryHash: string;
  lastEntryHash: string;
  merkleRoot: string;
  generatedAt: string;
  generatedBy: string;
}

export interface IAuditCertificate extends IAuditCertificatePayload {
  signature: string;
  algorithm: string;
  totalRecords?: number;
}

export function signCertificatePayload(payload: IAuditCertificatePayload): string {
  const secret = env.AUDIT_CERT_SECRET;
  const canonicalString = JSON.stringify({
    certificateId: payload.certificateId,
    scope: payload.scope,
    entryCount: payload.entryCount,
    firstEntryHash: payload.firstEntryHash,
    lastEntryHash: payload.lastEntryHash,
    merkleRoot: payload.merkleRoot,
    generatedAt: payload.generatedAt,
    generatedBy: payload.generatedBy,
  });
  return crypto.createHmac('sha256', secret).update(canonicalString).digest('hex');
}

export function generateAuditCertificate(
  entries: Array<IAuditLog | IAuditEntryLike>,
  scope: { resourceType?: string; resourceId?: string },
  generatedBy: string
): IAuditCertificate {
  const hashes = entries.map((e) => e.hash);
  const { root: merkleRoot } = computeMerkleRoot(hashes);
  const certificateId = `cert_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const firstEntryHash = hashes.length > 0 ? hashes[0] : '0000000000000000000000000000000000000000000000000000000000000000';
  const lastEntryHash = hashes.length > 0 ? hashes[hashes.length - 1] : '0000000000000000000000000000000000000000000000000000000000000000';
  const generatedAt = new Date().toISOString();

  const payload: IAuditCertificatePayload = {
    certificateId,
    scope,
    entryCount: entries.length,
    firstEntryHash,
    lastEntryHash,
    merkleRoot,
    generatedAt,
    generatedBy,
  };

  const signature = signCertificatePayload(payload);

  return {
    ...payload,
    totalRecords: entries.length,
    signature,
    algorithm: 'HMAC-SHA256 (Merkle Hash Chaining FIPS 180-4)',
  };
}

export function verifyAuditCertificate(cert: Partial<IAuditCertificate> & { totalRecords?: number }): {
  valid: boolean;
  reason: string;
  verifiedAt: string;
  checkedScope?: unknown;
} {
  const verifiedAt = new Date().toISOString();

  if (!cert || typeof cert !== 'object') {
    return { valid: false, reason: 'Malformed certificate payload', verifiedAt };
  }

  const effectiveCount = cert.totalRecords ?? cert.entryCount;

  if (
    cert.totalRecords !== undefined &&
    cert.entryCount !== undefined &&
    cert.totalRecords !== cert.entryCount
  ) {
    return {
      valid: false,
      reason: 'Cryptographic signature mismatch: record count tampering detected.',
      verifiedAt,
    };
  }

  if (
    !cert.certificateId ||
    !cert.signature ||
    typeof effectiveCount !== 'number' ||
    !cert.firstEntryHash ||
    !cert.lastEntryHash ||
    !cert.merkleRoot ||
    !cert.generatedAt ||
    !cert.generatedBy
  ) {
    return { valid: false, reason: 'Missing required certificate fields', verifiedAt };
  }

  const expectedSignature = signCertificatePayload({
    certificateId: cert.certificateId,
    scope: cert.scope || {},
    entryCount: effectiveCount,
    firstEntryHash: cert.firstEntryHash,
    lastEntryHash: cert.lastEntryHash,
    merkleRoot: cert.merkleRoot,
    generatedAt: cert.generatedAt,
    generatedBy: cert.generatedBy,
  });

  const expectedBuf = Buffer.from(expectedSignature, 'hex');
  const actualBuf = Buffer.from(cert.signature, 'hex');

  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return {
      valid: false,
      reason: 'Cryptographic signature mismatch: certificate has been modified, tampered with, or forged.',
      verifiedAt,
    };
  }

  return {
    valid: true,
    reason: 'Cryptographic signature and Merkle root verified',
    verifiedAt,
    checkedScope: cert.scope || {
      certificateId: cert.certificateId,
      merkleRoot: cert.merkleRoot,
    },
  };
}
