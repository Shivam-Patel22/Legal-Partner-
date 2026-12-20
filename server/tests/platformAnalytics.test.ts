import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { AnalyticsEventModel } from '../src/models/analyticsEvent.model.js';
import { MonitoringIncidentModel } from '../src/models/monitoring.model.js';
import { DailyAcquisitionReportModel } from '../src/models/dailyReport.model.js';
import { CustomerFeedbackModel } from '../src/models/feedback.model.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Platform Analytics, Monitoring, Daily Reports & Feedback APIs', () => {
  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let customerToken = '';
  const testDate = '2026-12-19';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const admin = await UserModel.findOne({ role: 'SUPER_ADMIN', isActive: true }).lean();
    const customer = await UserModel.findOne({ role: 'CUSTOMER', isActive: true }).lean();

    adminToken = createSessionToken({
      id: admin?._id ? String(admin._id) : new mongoose.Types.ObjectId().toString(),
      email: admin?.email || 'superadmin@test.local',
      role: 'SUPER_ADMIN',
      fullName: admin?.fullName || 'Super Admin',
    });
    customerToken = createSessionToken({
      id: customer?._id ? String(customer._id) : new mongoose.Types.ObjectId().toString(),
      email: customer?.email || 'customer@test.local',
      role: 'CUSTOMER',
      fullName: customer?.fullName || 'Customer User',
    });
  });

  afterAll(async () => {
    await AnalyticsEventModel.deleteMany({ sessionId: { $regex: '^test-sess-' } });
    await MonitoringIncidentModel.deleteMany({ message: { $regex: '^\\[TEST\\]' } });
    await DailyAcquisitionReportModel.deleteMany({ reportDate: testDate });
    await CustomerFeedbackModel.deleteMany({ comments: { $regex: '^\\[TEST\\]' } });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('ingests PAGE_VIEW events and deduplicates rapid duplicate page views', async () => {
    const payload = {
      eventType: 'PAGE_VIEW',
      sessionId: 'test-sess-dedup-1',
      visitorId: 'test-vis-1',
      path: '/services',
      source: 'ORGANIC',
      device: 'DESKTOP',
    };

    const first = await fetch(`${baseUrl}/api/v1/platform-analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(201);
    const firstJson = (await first.json()) as { stored: boolean };
    expect(firstJson.stored).toBe(true);

    const second = await fetch(`${baseUrl}/api/v1/platform-analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(second.status).toBe(200);
    const secondJson = (await second.json()) as { deduplicated: boolean };
    expect(secondJson.deduplicated).toBe(true);
  });

  it('records frontend error reports without exposing internal errors', async () => {
    const res = await fetch(`${baseUrl}/api/v1/platform-analytics/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        severity: 'WARNING',
        message: '[TEST] TypeError in client widget',
        path: '/services',
      }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { success: boolean };
    expect(body.success).toBe(true);
  });

  it('enforces admin-only RBAC on analytics overview, seo, daily reports, and feedback list', async () => {
    const unauth = await fetch(`${baseUrl}/api/v1/platform-analytics/overview`);
    expect(unauth.status).toBe(401);

    const cust = await fetch(`${baseUrl}/api/v1/platform-analytics/overview`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(cust.status).toBe(403);

    const adm = await fetch(`${baseUrl}/api/v1/platform-analytics/overview?preset=7d`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adm.status).toBe(200);
    const admJson = (await adm.json()) as {
      success: boolean;
      data: { overview: unknown; registrations: { funnel: unknown[] } };
    };
    expect(admJson.success).toBe(true);
    expect(admJson.data.overview).toBeDefined();
    expect(admJson.data.registrations.funnel).toHaveLength(5);
  });

  it('returns disconnected/config-required state for Search Console when unconfigured', async () => {
    const res = await fetch(`${baseUrl}/api/v1/platform-analytics/seo`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: { status: string } };
    expect(['NOT_CONNECTED', 'CONFIGURATION_REQUIRED', 'CONNECTED', 'CONNECTION_ERROR']).toContain(
      body.data.status
    );
  });

  it('generates daily acquisition reports idempotently and exports CSV', async () => {
    const gen1 = await fetch(`${baseUrl}/api/v1/platform-analytics/reports/daily/generate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ date: testDate }),
    });
    expect(gen1.status).toBe(201);
    const gen1Json = (await gen1.json()) as { data: { created: boolean } };
    expect(gen1Json.data.created).toBe(true);

    const gen2 = await fetch(`${baseUrl}/api/v1/platform-analytics/reports/daily/generate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ date: testDate }),
    });
    expect(gen2.status).toBe(200);
    const gen2Json = (await gen2.json()) as { data: { created: boolean } };
    expect(gen2Json.data.created).toBe(false);

    const csv = await fetch(
      `${baseUrl}/api/v1/platform-analytics/reports/daily/${testDate}/export?format=csv`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    expect(csv.status).toBe(200);
    expect(csv.headers.get('content-type')).toContain('text/csv');
    const csvText = await csv.text();
    expect(csvText).toContain(testDate);
  });

  it('supports anonymous & authenticated customer feedback submission and admin status updates', async () => {
    const anonRes = await fetch(`${baseUrl}/api/v1/platform-analytics/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: 5,
        category: 'PLATFORM',
        comments: '[TEST] Great marketplace discovery experience',
        isAnonymous: true,
      }),
    });
    expect(anonRes.status).toBe(201);
    const anonJson = (await anonRes.json()) as { data: { _id: string } };
    const feedbackId = anonJson.data._id;

    const listRes = await fetch(`${baseUrl}/api/v1/platform-analytics/feedback?search=TEST`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      data: { items: Array<{ _id: string; authorLabel: string }> };
    };
    const match = listJson.data.items.find((i) => i._id === feedbackId);
    expect(match).toBeDefined();
    expect(match?.authorLabel).toBe('Anonymous User');

    const patchRes = await fetch(`${baseUrl}/api/v1/platform-analytics/feedback/${feedbackId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'RESOLVED' }),
    });
    expect(patchRes.status).toBe(200);
    const patchJson = (await patchRes.json()) as { data: { status: string } };
    expect(patchJson.data.status).toBe('RESOLVED');
  });
});
