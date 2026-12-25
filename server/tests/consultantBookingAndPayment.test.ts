import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Server } from 'node:http';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { ConsultantBookingModel, ConsultantProfileModel } from '../src/models/consultant.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { SystemSettingModel } from '../src/models/systemSetting.model.js';
import { invalidateRazorpayCache } from '../src/services/razorpay.service.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Phases 2–4 — Consultant Dashboard, Booking, 10-Min Hold, Razorpay, Commission & Refunds', () => {
  const stamp = Date.now();
  const TEST_KEY_ID = 'rzp_test_cons123456';
  const TEST_KEY_SECRET = 'cons_test_secret_987654';
  const WEBHOOK_SECRET = 'cons_webhook_secret_xyz';

  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let customerToken = '';
  let customer2Token = '';
  let consultantToken = '';
  let consultantProfileId = '';
  let consultantUserId = '';
  let customerId = '';
  let customer2Id = '';
  let adminId = '';
  let docId = '';

  const createdOrderIds: string[] = [];

  // Future Monday date (guaranteed in future & Monday enabled)
  const futureDate = (() => {
    const d = new Date(Date.now() + 7 * 86400_000);
    while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  })();
  const blockedDate = (() => {
    const d = new Date(`${futureDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7);
    return d.toISOString().slice(0, 10);
  })();

  let prevKeyId: string | undefined;
  let prevKeySecret: string | undefined;
  let prevWebhookSecret: string | undefined;
  let prevMode: string | undefined;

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

  function signRzp(orderId: string, paymentId: string): string {
    return crypto.createHmac('sha256', TEST_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
  }

  beforeAll(async () => {
    await connectDB();

    prevKeyId = process.env.RAZORPAY_TEST_KEY_ID;
    prevKeySecret = process.env.RAZORPAY_TEST_KEY_SECRET;
    prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    prevMode = process.env.RAZORPAY_MODE;

    process.env.RAZORPAY_MODE = 'test';
    process.env.RAZORPAY_TEST_KEY_ID = TEST_KEY_ID;
    process.env.RAZORPAY_TEST_KEY_SECRET = TEST_KEY_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;
    await SystemSettingModel.deleteOne({ key: 'razorpay_config' });
    invalidateRazorpayCache();

    // Mock Razorpay HTTP API calls cleanly
    let orderSeq = 0;
    let refundSeq = 0;
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url === 'https://api.razorpay.com/v1/orders') {
        orderSeq += 1;
        const id = `order_cons_${stamp}_${orderSeq}`;
        createdOrderIds.push(id);
        const body = init?.body ? (JSON.parse(String(init.body)) as { amount: number; currency: string; receipt: string }) : { amount: 100, currency: 'INR', receipt: 'rcpt' };
        return new Response(
          JSON.stringify({
            id,
            entity: 'order',
            amount: body.amount,
            amount_paid: 0,
            amount_due: body.amount,
            currency: body.currency,
            receipt: body.receipt,
            status: 'created',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.startsWith('https://api.razorpay.com/v1/payments/') && url.endsWith('/refund')) {
        refundSeq += 1;
        return new Response(
          JSON.stringify({ id: `rfnd_cons_${stamp}_${refundSeq}`, status: 'processed', amount: 100 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return realFetch(input, init);
    });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const pwdHash = await hashPassword('ValidPass123!');
    const [admin, cust1, cust2, consUser] = await Promise.all([
      UserModel.create({ fullName: 'Admin User', email: `c-adm-${stamp}@mylegalteam.cv`, passwordHash: pwdHash, role: 'PLATFORM_ADMIN', isActive: true }),
      UserModel.create({ fullName: 'Customer One', email: `c-cu1-${stamp}@mylegalteam.cv`, passwordHash: pwdHash, role: 'CUSTOMER', isActive: true }),
      UserModel.create({ fullName: 'Customer Two', email: `c-cu2-${stamp}@mylegalteam.cv`, passwordHash: pwdHash, role: 'CUSTOMER', isActive: true }),
      UserModel.create({ fullName: 'Adv. Meera', email: `c-con-${stamp}@mylegalteam.cv`, passwordHash: pwdHash, role: 'LEGAL_CONSULTANT', isActive: true }),
    ]);

    adminId = String(admin._id);
    customerId = String(cust1._id);
    customer2Id = String(cust2._id);
    consultantUserId = String(consUser._id);

    const doc = await MarketplaceDocumentModel.create({
      ownerId: consUser._id,
      title: 'Bar ID',
      fileName: 'bar.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12,
      storageKey: `cons_test_doc_${stamp}`,
      contentBase64: Buffer.from('%PDF-1.4\n%%EOF').toString('base64'),
      visibility: 'ADMIN_VERIFICATION',
    });
    docId = String(doc._id);

    const profile = await ConsultantProfileModel.create({
      userId: consUser._id,
      name: 'Adv. Meera',
      email: consUser.email,
      phone: '+919876543210',
      expertise: ['Corporate Law', 'M&A'],
      yearsOfExperience: 10,
      bio: 'Senior corporate counsel advising on M&A and compliance.',
      hourlyRate: 3000,
      currency: 'INR',
      documentId: doc._id,
      status: 'approved',
    });
    consultantProfileId = String(profile._id);

    adminToken = createSessionToken({ id: adminId, email: admin.email, role: admin.role, fullName: admin.fullName, tokenVersion: 0 });
    customerToken = createSessionToken({ id: customerId, email: cust1.email, role: cust1.role, fullName: cust1.fullName, tokenVersion: 0 });
    customer2Token = createSessionToken({ id: customer2Id, email: cust2.email, role: cust2.role, fullName: cust2.fullName, tokenVersion: 0 });
    consultantToken = createSessionToken({ id: consultantUserId, email: consUser.email, role: consUser.role, fullName: consUser.fullName, tokenVersion: 0 });
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    if (prevKeyId !== undefined) process.env.RAZORPAY_TEST_KEY_ID = prevKeyId;
    else delete process.env.RAZORPAY_TEST_KEY_ID;
    if (prevKeySecret !== undefined) process.env.RAZORPAY_TEST_KEY_SECRET = prevKeySecret;
    else delete process.env.RAZORPAY_TEST_KEY_SECRET;
    if (prevWebhookSecret !== undefined) process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    else delete process.env.RAZORPAY_WEBHOOK_SECRET;
    if (prevMode !== undefined) process.env.RAZORPAY_MODE = prevMode;
    else delete process.env.RAZORPAY_MODE;
    invalidateRazorpayCache();

    await ConsultantBookingModel.deleteMany({ consultantId: consultantProfileId });
    await ConsultantProfileModel.deleteMany({ _id: consultantProfileId });
    await MarketplaceDocumentModel.deleteMany({ _id: docId });
    await NotificationModel.deleteMany({ userId: { $in: [consultantUserId, customerId, customer2Id] } });
    await AuditLogModel.deleteMany({ userId: { $in: [adminId, consultantUserId] } });
    await UserModel.deleteMany({ _id: { $in: [adminId, customerId, customer2Id, consultantUserId] } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  });

  it('Phase 2: approved consultant updates rate and blocked dates; public slots reflect changes', async () => {
    const patchRes = await apiJson('/api/v1/consultants/me/profile', {
      method: 'PATCH',
      token: consultantToken,
      body: JSON.stringify({ hourlyRate: 4000, blockedDates: [blockedDate] }),
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data?.hourlyRate).toBe(4000);

    const blockedSlots = await apiJson(`/api/v1/consultants/public/${consultantProfileId}/slots?date=${blockedDate}`);
    expect(blockedSlots.status).toBe(200);
    expect((blockedSlots.body.data?.slots as unknown[]).length).toBe(0);

    const openSlots = await apiJson(`/api/v1/consultants/public/${consultantProfileId}/slots?date=${futureDate}`);
    expect(openSlots.status).toBe(200);
    expect((openSlots.body.data?.slots as unknown[]).length).toBeGreaterThan(0);
  });

  it('Phase 3 & 4: validates 30-min steps, computes 20%/80% split server-side, prevents double booking, verifies & settles payout', async () => {
    // Reject non-30-minute duration
    const badDur = await apiJson('/api/v1/consultants/bookings/hold', {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        consultantId: consultantProfileId,
        date: futureDate,
        startTime: '10:00',
        durationMinutes: 45,
        workDetails: 'Need contract review for SaaS vendor agreement.',
      }),
    });
    expect(badDur.status).toBe(400);

    // Hold 90-min slot at INR 4000/hr => total 6000, commission 1200 (20%), net 4800 (80%)
    const holdRes = await apiJson('/api/v1/consultants/bookings/hold', {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        consultantId: consultantProfileId,
        date: futureDate,
        startTime: '10:00',
        durationMinutes: 90,
        workDetails: 'Need contract review for SaaS vendor agreement.',
      }),
    });
    expect(holdRes.status).toBe(201);
    const booking = holdRes.body.data?.booking as Record<string, unknown>;
    const orderId = String(holdRes.body.data?.orderId || '');
    const bookingId = String(booking._id);
    expect(booking.status).toBe('held');
    expect(booking.totalAmount).toBe(6000);
    expect(booking.commissionAmount).toBe(1200);
    expect(booking.consultantAmount).toBe(4800);

    // Overlapping double-booking attempt from customer 2 fails with 409
    const dupRes = await apiJson('/api/v1/consultants/bookings/hold', {
      method: 'POST',
      token: customer2Token,
      body: JSON.stringify({
        consultantId: consultantProfileId,
        date: futureDate,
        startTime: '10:30',
        durationMinutes: 30,
        workDetails: 'Overlapping slot attempt.',
      }),
    });
    expect(dupRes.status).toBe(409);

    // Invalid signature rejected
    const badSig = await apiJson(`/api/v1/consultants/bookings/${bookingId}/verify`, {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: 'invalid_sig',
      }),
    });
    expect(badSig.status).toBe(400);

    // Valid signature confirms booking
    const goodSig = await apiJson(`/api/v1/consultants/bookings/${bookingId}/verify`, {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: signRzp(orderId, 'pay_test_1'),
      }),
    });
    expect(goodSig.status).toBe(200);
    expect((goodSig.body.data?.booking as Record<string, unknown>).status).toBe('confirmed');

    // Duplicate webhook for same order/event is safely ignored
    const whPayload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_test_1', order_id: orderId, status: 'captured' } } },
    });
    const whSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(whPayload).digest('hex');
    const whRes = await fetch(`${baseUrl}/api/v1/payments/razorpay/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': whSig, 'x-razorpay-event-id': `evt_${stamp}_1` },
      body: whPayload,
    });
    expect(whRes.status).toBe(200);

    // Consultant adds meeting link & marks completed
    const linkRes = await apiJson(`/api/v1/consultants/me/bookings/${bookingId}/meeting-link`, {
      method: 'PATCH',
      token: consultantToken,
      body: JSON.stringify({ meetingLink: 'https://meet.google.com/abc-defg-hij' }),
    });
    expect(linkRes.status).toBe(200);

    const compRes = await apiJson(`/api/v1/consultants/me/bookings/${bookingId}/complete`, {
      method: 'PATCH',
      token: consultantToken,
    });
    expect(compRes.status).toBe(200);
    expect(compRes.body.data?.status).toBe('completed');

    // Consultant earnings show 6000 gross / 1200 comm / 4800 net / pending payout
    const earnRes = await apiJson('/api/v1/consultants/me/earnings', { token: consultantToken });
    expect(earnRes.status).toBe(200);
    expect(earnRes.body.data?.grossAmount).toBe(6000);
    expect(earnRes.body.data?.commissionAmount).toBe(1200);
    expect(earnRes.body.data?.netAmount).toBe(4800);
    expect(earnRes.body.data?.pendingPayoutAmount).toBe(4800);

    // Admin marks payout paid
    const payOutRes = await apiJson(`/api/v1/consultants/admin/bookings/${bookingId}/payout`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ payoutReference: 'NEFT-9988' }),
    });
    expect(payOutRes.status).toBe(200);
    expect(payOutRes.body.data?.payoutStatus).toBe('paid');
  });

  it('Phase 4: refunds late payment when hold expired & slot was taken; refunds on consultant cancellation', async () => {
    // 1. Customer 1 holds 14:00, then hold expires
    const hold1 = await apiJson('/api/v1/consultants/bookings/hold', {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        consultantId: consultantProfileId,
        date: futureDate,
        startTime: '14:00',
        durationMinutes: 30,
        workDetails: 'Hold expiry refund test.',
      }),
    });
    expect(hold1.status).toBe(201);
    const b1Id = String((hold1.body.data?.booking as Record<string, unknown>)._id);
    const b1Order = String(hold1.body.data?.orderId || '');
    await ConsultantBookingModel.updateOne({ _id: b1Id }, { $set: { holdExpiresAt: new Date(Date.now() - 60_000) } });

    // 2. Customer 2 takes 14:00 and confirms it
    const hold2 = await apiJson('/api/v1/consultants/bookings/hold', {
      method: 'POST',
      token: customer2Token,
      body: JSON.stringify({
        consultantId: consultantProfileId,
        date: futureDate,
        startTime: '14:00',
        durationMinutes: 30,
        workDetails: 'Customer 2 takes the expired slot.',
      }),
    });
    expect(hold2.status).toBe(201);
    const b2Id = String((hold2.body.data?.booking as Record<string, unknown>)._id);
    const b2Order = String(hold2.body.data?.orderId || '');

    const verify2 = await apiJson(`/api/v1/consultants/bookings/${b2Id}/verify`, {
      method: 'POST',
      token: customer2Token,
      body: JSON.stringify({
        razorpay_order_id: b2Order,
        razorpay_payment_id: 'pay_cust2_ok',
        razorpay_signature: signRzp(b2Order, 'pay_cust2_ok'),
      }),
    });
    expect(verify2.status).toBe(200);
    expect((verify2.body.data?.booking as Record<string, unknown>).status).toBe('confirmed');

    // 3. Late payment arrives for Customer 1's expired hold -> auto-refunded
    const lateVerify = await apiJson(`/api/v1/consultants/bookings/${b1Id}/verify`, {
      method: 'POST',
      token: customerToken,
      body: JSON.stringify({
        razorpay_order_id: b1Order,
        razorpay_payment_id: 'pay_cust1_late',
        razorpay_signature: signRzp(b1Order, 'pay_cust1_late'),
      }),
    });
    expect(lateVerify.status).toBe(200);
    expect(lateVerify.body.data?.refunded).toBe(true);
    expect((lateVerify.body.data?.booking as Record<string, unknown>).status).toBe('refunded');

    // 4. Consultant cancels Customer 2's confirmed booking -> full refund
    const cancelRes = await apiJson(`/api/v1/consultants/me/bookings/${b2Id}/cancel`, {
      method: 'POST',
      token: consultantToken,
      body: JSON.stringify({ reason: 'Schedule conflict' }),
    });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data?.status).toBe('refunded');
    expect(cancelRes.body.data?.refundId).toBeTruthy();
  });
});
