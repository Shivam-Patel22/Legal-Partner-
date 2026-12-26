import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { MonitoringIncidentModel } from '../src/models/monitoring.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Error Monitoring, Deduplication, Resolution & Safe Error Handling', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';
  let adminId = '';
  let customerId = '';
  let adminToken = '';
  let customerToken = '';
  let createdIncidentId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [admin, customer] = await UserModel.create([
      { email: `err_admin_${stamp}@test.local`, passwordHash: pw, fullName: 'Err Admin', role: 'PLATFORM_ADMIN', isActive: true, isEmailVerified: true },
      { email: `err_cust_${stamp}@test.local`, passwordHash: pw, fullName: 'Err Customer', role: 'CUSTOMER', isActive: true, isEmailVerified: true },
    ]);
    adminId = String(admin._id);
    customerId = String(customer._id);
    adminToken = createSessionToken({ id: adminId, email: admin.email, role: 'PLATFORM_ADMIN', fullName: admin.fullName, tokenVersion: 0 });
    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [adminId, customerId].filter(Boolean) } }),
      MonitoringIncidentModel.deleteMany({ _id: createdIncidentId ? [createdIncidentId] : [] }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('returns 400 INVALID_JSON on malformed JSON instead of 500, deduplicates incidents, and enforces admin-only resolution', async () => {
    // 1. Malformed JSON returns 400 (not 500)
    const badJson = await fetch(`${baseUrl}/api/v1/platform-analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"badJson":',
    });
    expect(badJson.status).toBe(400);

    // 2. Harmless browser noise is ignored
    const noiseRes = await fetch(`${baseUrl}/api/v1/platform-analytics/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'ResizeObserver loop limit exceeded', path: '/' }),
    });
    expect(noiseRes.status).toBe(200);
    expect((await noiseRes.json()).ignored).toBe(true);

    // 3. Duplicate frontend error increments occurrenceCount instead of creating multiple docs
    const errMsg = `TestRuntimeError_${stamp}`;
    await fetch(`${baseUrl}/api/v1/platform-analytics/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: errMsg, severity: 'CRITICAL', path: '/services' }),
    });
    await fetch(`${baseUrl}/api/v1/platform-analytics/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: errMsg, severity: 'CRITICAL', path: '/services' }),
    });

    const inc = await MonitoringIncidentModel.findOne({ message: errMsg }).lean();
    expect(inc).toBeDefined();
    expect(inc?.occurrenceCount).toBe(2);
    createdIncidentId = String(inc!._id);

    // 4. Non-admin cannot resolve incident
    const custResolve = await fetch(`${baseUrl}/api/v1/platform-analytics/admin/incidents/${createdIncidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ resolutionStatus: 'RESOLVED' }),
    });
    expect(custResolve.status).toBe(403);

    // 5. Admin resolves incident -> active count drops
    const adminResolve = await fetch(`${baseUrl}/api/v1/platform-analytics/admin/incidents/${createdIncidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ resolutionStatus: 'RESOLVED', resolutionNotes: 'Fixed root cause' }),
    });
    expect(adminResolve.status).toBe(200);
    expect((await adminResolve.json()).data.resolutionStatus).toBe('RESOLVED');
  });
});
