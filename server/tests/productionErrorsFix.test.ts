import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { JobPostingModel } from '../src/models/recruitment.model.js';
import { SubscriptionTransactionModel } from '../src/models/subscriptionPayment.model.js';
import { CmsContactEnquiryModel } from '../src/models/cms.model.js';
import { invalidateRazorpayCache, saveRazorpayConfig } from '../src/services/razorpay.service.js';
import { SystemSettingModel } from '../src/models/systemSetting.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Production Error Fixes — Auth Login, Razorpay Create-Order, Contact & Job PATCH', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';
  let custId = '';
  let provId = '';
  let suspendedId = '';
  let corruptedHashId = '';
  let custToken = '';
  let provToken = '';
  let jobId = '';
  let prevRazorpay: unknown = null;
  const origFetch = globalThis.fetch;

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const prevSetting = await SystemSettingModel.findOne({ key: 'razorpay_config' }).lean();
    prevRazorpay = prevSetting?.value ?? null;
    await saveRazorpayConfig(
      { mode: 'test', testKeyId: 'rzp_test_fix12345', testKeySecret: 'fix_secret_98765' },
      'test'
    );
    invalidateRazorpayCache();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.startsWith('https://api.razorpay.com/v1/orders')) {
          return new Response(
            JSON.stringify({ id: `order_fix_${stamp}`, amount: 99900, currency: 'INR', status: 'created' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return origFetch(input, init);
      })
    );

    const pw = await hashPassword('TestPass@1234');
    const [cust, prov, susp, corr] = await UserModel.create([
      {
        email: `fix_cust_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Fix Customer',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
        lastOtpVerifiedAt: new Date(),
      },
      {
        email: `fix_prov_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Fix Provider',
        role: 'PROVIDER',
        isActive: true,
        isEmailVerified: true,
        lastOtpVerifiedAt: new Date(),
      },
      {
        email: `fix_susp_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Fix Suspended',
        role: 'CUSTOMER',
        isActive: true,
        isSuspended: true,
        suspendedReason: 'Policy review',
      },
      {
        email: `fix_corr_${stamp}@test.local`,
        passwordHash: 'malformed_non_hex:not_valid_hex_zz',
        fullName: 'Fix Corrupted Hash',
        role: 'CUSTOMER',
        isActive: true,
      },
    ]);

    custId = String(cust._id);
    provId = String(prov._id);
    suspendedId = String(susp._id);
    corruptedHashId = String(corr._id);

    custToken = createSessionToken({ id: custId, email: cust.email, role: 'CUSTOMER', fullName: cust.fullName, tokenVersion: 0 });
    provToken = createSessionToken({ id: provId, email: prov.email, role: 'PROVIDER', fullName: prov.fullName, tokenVersion: 0 });

    const job = await JobPostingModel.create({
      employerId: prov._id,
      employerRole: 'PROVIDER',
      companyName: 'Fix Legal LLP',
      jobTitle: `Legal Associate ${stamp}`,
      jobCategory: 'Corporate Law',
      location: 'Mumbai',
      employmentType: 'FULL_TIME',
      workMode: 'HYBRID',
      experienceMin: 2,
      qualification: 'LLB',
      requiredSkills: ['Contract Review'],
      numberOfOpenings: 1,
      description: 'Corporate associate role for legal partner platform.',
      status: 'DRAFT',
    });
    jobId = String(job._id);
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [custId, provId, suspendedId, corruptedHashId].filter(Boolean) } }),
      JobPostingModel.deleteMany({ _id: jobId ? [jobId] : [] }),
      SubscriptionTransactionModel.deleteMany({ userId: provId }),
      CmsContactEnquiryModel.deleteMany({ email: `fix_contact_${stamp}@test.local` }),
      prevRazorpay
        ? SystemSettingModel.updateOne({ key: 'razorpay_config' }, { $set: { value: prevRazorpay } })
        : SystemSettingModel.deleteOne({ key: 'razorpay_config' }),
    ]);
    invalidateRazorpayCache();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('Priority 1: handles auth login cleanly without 500s across valid, invalid, suspended, and malformed hashes', async () => {
    const ok = await origFetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `fix_cust_${stamp}@test.local`, password: 'TestPass@1234' }),
    });
    expect(ok.status).toBe(200);

    const susp = await origFetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `fix_susp_${stamp}@test.local`, password: 'TestPass@1234' }),
    });
    expect(susp.status).toBe(403);

    const corr = await origFetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `fix_corr_${stamp}@test.local`, password: 'TestPass@1234' }),
    });
    expect(corr.status).toBe(401);

    const badPayload = await origFetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });
    expect(badPayload.status).toBe(400);
  });

  it('Priority 2: creates Razorpay subscription order in Test Mode and rejects synthetic non-ObjectId users with 401', async () => {
    const orderRes = await origFetch(`${baseUrl}/api/v1/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provToken}`,
        'Idempotency-Key': `idem_fix_${stamp}`,
      },
      body: JSON.stringify({ planId: 'professional', billingCycle: 'monthly' }),
    });
    expect(orderRes.status).toBe(201);
    const orderJson = await orderRes.json();
    expect(orderJson.data.order.gatewayOrderId).toBe(`order_fix_${stamp}`);

    const synToken = createSessionToken({
      id: 'syn-user-001',
      email: 'syn@test.local',
      role: 'PROVIDER',
      fullName: 'Synthetic',
      tokenVersion: 0,
    });
    const synRes = await origFetch(`${baseUrl}/api/v1/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${synToken}` },
      body: JSON.stringify({ planId: 'professional', billingCycle: 'monthly' }),
    });
    expect(synRes.status).toBe(401);
  });

  it('Priority 3 & 4: handles contact enquiries, filters Script error., and validates employer job listing PATCH updates cleanly', async () => {
    const contactRes = await origFetch(`${baseUrl}/api/v1/cms/contact-enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Contact Tester',
        email: `fix_contact_${stamp}@test.local`,
        subject: '[General Enquiry] Test Subject',
        message: 'Testing contact form submission end to end.',
        privacyAccepted: true,
      }),
    });
    expect(contactRes.status).toBe(201);

    const scriptNoise = await origFetch(`${baseUrl}/api/v1/platform-analytics/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Script error.', path: '/contact' }),
    });
    expect(scriptNoise.status).toBe(200);
    expect((await scriptNoise.json()).ignored).toBe(true);

    // Invalid jobId -> 400 (not 500)
    const badId = await origFetch(`${baseUrl}/api/v1/jobs/employer/listings/not-valid-id/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'PAUSED' }),
    });
    expect(badId.status).toBe(400);

    // Non-owner -> 404 (not 500)
    const nonOwner = await origFetch(`${baseUrl}/api/v1/jobs/employer/listings/${jobId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ status: 'PAUSED' }),
    });
    expect(nonOwner.status).toBe(404);

    // minSalary > maxSalary -> 400 (not 500)
    const badSalary = await origFetch(`${baseUrl}/api/v1/jobs/employer/listings/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ minSalary: 500000, maxSalary: 100000 }),
    });
    expect(badSalary.status).toBe(400);

    // Valid status transitions
    const pub = await origFetch(`${baseUrl}/api/v1/jobs/employer/listings/${jobId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'PUBLISHED' }),
    });
    expect(pub.status).toBe(200);

    const pause = await origFetch(`${baseUrl}/api/v1/jobs/employer/listings/${jobId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'PAUSED' }),
    });
    expect(pause.status).toBe(200);
  });
});
