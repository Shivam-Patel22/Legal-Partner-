import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import {
  SubscriptionTransactionModel,
  UserSubscriptionModel,
} from '../src/models/subscriptionPayment.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { getUserSubscription } from '../src/middleware/subscription.middleware.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Admin-controlled Service Provider account & subscription assignment', () => {
  const stamp = Date.now();
  const adminEmail = `admin-subtest-${stamp}@mylegalteam.cv`;
  const customerEmail = `cust-subtest-${stamp}@mylegalteam.cv`;
  const providerEmail = `prov-subtest-${stamp}@mylegalteam.cv`;

  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let customerToken = '';
  let createdProviderId = '';

  async function apiJson(path: string, init: RequestInit & { token?: string } = {}) {
    const { token, ...rest } = init;
    const res = await fetch(`${baseUrl}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(rest.headers || {}),
      },
    });
    const body = (await res.json()) as {
      success: boolean;
      data?: Record<string, unknown>;
      error?: { code: string; message: string };
    };
    return { status: res.status, body };
  }

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const pwdHash = await hashPassword('TestPass123!');

    const admin = await UserModel.create({
      fullName: 'Sub Test Admin',
      email: adminEmail,
      passwordHash: pwdHash,
      role: 'PLATFORM_ADMIN',
      isActive: true,
    });
    const customer = await UserModel.create({
      fullName: 'Sub Test Customer',
      email: customerEmail,
      passwordHash: pwdHash,
      role: 'CUSTOMER',
      isActive: true,
    });

    adminToken = createSessionToken({
      id: String(admin._id),
      email: admin.email,
      role: admin.role,
      fullName: admin.fullName,
      tokenVersion: 0,
    });
    customerToken = createSessionToken({
      id: String(customer._id),
      email: customer.email,
      role: customer.role,
      fullName: customer.fullName,
      tokenVersion: 0,
    });
  });

  afterAll(async () => {
    if (createdProviderId) {
      await UserSubscriptionModel.deleteMany({ userId: createdProviderId });
      await AuditLogModel.deleteMany({ resourceId: createdProviderId });
      await SubscriptionTransactionModel.deleteMany({ userId: createdProviderId });
      await UserModel.deleteOne({ _id: createdProviderId });
    }
    await UserModel.deleteMany({ email: { $in: [adminEmail, customerEmail, providerEmail] } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  });

  it('rejects non-admin callers from creating service provider accounts', async () => {
    const res = await apiJson('/api/v1/marketplace-admin/provider-accounts', {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        fullName: 'Unauthorized Provider',
        email: `unauth-${stamp}@mylegalteam.cv`,
        password: 'ValidPassword123',
        confirmPassword: 'ValidPassword123',
        planKey: 'professional',
        startDate: '2026-12-22',
        endDate: '2027-01-22',
      }),
    });
    expect(res.status).toBe(403);
  });

  it('rejects attempts to create non-PROVIDER roles via this endpoint', async () => {
    const res = await apiJson('/api/v1/marketplace-admin/provider-accounts', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        fullName: 'Evil Admin Attempt',
        email: `evil-${stamp}@mylegalteam.cv`,
        role: 'SUPER_ADMIN',
        password: 'ValidPassword123',
        confirmPassword: 'ValidPassword123',
        planKey: 'enterprise',
        startDate: '2026-12-22',
        endDate: '2027-01-22',
      }),
    });
    expect(res.status).toBe(403);
    expect(res.body?.error?.code).toBe('ROLE_NOT_ALLOWED');
  });

  it('creates a PROVIDER account with ADMIN_GRANT Professional plan and zero payment rows', async () => {
    const res = await apiJson('/api/v1/marketplace-admin/provider-accounts', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        fullName: 'Test Assigned Provider',
        email: providerEmail,
        phone: '+919999999999',
        password: 'ValidPassword123',
        confirmPassword: 'ValidPassword123',
        planKey: 'professional',
        billingCycle: 'monthly',
        startDate: '2026-12-01',
        endDate: '2027-12-01',
        accountStatus: 'ACTIVE',
        grantNotes: 'Client evaluation account',
      }),
    });

    expect(res.status).toBe(201);
    expect(res.body.data?.provider.role).toBe('PROVIDER');
    expect(res.body.data?.subscription.planKey).toBe('professional');
    expect(res.body.data?.subscription.source).toBe('ADMIN_GRANT');
    expect(res.body.data?.subscription.status).toBe('ACTIVE');
    expect(res.body.data?.provider.passwordHash).toBeUndefined();

    createdProviderId = res.body.data?.provider._id;

    // Zero payment transactions should be created for Admin grants
    const txCount = await SubscriptionTransactionModel.countDocuments({ userId: createdProviderId });
    expect(txCount).toBe(0);

    // Entitlements resolve immediately via existing middleware
    const sub = await getUserSubscription(createdProviderId, 'PROVIDER');
    expect(sub.isActive).toBe(true);
    expect(sub.planKey).toBe('professional');
    expect(sub.source).toBe('ADMIN_GRANT');
    expect(sub.enabledFeatures).toContain('invoiceGenerator');
    expect(sub.enabledFeatures).not.toContain('departmentManagement');
  });

  it('prevents duplicate email creation', async () => {
    const res = await apiJson('/api/v1/marketplace-admin/provider-accounts', {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({
        fullName: 'Duplicate Provider',
        email: providerEmail,
        password: 'ValidPassword123',
        confirmPassword: 'ValidPassword123',
        planKey: 'starter',
        startDate: '2026-12-01',
        endDate: '2027-01-01',
      }),
    });
    expect(res.status).toBe(409);
    expect(res.body?.error?.code).toBe('EMAIL_EXISTS');
  });

  it('upgrades to Enterprise and enforces SUSPENDED fallback + audit history', async () => {
    const upgradeRes = await apiJson(
      `/api/v1/marketplace-admin/provider-accounts/${createdProviderId}/subscription`,
      {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ planKey: 'enterprise', status: 'ACTIVE' }),
      }
    );
    expect(upgradeRes.status).toBe(200);
    expect(upgradeRes.body.data?.planKey).toBe('enterprise');

    const entSub = await getUserSubscription(createdProviderId, 'PROVIDER');
    expect(entSub.isActive).toBe(true);
    expect(entSub.planKey).toBe('enterprise');
    expect(entSub.enabledFeatures).toContain('departmentManagement');

    // Suspend subscription → falls back to Starter entitlements and isActive=false
    const suspRes = await apiJson(
      `/api/v1/marketplace-admin/provider-accounts/${createdProviderId}/subscription`,
      {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ status: 'SUSPENDED' }),
      }
    );
    expect(suspRes.status).toBe(200);
    const suspSub = await getUserSubscription(createdProviderId, 'PROVIDER');
    expect(suspSub.isActive).toBe(false);
    expect(suspSub.status).toBe('SUSPENDED');
    expect(suspSub.enabledFeatures).not.toContain('departmentManagement');

    // Subscription history contains audit entries
    const histRes = await apiJson(
      `/api/v1/marketplace-admin/provider-accounts/${createdProviderId}/subscription-history`,
      { token: adminToken }
    );
    expect(histRes.status).toBe(200);
    expect(Array.isArray(histRes.body.data)).toBe(true);
    expect((histRes.body.data as unknown as unknown[]).length).toBeGreaterThanOrEqual(2);
  });

  it('suspends and reactivates the provider account cleanly', async () => {
    const suspendRes = await apiJson(
      `/api/v1/marketplace-admin/provider-accounts/${createdProviderId}/status`,
      {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ status: 'SUSPENDED', reason: 'Audit pause' }),
      }
    );
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data?.isSuspended).toBe(true);
    expect(suspendRes.body.data?.isActive).toBe(false);

    const reactivateRes = await apiJson(
      `/api/v1/marketplace-admin/provider-accounts/${createdProviderId}/status`,
      {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ status: 'ACTIVE' }),
      }
    );
    expect(reactivateRes.status).toBe(200);
    expect(reactivateRes.body.data?.isSuspended).toBe(false);
    expect(reactivateRes.body.data?.isActive).toBe(true);
  });
});
