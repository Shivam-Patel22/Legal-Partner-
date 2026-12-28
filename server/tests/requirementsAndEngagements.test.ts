import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import {
  RequirementModel,
  RequirementProposalModel,
  EngagementModel,
  EngagementLetterModel,
  MilestoneModel,
  RegulatoryApprovalModel,
} from '../src/models/engagement.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { ConversationModel } from '../src/models/conversation.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Phase 2 — Requirements, Proposals, Regulatory Gates, Conflict Checks & Engagements', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';

  let adminId = '';
  let customerId = '';
  let lawFirmUserId = '';
  let csFirmUserId = '';
  let lawFirmId = '';
  let csFirmId = '';

  let adminToken = '';
  let customerToken = '';
  let lawFirmToken = '';
  let csFirmToken = '';

  let openReqId = '';
  let invitedReqId = '';
  let proposalId = '';
  let engagementId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [admin, customer, lawUser, csUser] = await UserModel.create([
      {
        email: `p2_admin_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase2 Admin',
        role: 'PLATFORM_ADMIN',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `p2_cust_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase2 Customer',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `p2_law_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase2 Law Firm Owner',
        role: 'PROVIDER',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `p2_cs_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Phase2 CS Firm Owner',
        role: 'PROVIDER',
        isActive: true,
        isEmailVerified: true,
      },
    ]);

    adminId = String(admin._id);
    customerId = String(customer._id);
    lawFirmUserId = String(lawUser._id);
    csFirmUserId = String(csUser._id);

    const [lawFirm, csFirm] = await CompanyModel.create([
      {
        name: `Law Chambers ${stamp}`,
        slug: `law-chambers-${stamp}`,
        legalEntityType: 'Law Firm / LLP',
        professionalClassification: 'LAWYER_OR_LAW_FIRM',
        headquarters: 'Delhi',
        contactEmail: `p2_law_${stamp}@test.local`,
        authorizedRepresentative: {
          name: 'Advocate A',
          title: 'Partner',
          email: `p2_law_${stamp}@test.local`,
        },
        ownerId: lawUser._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
      {
        name: `Compliance CS LLP ${stamp}`,
        slug: `compliance-cs-${stamp}`,
        legalEntityType: 'Company Secretary Firm',
        professionalClassification: 'CS_OR_CA_FIRM',
        headquarters: 'Mumbai',
        contactEmail: `p2_cs_${stamp}@test.local`,
        authorizedRepresentative: {
          name: 'CS B',
          title: 'Partner',
          email: `p2_cs_${stamp}@test.local`,
        },
        ownerId: csUser._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    ]);

    lawFirmId = String(lawFirm._id);
    csFirmId = String(csFirm._id);

    adminToken = createSessionToken({ id: adminId, email: admin.email, role: 'PLATFORM_ADMIN', fullName: admin.fullName, tokenVersion: 0 });
    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
    lawFirmToken = createSessionToken({ id: lawFirmUserId, email: lawUser.email, role: 'PROVIDER', fullName: lawUser.fullName, companyId: lawFirmId, tokenVersion: 0 });
    csFirmToken = createSessionToken({ id: csFirmUserId, email: csUser.email, role: 'PROVIDER', fullName: csUser.fullName, companyId: csFirmId, tokenVersion: 0 });

    // Ensure ADVOCATE_OPEN_BIDDING is disabled by default
    await RegulatoryApprovalModel.deleteMany({ featureKey: 'ADVOCATE_OPEN_BIDDING' });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [adminId, customerId, lawFirmUserId, csFirmUserId].filter(Boolean) } }),
      CompanyModel.deleteMany({ _id: { $in: [lawFirmId, csFirmId].filter(Boolean) } }),
      RequirementModel.deleteMany({ _id: { $in: [openReqId, invitedReqId].filter(Boolean) } }),
      RequirementProposalModel.deleteMany({ requirementId: { $in: [openReqId, invitedReqId].filter(Boolean) } }),
      EngagementModel.deleteMany({ customerId: new mongoose.Types.ObjectId(customerId) }),
      EngagementLetterModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      MilestoneModel.deleteMany({ engagementId: engagementId ? new mongoose.Types.ObjectId(engagementId) : undefined }),
      ConversationModel.deleteMany({ customerId: new mongoose.Types.ObjectId(customerId) }),
      NotificationModel.deleteMany({ userId: { $in: [customerId, lawFirmUserId, csFirmUserId].filter(Boolean) } }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('blocks Law Firm open competitive bidding by default (BCI Rule 36), while allowing CS/CA firms and direct invitations', async () => {
    // 1. Customer creates an OPEN requirement
    const createRes = await fetch(`${baseUrl}/api/v1/requirements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        title: 'Annual Secretarial & ROC Compliance Retainer',
        serviceType: 'Corporate Compliance',
        description: 'Need end-to-end ROC filings, board resolutions, and annual return support.',
        jurisdiction: 'India',
        city: 'Mumbai',
        budgetMin: 15000,
        budgetMax: 30000,
      }),
    });
    expect(createRes.status).toBe(201);
    const createdJson = await createRes.json();
    openReqId = createdJson.data._id;

    // 2. Law Firm tries to bid on uninvited OPEN requirement -> blocked (403 REGULATORY_APPROVAL_REQUIRED)
    const lawBidRes = await fetch(`${baseUrl}/api/v1/requirements/${openReqId}/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${lawFirmToken}` },
      body: JSON.stringify({
        proposedFee: 22000,
        estimatedTimelineDays: 15,
        scopeSummary: 'Full compliance package.',
        deliverables: ['MGT-7', 'AOC-4'],
      }),
    });
    expect(lawBidRes.status).toBe(403);
    const lawBidJson = await lawBidRes.json();
    expect(lawBidJson.error?.code).toBe('REGULATORY_APPROVAL_REQUIRED');

    // 3. CS/CA Firm submits proposal on OPEN requirement -> allowed (201)
    const csBidRes = await fetch(`${baseUrl}/api/v1/requirements/${openReqId}/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${csFirmToken}` },
      body: JSON.stringify({
        proposedFee: 24000,
        estimatedTimelineDays: 14,
        scopeSummary: 'Complete ROC annual filings and secretarial audit review.',
        deliverables: ['AOC-4 Filing', 'MGT-7 Filing'],
        suggestedMilestones: [
          { title: 'Retainer & Document Review', amount: 12000 },
          { title: 'Final ROC Filing & Receipts', amount: 12000 },
        ],
      }),
    });
    expect(csBidRes.status).toBe(201);
    const csBidJson = await csBidRes.json();
    proposalId = csBidJson.data._id;

    // 4. Customer directly invites Law Firm on another requirement -> Law Firm CAN respond
    const invRes = await fetch(`${baseUrl}/api/v1/requirements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        title: 'Direct Commercial Contract Review',
        serviceType: 'Contract Drafting',
        description: 'Direct invitation to review SaaS MSA.',
        invitedCompanyIds: [lawFirmId],
      }),
    });
    expect(invRes.status).toBe(201);
    invitedReqId = (await invRes.json()).data._id;

    const lawInvitedRes = await fetch(`${baseUrl}/api/v1/requirements/${invitedReqId}/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${lawFirmToken}` },
      body: JSON.stringify({
        proposalType: 'INTEREST_EXPRESSION',
        proposedFee: 18000,
        estimatedTimelineDays: 7,
        scopeSummary: 'MSA redline and risk memo.',
        deliverables: ['Redlined MSA', 'Risk Summary'],
      }),
    });
    expect(lawInvitedRes.status).toBe(201);
  });

  it('requires conflict check clearance and mutual engagement letter acceptance before engagement becomes ACTIVE', async () => {
    // 1. Customer selects CS Firm proposal -> creates Engagement + Letter v1 + 2 Milestones
    const selectRes = await fetch(`${baseUrl}/api/v1/requirements/${openReqId}/proposals/${proposalId}/select`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(selectRes.status).toBe(201);
    const selectJson = await selectRes.json();
    engagementId = selectJson.data.engagement._id;
    expect(selectJson.data.engagement.status).toBe('AWAITING_ACCEPTANCE');

    // 2. Provider tries to accept before conflict check -> blocked
    const earlyAccept = await fetch(`${baseUrl}/api/v1/engagements/${engagementId}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${csFirmToken}` },
    });
    expect(earlyAccept.status).toBe(400);

    // 3. Provider clears conflict check
    const conflictRes = await fetch(`${baseUrl}/api/v1/engagements/${engagementId}/conflict-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${csFirmToken}` },
      body: JSON.stringify({ status: 'CLEARED', notes: 'No adverse party conflicts found.' }),
    });
    expect(conflictRes.status).toBe(200);

    // 4. Customer accepts letter -> still AWAITING_ACCEPTANCE
    const custAccept = await fetch(`${baseUrl}/api/v1/engagements/${engagementId}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(custAccept.status).toBe(200);
    expect((await custAccept.json()).data.engagement.status).toBe('AWAITING_ACCEPTANCE');

    // 5. Provider accepts letter -> becomes ACTIVE
    const provAccept = await fetch(`${baseUrl}/api/v1/engagements/${engagementId}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${csFirmToken}` },
    });
    expect(provAccept.status).toBe(200);
    const provJson = await provAccept.json();
    expect(provJson.data.engagement.status).toBe('ACTIVE');
    expect(provJson.data.letter.status).toBe('ACCEPTED');
  });

  it('requires reviewingAuthority metadata to enable Rule 36 regulatory approval gates', async () => {
    const failRes = await fetch(`${baseUrl}/api/v1/engagements/regulatory-approvals/ADVOCATE_OPEN_BIDDING`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isEnabled: true }),
    });
    expect(failRes.status).toBe(400);

    const listRes = await fetch(`${baseUrl}/api/v1/engagements/regulatory-approvals`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(Array.isArray(listJson.data)).toBe(true);
    expect(listJson.data.every((g: { isEnabled: boolean }) => g.isEnabled === false)).toBe(true);
  });
});
