import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import {
  WorkshopModel,
  WorkshopRegistrationModel,
  WorkshopQuestionModel,
} from '../src/models/workshop.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Feature 2 — Legal Clinics & Interactive Workshops', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';
  let adminId = '';
  let providerId = '';
  let cust1Id = '';
  let cust2Id = '';
  let cust3Id = '';
  let adminToken = '';
  let providerToken = '';
  let cust1Token = '';
  let cust2Token = '';
  let cust3Token = '';
  let workshopId = '';
  let docId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [admin, provider, c1, c2, c3] = await UserModel.create([
      { email: `wks_admin_${stamp}@test.local`, passwordHash: pw, fullName: 'WKS Admin', role: 'PLATFORM_ADMIN', isActive: true, isEmailVerified: true },
      { email: `wks_prov_${stamp}@test.local`, passwordHash: pw, fullName: 'WKS Organizer', role: 'PROVIDER', isActive: true, isEmailVerified: true },
      { email: `wks_c1_${stamp}@test.local`, passwordHash: pw, fullName: 'WKS Attendee 1', role: 'CUSTOMER', isActive: true, isEmailVerified: true },
      { email: `wks_c2_${stamp}@test.local`, passwordHash: pw, fullName: 'WKS Attendee 2', role: 'CUSTOMER', isActive: true, isEmailVerified: true },
      { email: `wks_c3_${stamp}@test.local`, passwordHash: pw, fullName: 'WKS Attendee 3', role: 'CUSTOMER', isActive: true, isEmailVerified: true },
    ]);

    adminId = String(admin._id);
    providerId = String(provider._id);
    cust1Id = String(c1._id);
    cust2Id = String(c2._id);
    cust3Id = String(c3._id);

    const doc = await MarketplaceDocumentModel.create({
      ownerId: provider._id,
      title: 'GST Compliance Slides',
      fileName: `gst_slides_${stamp}.pdf`,
      storageKey: `test/gst_slides_${stamp}.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      contentBase64: Buffer.from('%PDF-1.4 gst').toString('base64'),
      visibility: 'PRIVATE',
    });
    docId = String(doc._id);

    adminToken = createSessionToken({ id: adminId, email: admin.email, role: 'PLATFORM_ADMIN', fullName: admin.fullName, tokenVersion: 0 });
    providerToken = createSessionToken({ id: providerId, email: provider.email, role: 'PROVIDER', fullName: provider.fullName, tokenVersion: 0 });
    cust1Token = createSessionToken({ id: cust1Id, email: c1.email, role: 'CUSTOMER', fullName: c1.fullName, tokenVersion: 0 });
    cust2Token = createSessionToken({ id: cust2Id, email: c2.email, role: 'CUSTOMER', fullName: c2.fullName, tokenVersion: 0 });
    cust3Token = createSessionToken({ id: cust3Id, email: c3.email, role: 'CUSTOMER', fullName: c3.fullName, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [adminId, providerId, cust1Id, cust2Id, cust3Id].filter(Boolean) } }),
      WorkshopModel.deleteMany({ _id: workshopId ? [workshopId] : [] }),
      WorkshopRegistrationModel.deleteMany({ workshopId: workshopId || undefined }),
      WorkshopQuestionModel.deleteMany({ workshopId: workshopId || undefined }),
      MarketplaceDocumentModel.deleteMany({ _id: docId ? [docId] : [] }),
      NotificationModel.deleteMany({ userId: { $in: [providerId, cust1Id, cust2Id].filter(Boolean) } }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('creates proposal -> admin approves -> enforces capacity & duplicate checks -> join, Q&A & resources work', async () => {
    // 1. Provider creates proposal (capacity 2)
    const propRes = await fetch(`${baseUrl}/api/v1/workshops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({
        title: `GST & Startup Compliance Clinic ${stamp}`,
        description: 'Practical legal clinic covering GST registration, returns, and startup compliance.',
        topic: 'GST & Startup Compliance',
        category: 'GST_TAXATION',
        scheduledAt: new Date(Date.now() + 48 * 3600_000).toISOString(),
        durationMinutes: 60,
        maxCapacity: 2,
      }),
    });
    expect(propRes.status).toBe(201);
    workshopId = (await propRes.json()).data._id;

    // Not publicly visible before approval
    const pubBefore = await fetch(`${baseUrl}/api/v1/workshops`);
    const pubBeforeJson = await pubBefore.json();
    expect(pubBeforeJson.data.some((w: { _id: string }) => w._id === workshopId)).toBe(false);

    // 2. Admin approves & publishes
    const revRes = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/admin-review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ decision: 'APPROVE_AND_PUBLISH' }),
    });
    expect(revRes.status).toBe(200);
    expect((await revRes.json()).data.status).toBe('PUBLISHED');

    // Now visible publicly
    const pubAfter = await fetch(`${baseUrl}/api/v1/workshops`);
    expect((await pubAfter.json()).data.some((w: { _id: string }) => w._id === workshopId)).toBe(true);

    // 3. Customer 1 registers; duplicate prevented; Customer 2 registers; Customer 3 hits capacity limit
    const r1 = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/register`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cust1Token}` },
    });
    expect(r1.status).toBe(201);

    const dup = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/register`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cust1Token}` },
    });
    expect(dup.status).toBe(409);

    const r2 = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/register`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cust2Token}` },
    });
    expect(r2.status).toBe(201);

    const r3 = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/register`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cust3Token}` },
    });
    expect(r3.status).toBe(409);

    // 4. Host & Attendee 1 join -> attendance recorded
    const hostJoin = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(hostJoin.status).toBe(200);

    const c1Join = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cust1Token}` },
    });
    expect(c1Join.status).toBe(200);

    // Unregistered Customer 3 blocked from joining
    const c3Join = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cust3Token}` },
    });
    expect(c3Join.status).toBe(403);

    // 5. Q&A submission & moderation
    const qRes = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cust1Token}` },
      body: JSON.stringify({ question: 'Is GST composition scheme available for SaaS startups?' }),
    });
    expect(qRes.status).toBe(201);
    const qId = (await qRes.json()).data._id;

    const modRes = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/questions/${qId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({ answerText: 'Composition scheme is generally not available for interstate services.', isPrioritized: true }),
    });
    expect(modRes.status).toBe(200);

    // 6. Resource upload & authorized attendee download (unregistered blocked)
    const resUp = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({ documentId: docId, title: 'Workshop Deck' }),
    });
    expect(resUp.status).toBe(200);

    const dl1 = await fetch(`${baseUrl}/api/v1/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${cust1Token}` },
    });
    expect(dl1.status).toBe(200);

    const dl3 = await fetch(`${baseUrl}/api/v1/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${cust3Token}` },
    });
    expect(dl3.status).toBe(403);

    // 7. Attendance report
    const attRes = await fetch(`${baseUrl}/api/v1/workshops/${workshopId}/attendance`, {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(attRes.status).toBe(200);
    const attJson = await attRes.json();
    expect(attJson.data.some((r: { status: string }) => r.status === 'ATTENDED')).toBe(true);
  });
});
