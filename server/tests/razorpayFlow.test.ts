import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Server } from 'node:http';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { InvoiceModel, PaymentModel } from '../src/models/billing.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import { BookingModel } from '../src/models/booking.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { SystemSettingModel } from '../src/models/systemSetting.model.js';
import { invalidateRazorpayCache } from '../src/services/razorpay.service.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Razorpay Integration (Test & Live Modes)', () => {
  let server: Server;
  let baseUrl = '';
  let customerToken = '';
  let customerId = '';
  let invoiceId = '';
  let companyId = '';
  let bookingId = '';
  let serviceId = '';

  const TEST_KEY_ID = 'rzp_test_mockkey12345';
  const TEST_KEY_SECRET = 'mock_test_secret_67890';
  const LIVE_KEY_ID = 'rzp_live_mockkey99999';
  const LIVE_KEY_SECRET = 'mock_live_secret_54321';
  const WEBHOOK_SECRET = 'mock_webhook_secret_abc';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const suffix = Date.now();
    const user = await UserModel.create({
      email: `rzp-cust-${suffix}@test.local`,
      passwordHash: 'salt:hash',
      fullName: 'Razorpay Test Customer',
      role: 'CUSTOMER',
      isActive: true,
    });
    customerId = String(user._id);
    customerToken = createSessionToken({
      id: customerId,
      email: user.email,
      role: 'CUSTOMER',
      fullName: user.fullName,
    });

    const company = await CompanyModel.create({
      name: `[TEST] RZP Firm ${suffix}`,
      slug: `test-rzp-firm-${suffix}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Mumbai',
      contactEmail: `rzp-firm-${suffix}@test.local`,
      authorizedRepresentative: { name: 'Rep', title: 'Partner', email: `rep-${suffix}@test.local` },
      verificationStatus: 'VERIFIED',
      ownerId: user._id,
    });
    companyId = String(company._id);

    const svc = await ServiceListingModel.create({
      companyId: company._id,
      createdBy: user._id,
      title: `[TEST] RZP Service ${suffix}`,
      slug: `test-rzp-svc-${suffix}`,
      shortDescription: 'Test service',
      detailedDescription: 'Test service details',
      pricingModel: 'FIXED',
      price: 2500,
      currency: 'INR',
      status: 'ACTIVE',
    });
    serviceId = String(svc._id);

    const booking = await BookingModel.create({
      bookingCode: `LP-RZP-${suffix}`,
      customerId: user._id,
      companyId: company._id,
      serviceId: svc._id,
      pricingModel: 'FIXED',
      agreedPrice: 2500,
      currency: 'INR',
      status: 'ACCEPTED',
      requirementsSummary: 'Test Razorpay payment',
    });
    bookingId = String(booking._id);

    const inv = await InvoiceModel.create({
      invoiceNumber: `INV-RZP-${suffix}`,
      bookingId: booking._id,
      customerId: user._id,
      companyId: company._id,
      lineItems: [{ description: 'Legal service fee', quantity: 1, unitPrice: 2500, amount: 2500 }],
      subtotal: 2500,
      taxAmount: 0,
      totalAmount: 2500,
      amountPaid: 0,
      outstandingAmount: 2500,
      currency: 'INR',
      status: 'ISSUED',
      issuedAt: new Date(),
    });
    invoiceId = String(inv._id);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    delete process.env.RAZORPAY_MODE;
    delete process.env.RAZORPAY_TEST_KEY_ID;
    delete process.env.RAZORPAY_TEST_KEY_SECRET;
    delete process.env.RAZORPAY_LIVE_KEY_ID;
    delete process.env.RAZORPAY_LIVE_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;

    await SystemSettingModel.deleteOne({ key: 'razorpay_config' });
    invalidateRazorpayCache();
    await PaymentModel.deleteMany({ invoiceId: new mongoose.Types.ObjectId(invoiceId) });
    await InvoiceModel.deleteOne({ _id: new mongoose.Types.ObjectId(invoiceId) });
    await BookingModel.deleteOne({ _id: new mongoose.Types.ObjectId(bookingId) });
    await ServiceListingModel.deleteOne({ _id: new mongoose.Types.ObjectId(serviceId) });
    await CompanyModel.deleteOne({ _id: new mongoose.Types.ObjectId(companyId) });
    await UserModel.deleteOne({ _id: new mongoose.Types.ObjectId(customerId) });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('requires authentication and handles unconfigured keys safely', async () => {
    const unauth = await fetch(`${baseUrl}/api/v1/payments/razorpay/status`);
    expect(unauth.status).toBe(401);

    delete process.env.RAZORPAY_TEST_KEY_ID;
    delete process.env.RAZORPAY_TEST_KEY_SECRET;
    const statusRes = await fetch(`${baseUrl}/api/v1/payments/razorpay/status`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()) as { data: { activeConfigured: boolean; activeMode: string } };
    expect(statusJson.data.activeConfigured).toBe(false);
    expect(statusJson.data.activeMode).toBe('test');

    const orderFail = await fetch(`${baseUrl}/api/v1/payments/razorpay/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ invoiceId }),
    });
    expect(orderFail.status).toBe(503);
  });

  it('creates order in Test mode, rejects invalid signature, verifies valid signature idempotently, and checks webhook', async () => {
    process.env.RAZORPAY_MODE = 'test';
    process.env.RAZORPAY_TEST_KEY_ID = TEST_KEY_ID;
    process.env.RAZORPAY_TEST_KEY_SECRET = TEST_KEY_SECRET;
    process.env.RAZORPAY_LIVE_KEY_ID = LIVE_KEY_ID;
    process.env.RAZORPAY_LIVE_KEY_SECRET = LIVE_KEY_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;
    invalidateRazorpayCache();

    const origFetch = global.fetch;
    vi.spyOn(global, 'fetch').mockImplementation(async (url, init) => {
      if (String(url).startsWith('https://api.razorpay.com/v1/orders')) {
        return new Response(
          JSON.stringify({
            id: 'order_test_abc123',
            entity: 'order',
            amount: 250000,
            amount_paid: 0,
            amount_due: 250000,
            currency: 'INR',
            receipt: 'INV-RZP',
            status: 'created',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return origFetch(url as RequestInfo | URL, init);
    });

    // Create order
    const orderRes = await fetch(`${baseUrl}/api/v1/payments/razorpay/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ invoiceId }),
    });
    expect(orderRes.status).toBe(201);
    const orderJson = (await orderRes.json()) as {
      data: { orderId: string; keyId: string; mode: string; amount: number; keySecret?: string };
    };
    expect(orderJson.data.orderId).toBe('order_test_abc123');
    expect(orderJson.data.keyId).toBe(TEST_KEY_ID);
    expect(orderJson.data.mode).toBe('test');
    expect(orderJson.data.keySecret).toBeUndefined();

    // Invalid signature rejected
    const badVerify = await fetch(`${baseUrl}/api/v1/payments/razorpay/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        invoiceId,
        razorpay_order_id: 'order_test_abc123',
        razorpay_payment_id: 'pay_test_xyz789',
        razorpay_signature: 'invalid_sig',
      }),
    });
    expect(badVerify.status).toBe(400);

    // Valid signature marks PAID
    const validSig = crypto
      .createHmac('sha256', TEST_KEY_SECRET)
      .update('order_test_abc123|pay_test_xyz789')
      .digest('hex');
    const okVerify = await fetch(`${baseUrl}/api/v1/payments/razorpay/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        invoiceId,
        razorpay_order_id: 'order_test_abc123',
        razorpay_payment_id: 'pay_test_xyz789',
        razorpay_signature: validSig,
      }),
    });
    expect(okVerify.status).toBe(200);
    const okJson = (await okVerify.json()) as { data: { invoice: { status: string; amountPaid: number } } };
    expect(okJson.data.invoice.status).toBe('PAID');
    expect(okJson.data.invoice.amountPaid).toBe(2500);

    // Duplicate verify is idempotent
    const dupVerify = await fetch(`${baseUrl}/api/v1/payments/razorpay/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        invoiceId,
        razorpay_order_id: 'order_test_abc123',
        razorpay_payment_id: 'pay_test_xyz789',
        razorpay_signature: validSig,
      }),
    });
    expect(dupVerify.status).toBe(200);
    expect((await InvoiceModel.findById(invoiceId).lean())?.amountPaid).toBe(2500);

    // Webhook signature rejection
    const hookBody = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: 'order_test_abc123' } } } });
    const badHook = await fetch(`${baseUrl}/api/v1/payments/razorpay/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'wrong' },
      body: hookBody,
    });
    expect(badHook.status).toBe(400);

    // Valid webhook signature accepted
    const goodHookSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(hookBody).digest('hex');
    const goodHook = await fetch(`${baseUrl}/api/v1/payments/razorpay/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': goodHookSig },
      body: hookBody,
    });
    expect(goodHook.status).toBe(200);
  });

  it('allows only admins to save encrypted Razorpay config from dashboard and never exposes secrets', async () => {
    const custDenied = await fetch(`${baseUrl}/api/v1/payments/razorpay/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ mode: 'live' }),
    });
    expect(custDenied.status).toBe(403);

    const admin = await UserModel.findOne({ role: { $in: ['SUPER_ADMIN', 'PLATFORM_ADMIN'] }, isActive: true }).lean();
    const adminToken = createSessionToken({
      id: admin?._id ? String(admin._id) : new mongoose.Types.ObjectId().toString(),
      email: admin?.email || 'admin@test.local',
      role: admin?.role || 'PLATFORM_ADMIN',
      fullName: admin?.fullName || 'Admin',
    });

    const badPrefix = await fetch(`${baseUrl}/api/v1/payments/razorpay/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ testKeyId: 'wrong_prefix_123' }),
    });
    expect(badPrefix.status).toBe(400);

    const saveRes = await fetch(`${baseUrl}/api/v1/payments/razorpay/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mode: 'live',
        testKeyId: TEST_KEY_ID,
        testKeySecret: TEST_KEY_SECRET,
        liveKeyId: LIVE_KEY_ID,
        liveKeySecret: LIVE_KEY_SECRET,
        webhookSecret: WEBHOOK_SECRET,
      }),
    });
    expect(saveRes.status).toBe(200);
    const saveJson = (await saveRes.json()) as {
      data: { activeMode: string; testConfigured: boolean; liveConfigured: boolean; testKeySecret?: string; liveKeySecret?: string };
    };
    expect(saveJson.data.activeMode).toBe('live');
    expect(saveJson.data.testConfigured).toBe(true);
    expect(saveJson.data.liveConfigured).toBe(true);
    expect(saveJson.data.testKeySecret).toBeUndefined();
    expect(saveJson.data.liveKeySecret).toBeUndefined();
  });
});
