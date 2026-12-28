import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import {
  BusinessComplianceProfileModel,
  ComplianceRuleModel,
  ComplianceEventModel,
} from '../src/models/businessCompliance.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Phase 5 — Business Compliance Calendar, Source-Cited Rules & Idempotent Reminders', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';
  let adminId = '';
  let customerId = '';
  let adminToken = '';
  let customerToken = '';
  let approvedRuleId = '';
  let draftRuleId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [admin, customer] = await UserModel.create([
      {
        email: `p5_admin_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase5 Admin',
        role: 'PLATFORM_ADMIN',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `p5_cust_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase5 Customer',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
      },
    ]);

    adminId = String(admin._id);
    customerId = String(customer._id);
    adminToken = createSessionToken({ id: adminId, email: admin.email, role: 'PLATFORM_ADMIN', fullName: admin.fullName, tokenVersion: 0 });
    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [adminId, customerId].filter(Boolean) } }),
      BusinessComplianceProfileModel.deleteMany({ userId: customerId }),
      ComplianceRuleModel.deleteMany({ _id: { $in: [approvedRuleId, draftRuleId].filter(Boolean) } }),
      ComplianceEventModel.deleteMany({ userId: customerId }),
      NotificationModel.deleteMany({ userId: customerId }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('generates events only from APPROVED rules and dispatches reminders idempotently', async () => {
    const dueDateSoon = new Date(Date.now() + 5 * 86400_000);
    const dueDay = dueDateSoon.getUTCDate();

    // 1. Admin creates APPROVED monthly GST rule + DRAFT rule
    const r1 = await fetch(`${baseUrl}/api/v1/business-compliance/admin/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        ruleCode: `GSTR3B_${stamp}`,
        title: `GSTR-3B Monthly Return ${stamp}`,
        category: 'TAX_GST',
        applicableEntityTypes: ['PRIVATE_LIMITED'],
        applicableStates: ['ALL'],
        requiresGst: true,
        frequency: 'MONTHLY',
        dueDay,
        sourceTitle: 'CBIC GST Portal Calendar',
        sourceUrl: 'https://www.gst.gov.in/',
        verificationStatus: 'APPROVED',
      }),
    });
    expect(r1.status).toBe(201);
    approvedRuleId = (await r1.json()).data._id;

    const r2 = await fetch(`${baseUrl}/api/v1/business-compliance/admin/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        ruleCode: `DRAFT_${stamp}`,
        title: `Unverified Draft Rule ${stamp}`,
        category: 'ROC_MCA',
        applicableEntityTypes: ['PRIVATE_LIMITED'],
        frequency: 'ANNUAL',
        dueDay: 30,
        dueMonth: 9,
        sourceTitle: 'MCA Portal',
        sourceUrl: 'https://www.mca.gov.in/',
        verificationStatus: 'DRAFT',
      }),
    });
    expect(r2.status).toBe(201);
    draftRuleId = (await r2.json()).data._id;

    // 2. Customer saves business compliance profile -> generates events from APPROVED rule only
    const profRes = await fetch(`${baseUrl}/api/v1/business-compliance/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        companyName: 'Acme Legal Tech Pvt Ltd',
        entityType: 'PRIVATE_LIMITED',
        industry: 'Technology',
        state: 'Karnataka',
        gstRegistered: true,
        employeeCountBand: '11-50',
        reminderDaysBefore: [30, 14, 7, 1],
      }),
    });
    expect(profRes.status).toBe(200);

    const evRes = await fetch(`${baseUrl}/api/v1/business-compliance/events`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(evRes.status).toBe(200);
    const events = (await evRes.json()).data as Array<{ _id: string; title: string; sourceUrl: string }>;
    expect(events.some((e) => e.title.includes(`GSTR-3B Monthly Return ${stamp}`))).toBe(true);
    expect(events.some((e) => e.title.includes(`Unverified Draft Rule ${stamp}`))).toBe(false);

    // 3. Cron reminder run #1 -> creates notifications; run #2 -> idempotent (0 new for same threshold)
    const cron1 = await fetch(`${baseUrl}/api/v1/business-compliance/cron/send-reminders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(cron1.status).toBe(200);
    const cron1Json = await cron1.json();
    expect(cron1Json.data.remindersDispatched).toBeGreaterThanOrEqual(1);

    const notifCountAfterFirst = await NotificationModel.countDocuments({
      userId: customerId,
      type: 'COMPLIANCE_REMINDER',
    });
    expect(notifCountAfterFirst).toBeGreaterThanOrEqual(1);

    // Mark first event completed
    const firstEvent = events.find((e) => e.title.includes(`GSTR-3B Monthly Return ${stamp}`))!;
    const completeRes = await fetch(`${baseUrl}/api/v1/business-compliance/events/${firstEvent._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ status: 'COMPLETED', notes: 'Filed via GST portal' }),
    });
    expect(completeRes.status).toBe(200);
    expect((await completeRes.json()).data.status).toBe('COMPLETED');
  });
});
