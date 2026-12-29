import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../src/models/company.model.js';
import { TrustedDeviceModel } from '../src/models/trustedDevice.model.js';
import { EmailOtpChallengeModel } from '../src/models/emailOtp.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { hashPasswordSync } from '../src/utils/crypto.js';
import { createSessionToken } from '../src/utils/token.js';

describe('POST /api/v1/auth/delete-account (Phase 7.2.1 Security & Release Gate)', () => {
  let server: Server;
  let baseUrl = '';
  const createdUserIds: string[] = [];
  const createdCompanyIds: string[] = [];
  const createdAuditUserIds: string[] = [];
  const originalFeatureFlag = process.env.FEATURE_ACCOUNT_DELETION;

  async function createTestUser(overrides: Partial<{
    email: string;
    password: string;
    role: string;
    fullName: string;
    phone: string;
    deletedAt: Date | null;
    deletionStatus: 'NONE' | 'COMPLETED';
  }> = {}) {
    const email = overrides.email ?? `del-test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.local`;
    const password = overrides.password ?? 'StrongPass123!';
    const role = overrides.role ?? 'CUSTOMER';
    const user = await UserModel.create({
      email,
      passwordHash: hashPasswordSync(password),
      fullName: overrides.fullName ?? 'Deletion Test User',
      role,
      phone: overrides.phone ?? '+919999900001',
      location: 'Mumbai',
      bio: 'Test bio for PII check',
      isActive: true,
      tokenVersion: 0,
      ...(overrides.deletedAt !== undefined ? { deletedAt: overrides.deletedAt } : {}),
      ...(overrides.deletionStatus !== undefined ? { deletionStatus: overrides.deletionStatus } : {}),
    });
    const id = String(user._id);
    createdUserIds.push(id);
    createdAuditUserIds.push(id);
    const token = createSessionToken({
      id,
      email,
      role,
      fullName: user.fullName,
      tokenVersion: 0,
    });
    return { user, id, email, password, token };
  }

  beforeAll(async () => {
    if (env.isProduction || env.MONGODB_URI.includes('mongodb+srv://')) {
      throw new Error('REFUSING to run destructive account deletion tests against non-isolated/production DB.');
    }
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;
  });

  beforeEach(() => {
    delete process.env.FEATURE_ACCOUNT_DELETION;
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    if (originalFeatureFlag !== undefined) {
      process.env.FEATURE_ACCOUNT_DELETION = originalFeatureFlag;
    } else {
      delete process.env.FEATURE_ACCOUNT_DELETION;
    }
    if (createdCompanyIds.length > 0) {
      const cIds = createdCompanyIds.map((id) => new mongoose.Types.ObjectId(id));
      await CompanyMembershipModel.deleteMany({ companyId: { $in: cIds } });
      await CompanyModel.deleteMany({ _id: { $in: cIds } });
    }
    if (createdUserIds.length > 0) {
      const uIds = createdUserIds.map((id) => new mongoose.Types.ObjectId(id));
      await TrustedDeviceModel.deleteMany({ userId: { $in: createdUserIds } });
      await EmailOtpChallengeModel.deleteMany({ userId: { $in: createdUserIds } });
      await UserModel.deleteMany({ _id: { $in: uIds } });
    }
    if (createdAuditUserIds.length > 0) {
      await AuditLogModel.deleteMany({
        userId: { $in: createdAuditUserIds },
        action: 'USER_ACCOUNT_DELETED',
      });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('fails closed with 503 FEATURE_DISABLED when FEATURE_ACCOUNT_DELETION=false', async () => {
    process.env.FEATURE_ACCOUNT_DELETION = 'false';
    const { token, id, password } = await createTestUser();

    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password, confirmation: 'DELETE' }),
    });
    const body = (await res.json()) as { error?: { code?: string } };
    expect(res.status).toBe(503);
    expect(body.error?.code).toBe('FEATURE_DISABLED');

    const dbUser = await UserModel.findById(id).lean();
    expect(dbUser?.isActive).toBe(true);
    expect(dbUser?.deletedAt).toBeUndefined();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'AnyPassword1!', confirmation: 'DELETE' }),
    });
    expect(res.status).toBe(401);
  });

  it('rejects missing DELETE confirmation with 400', async () => {
    const { token, password } = await createTestUser();
    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password, confirmation: 'delete' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects invalid password with 401', async () => {
    const { token, id } = await createTestUser();
    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password: 'WrongPassword!', confirmation: 'DELETE' }),
    });
    expect(res.status).toBe(401);
    expect((await UserModel.findById(id).lean())?.isActive).toBe(true);
  });

  it('ignores spoofed userId in request body (cannot delete another user)', async () => {
    const victim = await createTestUser();
    const actor = await createTestUser();

    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${actor.token}` },
      body: JSON.stringify({
        userId: victim.id,
        password: actor.password,
        confirmation: 'DELETE',
      }),
    });
    expect(res.status).toBe(200);
    expect((await UserModel.findById(victim.id).lean())?.isActive).toBe(true);
    expect((await UserModel.findById(actor.id).lean())?.deletionStatus).toBe('COMPLETED');
  });

  it('blocks SUPER_ADMIN and PLATFORM_ADMIN self-deletion with 403', async () => {
    for (const role of ['SUPER_ADMIN', 'PLATFORM_ADMIN'] as const) {
      const { token, password, id } = await createTestUser({ role });
      const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password, confirmation: 'DELETE' }),
      });
      expect(res.status).toBe(403);
      expect((await UserModel.findById(id).lean())?.isActive).toBe(true);
    }
  });

  it('blocks deletion for active CompanyModel owner with 409 SOLE_COMPANY_OWNER', async () => {
    const owner = await createTestUser({ role: 'PROVIDER_ADMIN' });
    const company = await CompanyModel.create({
      name: 'Owner Guard Law LLP',
      slug: `owner-guard-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Mumbai',
      contactEmail: owner.email,
      authorizedRepresentative: { name: owner.user.fullName, title: 'Partner', email: owner.email },
      ownerId: owner.user._id,
      isActive: true,
    });
    createdCompanyIds.push(String(company._id));

    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner.token}` },
      body: JSON.stringify({ password: owner.password, confirmation: 'DELETE' }),
    });
    const body = (await res.json()) as { error?: { code?: string } };
    expect(res.status).toBe(409);
    expect(body.error?.code).toBe('SOLE_COMPANY_OWNER');
    expect((await UserModel.findById(owner.id).lean())?.isActive).toBe(true);
  });

  it('blocks deletion for sole active CompanyMembership OWNER even if not CompanyModel.ownerId', async () => {
    const primaryOwner = await createTestUser({ role: 'PROVIDER_ADMIN' });
    const membershipOwner = await createTestUser({ role: 'PROVIDER_ADMIN' });
    const company = await CompanyModel.create({
      name: 'Membership Guard LLP',
      slug: `mem-guard-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Delhi',
      contactEmail: primaryOwner.email,
      authorizedRepresentative: { name: 'Primary', title: 'Partner', email: primaryOwner.email },
      ownerId: primaryOwner.user._id,
      isActive: true,
    });
    createdCompanyIds.push(String(company._id));

    await CompanyMembershipModel.create({
      companyId: company._id,
      userId: membershipOwner.user._id,
      role: 'OWNER',
      status: 'ACTIVE',
    });

    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${membershipOwner.token}` },
      body: JSON.stringify({ password: membershipOwner.password, confirmation: 'DELETE' }),
    });
    const body = (await res.json()) as { error?: { code?: string } };
    expect(res.status).toBe(409);
    expect(body.error?.code).toBe('SOLE_COMPANY_OWNER');
  });

  it('enforces rate limiting after 5 attempts with 429 RATE_LIMITED', async () => {
    const { token } = await createTestUser();
    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password: 'WrongPassword!', confirmation: 'DELETE' }),
      });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });

  it('deletes eligible account with null deletedAt, revokes JWT/trusted devices/OTP, blocks login, and writes audit log', async () => {
    const { user, id, email, password, token } = await createTestUser({ deletedAt: null });

    await TrustedDeviceModel.create({
      userId: id,
      tokenHash: `hash-${Date.now()}-${Math.random()}`,
      deviceName: 'Test Browser',
      verifiedAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    await EmailOtpChallengeModel.create({
      userId: id,
      email,
      role: user.role,
      fullName: user.fullName,
      otpHash: 'otp-hash-test',
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + 600_000),
    });

    // Warm auth cache via /me
    const warmMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(warmMe.status).toBe(200);

    // Execute deletion
    const delRes = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password, confirmation: 'DELETE' }),
    });
    const delBody = (await delRes.json()) as {
      success: boolean;
      data?: { deleted: boolean; deletionStatus: string; auditRecorded: boolean };
    };
    expect(delRes.status).toBe(200);
    expect(delBody.success).toBe(true);
    expect(delBody.data?.deleted).toBe(true);
    expect(delBody.data?.deletionStatus).toBe('COMPLETED');
    expect(delBody.data?.auditRecorded).toBe(true);

    // Verify User anonymization & preservation of _id
    const after = await UserModel.findById(id).lean();
    expect(after?.isActive).toBe(false);
    expect(after?.isSuspended).toBe(true);
    expect(after?.deletionStatus).toBe('COMPLETED');
    expect(after?.deletedAt).toBeTruthy();
    expect(after?.fullName).toBe('Deleted User');
    expect(after?.email).toMatch(/^deleted_.*@deleted\.invalid$/);
    expect(after?.phone).toBeUndefined();
    expect(after?.location).toBeUndefined();
    expect(after?.bio).toBeUndefined();
    expect(after?.tokenVersion).toBe(1);

    // Previously issued JWT rejected immediately
    const oldMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect([401, 403]).toContain(oldMe.status);

    // Login rejected after deletion
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    expect([401, 403]).toContain(loginRes.status);

    // Trusted devices revoked
    const activeTrusted = await TrustedDeviceModel.countDocuments({
      userId: id,
      revokedAt: { $exists: false },
    });
    expect(activeTrusted).toBe(0);

    // OTP challenges invalidated
    const activeOtp = await EmailOtpChallengeModel.countDocuments({
      userId: id,
      consumedAt: { $exists: false },
    });
    expect(activeOtp).toBe(0);

    // Audit log recorded with anonymized email
    const audit = await AuditLogModel.findOne({
      userId: id,
      action: 'USER_ACCOUNT_DELETED',
    }).lean();
    expect(audit).toBeTruthy();
    expect(audit?.userEmail).toMatch(/^deleted_.*@deleted\.invalid$/);
  });

  it('prevents concurrent double-deletion (only one 200, second 409)', async () => {
    const { token, password } = await createTestUser();
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/delete-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password, confirmation: 'DELETE' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/delete-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password, confirmation: 'DELETE' }),
      }),
    ]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses[0]).toBe(200);
    expect([401, 403, 409]).toContain(statuses[1]);
  });

  it('returns 200 with cleanupWarnings instead of 500 when post-commit audit write fails', async () => {
    const { token, password, id } = await createTestUser();
    vi.spyOn(AuditLogModel, 'createAuditEntry').mockRejectedValueOnce(new Error('Simulated audit failure'));

    const res = await fetch(`${baseUrl}/api/v1/auth/delete-account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password, confirmation: 'DELETE' }),
    });
    const body = (await res.json()) as {
      success: boolean;
      data?: { auditRecorded: boolean; cleanupWarnings?: string[] };
    };
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data?.auditRecorded).toBe(false);
    expect(body.data?.cleanupWarnings).toContain('audit_log_write_failed');
    expect((await UserModel.findById(id).lean())?.deletionStatus).toBe('COMPLETED');
  });

  it('preserves existing login/me authentication regression for non-deleted users', async () => {
    const { email, password } = await createTestUser();
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    expect(loginRes.status).toBe(200);
  });
});
