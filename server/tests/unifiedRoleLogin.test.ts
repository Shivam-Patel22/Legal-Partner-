import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { ConsultantProfileModel } from '../src/models/consultant.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Unified single-login authentication across all roles', () => {
  const stamp = Date.now();
  const password = 'ValidPassword123!';
  const emails = {
    customer: `uni-cust-${stamp}@mylegalteam.cv`,
    provider: `uni-prov-${stamp}@mylegalteam.cv`,
    consultantPending: `uni-con-p-${stamp}@mylegalteam.cv`,
    consultantApproved: `uni-con-a-${stamp}@mylegalteam.cv`,
    admin: `uni-adm-${stamp}@mylegalteam.cv`,
    suspended: `uni-susp-${stamp}@mylegalteam.cv`,
  };

  let server: Server;
  let baseUrl = '';
  const createdUserIds: string[] = [];
  let docId = '';
  let prevBrevo: string | undefined;
  let prevForceOtp: string | undefined;

  async function loginAs(email: string, pwd = password) {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd }),
    });
    const body = (await res.json()) as {
      success: boolean;
      data?: { user?: { id: string; email: string; role: string }; token?: string };
      error?: { code: string; message: string };
    };
    return { status: res.status, body };
  }

  beforeAll(async () => {
    await connectDB();
    prevBrevo = process.env.BREVO_API_KEY;
    prevForceOtp = process.env.FORCE_EMAIL_OTP;
    delete process.env.BREVO_API_KEY;
    delete process.env.FORCE_EMAIL_OTP;

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const pwdHash = await hashPassword(password);
    const [cust, prov, conP, conA, adm, susp] = await Promise.all([
      UserModel.create({ fullName: 'Cust', email: emails.customer, passwordHash: pwdHash, role: 'CUSTOMER', isActive: true }),
      UserModel.create({ fullName: 'Prov', email: emails.provider, passwordHash: pwdHash, role: 'PROVIDER', isActive: true }),
      UserModel.create({ fullName: 'ConP', email: emails.consultantPending, passwordHash: pwdHash, role: 'LEGAL_CONSULTANT', isActive: true }),
      UserModel.create({ fullName: 'ConA', email: emails.consultantApproved, passwordHash: pwdHash, role: 'LEGAL_CONSULTANT', isActive: true }),
      UserModel.create({ fullName: 'Adm', email: emails.admin, passwordHash: pwdHash, role: 'PLATFORM_ADMIN', isActive: true }),
      UserModel.create({ fullName: 'Susp', email: emails.suspended, passwordHash: pwdHash, role: 'CUSTOMER', isActive: true, isSuspended: true, suspendedReason: 'Policy violation' }),
    ]);

    createdUserIds.push(
      String(cust._id),
      String(prov._id),
      String(conP._id),
      String(conA._id),
      String(adm._id),
      String(susp._id)
    );

    const doc = await MarketplaceDocumentModel.create({
      ownerId: conP._id,
      title: 'ID',
      fileName: 'id.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12,
      storageKey: `uni_doc_${stamp}`,
      contentBase64: Buffer.from('%PDF-1.4\n%%EOF').toString('base64'),
      visibility: 'ADMIN_VERIFICATION',
    });
    docId = String(doc._id);

    await Promise.all([
      ConsultantProfileModel.create({
        userId: conP._id,
        name: 'Pending Consultant',
        email: emails.consultantPending,
        phone: '+919999999901',
        expertise: ['Tax'],
        yearsOfExperience: 5,
        bio: 'Tax consultant awaiting administrator verification.',
        hourlyRate: 2000,
        documentId: doc._id,
        status: 'pending',
      }),
      ConsultantProfileModel.create({
        userId: conA._id,
        name: 'Approved Consultant',
        email: emails.consultantApproved,
        phone: '+919999999902',
        expertise: ['Corporate'],
        yearsOfExperience: 8,
        bio: 'Approved corporate legal consultant ready for bookings.',
        hourlyRate: 3000,
        documentId: doc._id,
        status: 'approved',
      }),
    ]);
  });

  afterAll(async () => {
    if (prevBrevo !== undefined) process.env.BREVO_API_KEY = prevBrevo;
    if (prevForceOtp !== undefined) process.env.FORCE_EMAIL_OTP = prevForceOtp;

    await ConsultantProfileModel.deleteMany({ userId: { $in: createdUserIds } });
    if (docId) await MarketplaceDocumentModel.deleteOne({ _id: docId });
    await UserModel.deleteMany({ _id: { $in: createdUserIds } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  });

  it('authenticates Customer, Provider, Approved Consultant, and Admin via one login endpoint and returns DB roles', async () => {
    const c = await loginAs(emails.customer);
    expect(c.status).toBe(200);
    expect(c.body.data?.user?.role).toBe('CUSTOMER');

    const p = await loginAs(emails.provider);
    expect(p.status).toBe(200);
    expect(p.body.data?.user?.role).toBe('PROVIDER');

    const ca = await loginAs(emails.consultantApproved);
    expect(ca.status).toBe(200);
    expect(ca.body.data?.user?.role).toBe('LEGAL_CONSULTANT');
    const caAccess = await fetch(`${baseUrl}/api/v1/consultants/me/access`, {
      headers: { Authorization: `Bearer ${ca.body.data?.token}` },
    });
    expect(caAccess.status).toBe(200);

    const a = await loginAs(emails.admin);
    expect(a.status).toBe(200);
    expect(a.body.data?.user?.role).toBe('PLATFORM_ADMIN');
  });

  it('enforces pending consultant restriction, invalid credentials, suspended accounts, and logout', async () => {
    const cp = await loginAs(emails.consultantPending);
    expect(cp.status).toBe(200);
    expect(cp.body.data?.user?.role).toBe('LEGAL_CONSULTANT');

    const cpAccess = await fetch(`${baseUrl}/api/v1/consultants/me/access`, {
      headers: { Authorization: `Bearer ${cp.body.data?.token}` },
    });
    expect(cpAccess.status).toBe(403);

    const cpStatus = await fetch(`${baseUrl}/api/v1/consultants/me/status`, {
      headers: { Authorization: `Bearer ${cp.body.data?.token}` },
    });
    expect(cpStatus.status).toBe(200);

    const bad = await loginAs(emails.customer, 'WrongPassword!');
    expect(bad.status).toBe(401);

    const susp = await loginAs(emails.suspended);
    expect(susp.status).toBe(403);
    expect(susp.body.error?.code).toBe('ACCOUNT_SUSPENDED');

    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cp.body.data?.token}` },
    });
    expect(logoutRes.status).toBe(200);
  });
});
