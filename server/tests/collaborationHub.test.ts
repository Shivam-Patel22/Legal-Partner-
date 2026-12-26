import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import {
  CollaborationWorkspaceModel,
  WorkspaceMemberModel,
  WorkspaceTaskModel,
  WorkspaceDocumentModel,
  WorkspaceActivityModel,
} from '../src/models/collaborationWorkspace.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Feature 3 — Multi-Professional Collaboration Hub (Build Your Legal Team)', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';

  let ownerId = '';
  let prov1Id = '';
  let prov2Id = '';
  let company1Id = '';
  let company2Id = '';
  let ownerToken = '';
  let prov1Token = '';
  let prov2Token = '';
  let workspaceId = '';
  let docId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [owner, p1, p2] = await UserModel.create([
      { email: `col_own_${stamp}@test.local`, passwordHash: pw, fullName: 'Startup Founder', role: 'CUSTOMER', isActive: true, isEmailVerified: true },
      { email: `col_p1_${stamp}@test.local`, passwordHash: pw, fullName: 'Tax CA Firm', role: 'PROVIDER', isActive: true, isEmailVerified: true },
      { email: `col_p2_${stamp}@test.local`, passwordHash: pw, fullName: 'IP Law Firm', role: 'PROVIDER', isActive: true, isEmailVerified: true },
    ]);

    ownerId = String(owner._id);
    prov1Id = String(p1._id);
    prov2Id = String(p2._id);

    const [c1, c2] = await CompanyModel.create([
      {
        name: `Tax CA LLP ${stamp}`,
        slug: `tax-ca-${stamp}`,
        legalEntityType: 'CA Firm',
        professionalClassification: 'CS_OR_CA_FIRM',
        headquarters: 'Mumbai',
        contactEmail: p1.email,
        authorizedRepresentative: { name: 'CA 1', title: 'Partner', email: p1.email },
        ownerId: p1._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
      {
        name: `IP Chambers ${stamp}`,
        slug: `ip-chambers-${stamp}`,
        legalEntityType: 'Law Firm / LLP',
        professionalClassification: 'LAWYER_OR_LAW_FIRM',
        headquarters: 'Delhi',
        contactEmail: p2.email,
        authorizedRepresentative: { name: 'Adv 2', title: 'Partner', email: p2.email },
        ownerId: p2._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    ]);
    company1Id = String(c1._id);
    company2Id = String(c2._id);

    const doc = await MarketplaceDocumentModel.create({
      ownerId: owner._id,
      title: 'Confidential Cap Table & Tax Filing',
      fileName: `captable_${stamp}.pdf`,
      storageKey: `test/captable_${stamp}.pdf`,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      contentBase64: Buffer.from('%PDF-1.4 captable').toString('base64'),
      visibility: 'PRIVATE',
    });
    docId = String(doc._id);

    ownerToken = createSessionToken({ id: ownerId, email: owner.email, role: 'CUSTOMER', fullName: owner.fullName, tokenVersion: 0 });
    prov1Token = createSessionToken({ id: prov1Id, email: p1.email, role: 'PROVIDER', fullName: p1.fullName, companyId: company1Id, tokenVersion: 0 });
    prov2Token = createSessionToken({ id: prov2Id, email: p2.email, role: 'PROVIDER', fullName: p2.fullName, companyId: company2Id, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [ownerId, prov1Id, prov2Id].filter(Boolean) } }),
      CompanyModel.deleteMany({ _id: { $in: [company1Id, company2Id].filter(Boolean) } }),
      CollaborationWorkspaceModel.deleteMany({ _id: workspaceId ? [workspaceId] : [] }),
      WorkspaceMemberModel.deleteMany({ workspaceId: workspaceId || undefined }),
      WorkspaceTaskModel.deleteMany({ workspaceId: workspaceId || undefined }),
      WorkspaceDocumentModel.deleteMany({ workspaceId: workspaceId || undefined }),
      WorkspaceActivityModel.deleteMany({ workspaceId: workspaceId || undefined }),
      MarketplaceDocumentModel.deleteMany({ _id: docId ? [docId] : [] }),
      NotificationModel.deleteMany({ userId: { $in: [ownerId, prov1Id, prov2Id].filter(Boolean) } }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('creates workspace, invites multiple professionals, tracks task progress, and enforces per-document confidentiality', async () => {
    // 1. Create workspace
    const wsRes = await fetch(`${baseUrl}/api/v1/collaboration/workspaces`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        name: 'Series A & India Expansion',
        businessName: 'Nova LegalTech Pvt Ltd',
        description: 'Coordinating tax structuring, incorporation, and trademark filings.',
        objective: 'Complete entity setup and IP protection within 45 days.',
        categories: ['Taxation', 'Intellectual Property'],
      }),
    });
    expect(wsRes.status).toBe(201);
    workspaceId = (await wsRes.json()).data._id;

    // 2. Invite both verified firms
    const inv1 = await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ companyId: company1Id, responsibility: 'GST & Tax Structuring' }),
    });
    expect(inv1.status).toBe(201);
    const m1Id = (await inv1.json()).data._id;

    const inv2 = await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ companyId: company2Id, responsibility: 'Trademark & IP Filings' }),
    });
    expect(inv2.status).toBe(201);
    const m2Id = (await inv2.json()).data._id;

    // Both accept
    expect(
      (await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/invitations/${m1Id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prov1Token}` },
        body: JSON.stringify({ decision: 'ACCEPTED' }),
      })).status
    ).toBe(200);

    expect(
      (await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/invitations/${m2Id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prov2Token}` },
        body: JSON.stringify({ decision: 'ACCEPTED' }),
      })).status
    ).toBe(200);

    // 3. Create 2 tasks & complete 1 -> 50% progress
    const t1Res = await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'GST Registration', assignedUserId: prov1Id, priority: 'HIGH' }),
    });
    expect(t1Res.status).toBe(201);
    const t1Id = (await t1Res.json()).data._id;

    await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'TM-A Application', assignedUserId: prov2Id, priority: 'MEDIUM' }),
    });

    await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/tasks/${t1Id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prov1Token}` },
      body: JSON.stringify({ status: 'COMPLETED', completionNotes: 'GSTIN issued.' }),
    });

    // 4. Share confidential doc ONLY with prov1Id (Tax CA), NOT prov2Id (IP Firm)
    const shareRes = await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        documentId: docId,
        title: 'Confidential Tax & Cap Table',
        allowedMemberUserIds: [prov1Id],
      }),
    });
    expect(shareRes.status).toBe(201);

    // Prov1 sees doc & can download; Prov2 does NOT see doc & gets 403 on download
    const p1View = await (await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}`, {
      headers: { Authorization: `Bearer ${prov1Token}` },
    })).json();
    expect(p1View.data.progress.completionPercent).toBe(50);
    expect(p1View.data.documents.length).toBe(1);

    const p2View = await (await fetch(`${baseUrl}/api/v1/collaboration/workspaces/${workspaceId}`, {
      headers: { Authorization: `Bearer ${prov2Token}` },
    })).json();
    expect(p2View.data.documents.length).toBe(0);

    const p1Dl = await fetch(`${baseUrl}/api/v1/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${prov1Token}` },
    });
    expect(p1Dl.status).toBe(200);

    const p2Dl = await fetch(`${baseUrl}/api/v1/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${prov2Token}` },
    });
    expect(p2Dl.status).toBe(403);
  });
});
