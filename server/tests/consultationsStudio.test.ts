import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import {
  ConsultationSessionModel,
  ProviderConsultationScheduleModel,
} from '../src/models/consultationSession.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Feature 1 — Virtual Consultation Studio (Booking, Auth, WebRTC Signal, Docs & Summary)', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';
  let customerId = '';
  let outsiderId = '';
  let providerId = '';
  let companyId = '';
  let customerToken = '';
  let outsiderToken = '';
  let providerToken = '';
  let sessionId = '';
  let roomToken = '';
  let docId = '';

  const futureTime = new Date(Date.now() + 24 * 3600_000).toISOString();

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [customer, outsider, provider] = await UserModel.create([
      {
        email: `vcs_cust_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'VCS Customer',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `vcs_out_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'VCS Outsider',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `vcs_prov_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'VCS Provider',
        role: 'PROVIDER',
        isActive: true,
        isEmailVerified: true,
      },
    ]);

    customerId = String(customer._id);
    outsiderId = String(outsider._id);
    providerId = String(provider._id);

    const company = await CompanyModel.create({
      name: `VCS Legal LLP ${stamp}`,
      slug: `vcs-legal-${stamp}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Mumbai',
      contactEmail: provider.email,
      authorizedRepresentative: { name: 'Partner', title: 'Partner', email: provider.email },
      ownerId: provider._id,
      verificationStatus: 'VERIFIED',
      isActive: true,
    });
    companyId = String(company._id);

    const doc = await MarketplaceDocumentModel.create({
      ownerId: customer._id,
      title: 'Shareholders Agreement Draft',
      fileName: `sha_${stamp}.pdf`,
      storageKey: `test/sha_${stamp}.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      contentBase64: Buffer.from('%PDF-1.4 sha').toString('base64'),
      visibility: 'PRIVATE',
    });
    docId = String(doc._id);

    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
    outsiderToken = createSessionToken({ id: outsiderId, email: outsider.email, role: 'CUSTOMER', fullName: outsider.fullName, tokenVersion: 0 });
    providerToken = createSessionToken({ id: providerId, email: provider.email, role: 'PROVIDER', fullName: provider.fullName, companyId, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [customerId, outsiderId, providerId].filter(Boolean) } }),
      CompanyModel.deleteMany({ _id: companyId ? [companyId] : [] }),
      ConsultationSessionModel.deleteMany({ _id: sessionId ? [sessionId] : [] }),
      ProviderConsultationScheduleModel.deleteMany({ userId: providerId }),
      MarketplaceDocumentModel.deleteMany({ _id: docId ? [docId] : [] }),
      NotificationModel.deleteMany({ userId: { $in: [customerId, providerId].filter(Boolean) } }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('books consultation, prevents double-booking, blocks outsiders, supports WebRTC join/signal, doc sharing & summary', async () => {
    const bookRes = await fetch(`${baseUrl}/api/v1/consultations/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        companyId,
        scheduledAt: futureTime,
        durationMinutes: 30,
        topic: 'Founders Agreement & Vesting Review',
      }),
    });
    expect(bookRes.status).toBe(201);
    const bookJson = await bookRes.json();
    sessionId = bookJson.data._id;
    roomToken = bookJson.data.roomToken;

    // Double booking blocked
    const dupRes = await fetch(`${baseUrl}/api/v1/consultations/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outsiderToken}` },
      body: JSON.stringify({
        companyId,
        scheduledAt: futureTime,
        durationMinutes: 30,
        topic: 'Conflicting booking',
      }),
    });
    expect(dupRes.status).toBe(409);

    // Outsider blocked from joining or viewing session
    const outJoin = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outsiderToken}` },
      body: JSON.stringify({ roomToken }),
    });
    expect(outJoin.status).toBe(403);

    // Customer & Provider join -> LIVE + WebRTC signal
    const custJoin = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ roomToken }),
    });
    expect(custJoin.status).toBe(200);
    expect((await custJoin.json()).data.iceServers.length).toBeGreaterThan(0);

    const provJoin = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({ roomToken }),
    });
    expect(provJoin.status).toBe(200);
    expect((await provJoin.json()).data.session.status).toBe('LIVE');

    const sigRes = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/signal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ signalType: 'offer', payload: { sdp: 'v=0...' } }),
    });
    expect(sigRes.status).toBe(200);

    // Share doc & verify provider can download
    const docShare = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ documentId: docId }),
    });
    expect(docShare.status).toBe(200);

    const provDl = await fetch(`${baseUrl}/api/v1/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(provDl.status).toBe(200);

    // Draft summary hidden from customer until published
    const draftSum = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({
        mainDiscussionPoints: 'Reviewed 4-year vesting with 1-year cliff.',
        customerRequirement: 'Founders agreement',
        recommendedNextSteps: 'Finalize cap table.',
        isPublishedToCustomer: false,
      }),
    });
    expect(draftSum.status).toBe(200);

    const custView1 = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect((await custView1.json()).data.summary).toBeUndefined();

    // Publish summary -> visible to customer
    await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({
        mainDiscussionPoints: 'Reviewed 4-year vesting with 1-year cliff.',
        customerRequirement: 'Founders agreement',
        recommendedNextSteps: 'Finalize cap table.',
        isPublishedToCustomer: true,
      }),
    });

    const custView2 = await fetch(`${baseUrl}/api/v1/consultations/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect((await custView2.json()).data.summary.mainDiscussionPoints).toContain('vesting');
  });
});
