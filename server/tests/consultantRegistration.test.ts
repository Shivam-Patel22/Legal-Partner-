import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { ConsultantProfileModel } from '../src/models/consultant.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Phase 1 — Consultant Registration, Private Document & Admin Approval', () => {
  const stamp = Date.now();
  const adminEmail = `cons-admin-${stamp}@mylegalteam.cv`;
  const customerEmail = `cons-cust-${stamp}@mylegalteam.cv`;
  const consultantEmail = `cons-user-${stamp}@mylegalteam.cv`;
  const validPdfBase64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF').toString('base64');

  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let customerToken = '';
  let consultantToken = '';
  let consultantUserId = '';
  let consultantProfileId = '';
  let documentId = '';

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

  beforeAll(async () => {
    await connectDB();

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const pwdHash = await hashPassword('ValidPass123!');
    const admin = await UserModel.create({
      fullName: 'Consultant Test Admin',
      email: adminEmail,
      passwordHash: pwdHash,
      role: 'PLATFORM_ADMIN',
      isActive: true,
    });
    const customer = await UserModel.create({
      fullName: 'Consultant Test Customer',
      email: customerEmail,
      passwordHash: pwdHash,
      role: 'CUSTOMER',
      isActive: true,
    });

    adminToken = createSessionToken({
      id: String(admin._id),
      email: admin.email,
      role: admin.role,
      fullName: admin.fullName,
      tokenVersion: 0,
    });
    customerToken = createSessionToken({
      id: String(customer._id),
      email: customer.email,
      role: customer.role,
      fullName: customer.fullName,
      tokenVersion: 0,
    });
  });

  afterAll(async () => {
    if (consultantUserId) {
      await ConsultantProfileModel.deleteMany({ userId: consultantUserId });
      await MarketplaceDocumentModel.deleteMany({ ownerId: consultantUserId });
      await NotificationModel.deleteMany({ userId: consultantUserId });
      await AuditLogModel.deleteMany({ resourceId: { $in: [consultantUserId, consultantProfileId] } });
      await UserModel.deleteOne({ _id: consultantUserId });
    }
    await UserModel.deleteMany({ email: { $in: [adminEmail, customerEmail, consultantEmail] } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  });

  it('rejects spoofed PDF magic bytes', async () => {
    const res = await apiJson('/api/v1/consultants/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Fake Doc User',
        email: `fake-${stamp}@mylegalteam.cv`,
        phone: '+919876543210',
        password: 'ValidPassword123!',
        expertise: 'Corporate Law',
        yearsOfExperience: 5,
        bio: 'Experienced corporate legal advisor focusing on M&A and compliance.',
        hourlyRate: 2500,
        document: {
          fileName: 'fake.pdf',
          mimeType: 'application/pdf',
          contentBase64: Buffer.from('not-a-real-pdf').toString('base64'),
        },
      }),
    });
    expect(res.status).toBe(400);
    expect(res.body?.error?.code).toBe('INVALID_FILE_CONTENT');
  });

  it('registers a consultant as pending with private document & enforces pending server gate', async () => {
    const prevOtp = process.env.BREVO_API_KEY;
    const prevForce = process.env.FORCE_EMAIL_OTP;
    delete process.env.BREVO_API_KEY;
    delete process.env.FORCE_EMAIL_OTP;

    try {
      const res = await apiJson('/api/v1/consultants/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Adv. Priya Sharma',
          email: consultantEmail,
          phone: '+919876543210',
          password: 'ValidPassword123!',
          expertise: 'Corporate Law, M&A',
          yearsOfExperience: 9,
          bio: 'Senior corporate counsel advising technology companies on M&A and governance.',
          hourlyRate: 3000,
          document: {
            fileName: 'bar-id.pdf',
            mimeType: 'application/pdf',
            contentBase64: validPdfBase64,
          },
        }),
      });

      expect(res.status).toBe(201);
      expect(res.body.data?.status).toBe('pending');
      expect(res.body.data?.user?.role).toBe('LEGAL_CONSULTANT');
      consultantUserId = String((res.body.data?.user as { id?: string } | undefined)?.id || '');
      consultantToken = String(res.body.data?.token || '');

      // Pending user can read /me/status
      const statusRes = await apiJson('/api/v1/consultants/me/status', { token: consultantToken });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data?.status).toBe('pending');

      // Pending user is blocked by server-side requireApprovedConsultant
      const gateRes = await apiJson('/api/v1/consultants/me/access', { token: consultantToken });
      expect(gateRes.status).toBe(403);
      expect(gateRes.body?.error?.code).toBe('CONSULTANT_NOT_APPROVED');
    } finally {
      if (prevOtp !== undefined) process.env.BREVO_API_KEY = prevOtp;
      if (prevForce !== undefined) process.env.FORCE_EMAIL_OTP = prevForce;
    }
  });

  it('prevents duplicate consultant email registration', async () => {
    const res = await apiJson('/api/v1/consultants/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Duplicate Consultant',
        email: consultantEmail,
        phone: '+919876543211',
        password: 'ValidPassword123!',
        expertise: 'IP Law',
        yearsOfExperience: 4,
        bio: 'Intellectual property specialist advising startups and creative agencies.',
        hourlyRate: 2000,
        document: {
          fileName: 'bar-id.pdf',
          mimeType: 'application/pdf',
          contentBase64: validPdfBase64,
        },
      }),
    });
    expect(res.status).toBe(409);
    expect(res.body?.error?.code).toBe('DUPLICATE_EMAIL');
  });

  it('keeps uploaded document private (403 for customer, 200 for admin) and enforces admin approval workflow', async () => {
    // Customer cannot list applications
    const custList = await apiJson('/api/v1/consultants/admin/applications', { token: customerToken });
    expect(custList.status).toBe(403);

    // Admin lists applications
    const adminList = await apiJson('/api/v1/consultants/admin/applications?status=pending', {
      token: adminToken,
    });
    expect(adminList.status).toBe(200);
    const appRow = (adminList.body.data as unknown as Array<Record<string, unknown>>).find(
      (a) => a.email === consultantEmail
    );
    expect(appRow).toBeDefined();
    consultantProfileId = String(appRow!._id);
    documentId = String((appRow!.documentId as { _id?: string } | undefined)?._id || '');
    expect(documentId).toBeTruthy();

    // Customer cannot download consultant's private verification document
    const custDoc = await fetch(`${baseUrl}/api/v1/documents/${documentId}/download`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(custDoc.status).toBe(403);

    // Admin can download private verification document
    const adminDoc = await fetch(`${baseUrl}/api/v1/documents/${documentId}/download`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminDoc.status).toBe(200);

    // Reject without reason fails
    const badReject = await apiJson(`/api/v1/consultants/admin/applications/${consultantProfileId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'rejected' }),
    });
    expect(badReject.status).toBe(400);

    // Reject with reason succeeds & server gate still blocks
    const rejectRes = await apiJson(`/api/v1/consultants/admin/applications/${consultantProfileId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'rejected', rejectionReason: 'Incomplete Bar Council ID' }),
    });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data?.status).toBe('rejected');

    const rejectedGate = await apiJson('/api/v1/consultants/me/access', { token: consultantToken });
    expect(rejectedGate.status).toBe(403);

    // Approve succeeds & server gate opens
    const approveRes = await apiJson(`/api/v1/consultants/admin/applications/${consultantProfileId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'approved' }),
    });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data?.status).toBe('approved');

    const approvedGate = await apiJson('/api/v1/consultants/me/access', { token: consultantToken });
    expect(approvedGate.status).toBe(200);

    // Suspend revokes tokenVersion and blocks gate
    const suspendRes = await apiJson(`/api/v1/consultants/admin/applications/${consultantProfileId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'suspended', rejectionReason: 'Compliance review' }),
    });
    expect(suspendRes.status).toBe(200);

    const suspendedGate = await apiJson('/api/v1/consultants/me/access', { token: consultantToken });
    expect(suspendedGate.status).toBe(401);
  });

  it('preserves existing Customer login on /api/v1/auth/login', async () => {
    const prevOtp = process.env.BREVO_API_KEY;
    const prevForce = process.env.FORCE_EMAIL_OTP;
    delete process.env.BREVO_API_KEY;
    delete process.env.FORCE_EMAIL_OTP;
    try {
      const loginRes = await apiJson('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: customerEmail, password: 'ValidPass123!' }),
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data?.user?.role).toBe('CUSTOMER');
    } finally {
      if (prevOtp !== undefined) process.env.BREVO_API_KEY = prevOtp;
      if (prevForce !== undefined) process.env.FORCE_EMAIL_OTP = prevForce;
    }
  });
});
