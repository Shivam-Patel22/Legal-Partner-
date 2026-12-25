import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Server } from 'node:http';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import {
  EngagementModel,
  EngagementLetterModel,
  MilestoneModel,
  EngagementChangeRequestModel,
  EngagementDisputeModel,
} from '../src/models/engagement.model.js';
import { InvoiceModel, PaymentModel } from '../src/models/billing.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { SystemSettingModel } from '../src/models/systemSetting.model.js';
import { invalidateRazorpayCache, saveRazorpayConfig } from '../src/services/razorpay.service.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Phases 3 & 4 — Milestone Payments (Razorpay), Refunds, Deliverables, Change Requests & Disputes', () => {
  const stamp = Date.now();
  const TEST_KEY_ID = 'rzp_test_eng123456';
  const TEST_KEY_SECRET = 'eng_test_secret_987654';

  let server: Server;
  let baseUrl = '';
  let adminId = '';
  let customerId = '';
  let providerId = '';
  let companyId = '';
  let adminToken = '';
  let customerToken = '';
  let providerToken = '';
  let engagementId = '';
  let milestone1Id = '';
  let milestone2Id = '';
  let crId = '';
  let disputeId = '';

  const origFetch = globalThis.fetch;

  let prevRazorpayConfig: unknown = null;

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const prevSetting = await SystemSettingModel.findOne({ key: 'razorpay_config' }).lean();
    prevRazorpayConfig = prevSetting?.value ?? null;

    await saveRazorpayConfig(
      {
        mode: 'test',
        testKeyId: TEST_KEY_ID,
        testKeySecret: TEST_KEY_SECRET,
      },
      'test'
    );
    invalidateRazorpayCache();

    // Mock Razorpay REST calls while letting local test server HTTP calls pass through
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.startsWith('https://api.razorpay.com/v1/orders')) {
          return new Response(
            JSON.stringify({ id: `order_eng_${stamp}`, amount: 1000000, currency: 'INR', status: 'created' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.includes('/refund')) {
          return new Response(
            JSON.stringify({ id: `rfnd_eng_${stamp}`, status: 'processed', amount: 1000000 }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return origFetch(input, init);
      })
    );

    const pw = await hashPassword('TestPass@1234');
    const [admin, customer, provider] = await UserModel.create([
      {
        email: `p3_admin_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase3 Admin',
        role: 'PLATFORM_ADMIN',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `p3_cust_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase3 Customer',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `p3_prov_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase3 Provider',
        role: 'PROVIDER',
        isActive: true,
        isEmailVerified: true,
      },
    ]);

    adminId = String(admin._id);
    customerId = String(customer._id);
    providerId = String(provider._id);

    const company = await CompanyModel.create({
      name: `Phase3 Advisory ${stamp}`,
      slug: `phase3-advisory-${stamp}`,
      legalEntityType: 'Company Secretary Firm',
      professionalClassification: 'CS_OR_CA_FIRM',
      headquarters: 'Bengaluru',
      contactEmail: provider.email,
      authorizedRepresentative: { name: 'CS Partner', title: 'Partner', email: provider.email },
      ownerId: provider._id,
      verificationStatus: 'VERIFIED',
      isActive: true,
    });
    companyId = String(company._id);

    adminToken = createSessionToken({ id: adminId, email: admin.email, role: 'PLATFORM_ADMIN', fullName: admin.fullName, tokenVersion: 0 });
    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
    providerToken = createSessionToken({ id: providerId, email: provider.email, role: 'PROVIDER', fullName: provider.fullName, companyId, tokenVersion: 0 });

    const eng = await EngagementModel.create({
      engagementCode: `ENG-P3-${stamp}`,
      sourceType: 'REQUIREMENT',
      customerId: customer._id,
      companyId: company._id,
      providerUserId: provider._id,
      title: 'FEMA & FDI Compliance Filing',
      scopeSummary: 'FC-GPR filing and RBI reporting.',
      totalFee: 20000,
      currency: 'INR',
      conflictCheckStatus: 'CLEARED',
      status: 'ACTIVE',
      activeLetterVersion: 1,
      customerAcceptedAt: new Date(),
      providerAcceptedAt: new Date(),
      startedAt: new Date(),
    });
    engagementId = String(eng._id);

    await EngagementLetterModel.create({
      engagementId: eng._id,
      version: 1,
      title: 'Engagement Letter — FEMA',
      scopeOfWork: 'FC-GPR filing',
      deliverables: ['FC-GPR Filing'],
      feeStructure: '2 milestones of INR 10,000',
      totalFee: 20000,
      currency: 'INR',
      paymentTerms: 'Milestone',
      cancellationTerms: 'Standard',
      confidentialityTerms: 'Strict',
      createdBy: customer._id,
      status: 'ACCEPTED',
    });

    const [m1, m2] = await MilestoneModel.create([
      { engagementId: eng._id, sequence: 1, title: 'Retainer & Valuation Review', amount: 10000, currency: 'INR', status: 'DUE' },
      { engagementId: eng._id, sequence: 2, title: 'Final RBI Submission', amount: 10000, currency: 'INR', status: 'PENDING' },
    ]);
    milestone1Id = String(m1._id);
    milestone2Id = String(m2._id);
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [adminId, customerId, providerId].filter(Boolean) } }),
      CompanyModel.deleteMany({ _id: companyId ? [companyId] : [] }),
      EngagementModel.deleteMany({ _id: engagementId ? [engagementId] : [] }),
      EngagementLetterModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      MilestoneModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      EngagementChangeRequestModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      EngagementDisputeModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      InvoiceModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      PaymentModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      NotificationModel.deleteMany({ userId: { $in: [customerId, providerId].filter(Boolean) } }),
      prevRazorpayConfig
        ? SystemSettingModel.updateOne({ key: 'razorpay_config' }, { $set: { value: prevRazorpayConfig } })
        : SystemSettingModel.deleteOne({ key: 'razorpay_config' }),
    ]);
    invalidateRazorpayCache();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('creates Razorpay milestone order, verifies HMAC signature, generates invoice & payment receipt, and supports deliverables', async () => {
    const orderRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/milestones/${milestone1Id}/create-order`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(orderRes.status).toBe(200);
    const orderJson = await orderRes.json();
    const orderId = orderJson.data.orderId;
    expect(orderId).toBe(`order_eng_${stamp}`);

    const paymentId = `pay_eng_${stamp}`;
    const signature = crypto
      .createHmac('sha256', TEST_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const verifyRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/milestones/${milestone1Id}/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ razorpayOrderId: orderId, razorpayPaymentId: paymentId, razorpaySignature: signature }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.data.milestone.status).toBe('PAID');
    expect(verifyJson.data.invoice.status).toBe('PAID');
    expect(verifyJson.data.payment.receiptNumber).toMatch(/^RCPT-/);

    // Provider submits deliverable, Customer approves
    const submitRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/milestones/${milestone1Id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({ deliverableNotes: 'Valuation certificate & draft FC-GPR uploaded.' }),
    });
    expect(submitRes.status).toBe(200);
    expect((await submitRes.json()).data.status).toBe('SUBMITTED');

    const approveRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/milestones/${milestone1Id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(approveRes.status).toBe(200);
    expect((await approveRes.json()).data.milestone.status).toBe('APPROVED');
  });

  it('handles change requests, disputes, admin resolution, and milestone refunds', async () => {
    // 1. Provider requests scope change (+5000)
    const crRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/change-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({
        title: 'Additional FEMA compounding memo',
        description: 'Client requested late-submission compounding memo.',
        feeDelta: 5000,
        timelineDeltaDays: 5,
      }),
    });
    expect(crRes.status).toBe(201);
    crId = (await crRes.json()).data._id;

    // Customer approves change request -> totalFee becomes 25000
    const crApprove = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/change-requests/${crId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ decision: 'APPROVED', responseNote: 'Approved.' }),
    });
    expect(crApprove.status).toBe(200);
    const updatedEng = await EngagementModel.findById(engagementId).lean();
    expect(updatedEng?.totalFee).toBe(25000);

    // 2. Customer raises a dispute -> status DISPUTED -> Admin resolves -> ACTIVE
    const dispRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/disputes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ reasonCategory: 'DELAY', description: 'Submission delayed beyond agreed date.' }),
    });
    expect(dispRes.status).toBe(201);
    disputeId = (await dispRes.json()).data._id;
    expect((await EngagementModel.findById(engagementId).lean())?.status).toBe('DISPUTED');

    const resolveRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/disputes/${disputeId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ resolutionSummary: 'Parties agreed on revised deadline.', nextEngagementStatus: 'ACTIVE' }),
    });
    expect(resolveRes.status).toBe(200);
    expect((await resolveRes.json()).data.engagement.status).toBe('ACTIVE');

    // 3. Admin issues refund for milestone 1
    const refundRes = await origFetch(`${baseUrl}/api/v1/engagements/${engagementId}/milestones/${milestone1Id}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ reason: 'Partial settlement' }),
    });
    expect(refundRes.status).toBe(200);
    expect((await refundRes.json()).data.milestone.status).toBe('REFUNDED');
  });
});
