import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CmsContactEnquiryModel } from '../src/models/cms.model.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Contact Enquiry Submission & Admin Panel Retrieval Flow', () => {
  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let customerToken = '';
  const createdEnquiryIds: string[] = [];

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const admin = await UserModel.findOne({ role: { $in: ['SUPER_ADMIN', 'PLATFORM_ADMIN'] }, isActive: true }).lean();
    const customer = await UserModel.findOne({ role: 'CUSTOMER', isActive: true }).lean();

    adminToken = createSessionToken({
      id: admin?._id ? String(admin._id) : new mongoose.Types.ObjectId().toString(),
      email: admin?.email || 'superadmin@test.local',
      role: admin?.role || 'SUPER_ADMIN',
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
    if (createdEnquiryIds.length > 0) {
      await CmsContactEnquiryModel.deleteMany({
        _id: { $in: createdEnquiryIds.map((id) => new mongoose.Types.ObjectId(id)) },
      });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('validates contact enquiry payloads and enforces admin-only retrieval', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/v1/cms/contact-enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'not-an-email',
        subject: 'Hi',
        message: 'Short',
        privacyAccepted: false,
      }),
    });
    expect(invalidRes.status).toBe(400);

    const unauthAdminRes = await fetch(`${baseUrl}/api/v1/cms-admin/enquiries`);
    expect(unauthAdminRes.status).toBe(401);

    const custAdminRes = await fetch(`${baseUrl}/api/v1/cms-admin/enquiries`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(custAdminRes.status).toBe(403);
  });

  it('persists a submitted contact enquiry in MongoDB and returns it in Admin Panel enquiries', async () => {
    const uniqueSuffix = Date.now();
    const payload = {
      name: 'Test Contact User',
      email: `contact-test-${uniqueSuffix}@example.com`,
      phone: '+91 9876543210',
      subject: `[General Enquiry] Test Subject ${uniqueSuffix}`,
      message: 'This is a detailed test contact enquiry verifying database persistence and Admin Panel visibility.',
      privacyAccepted: true,
    };

    const submitRes = await fetch(`${baseUrl}/api/v1/cms/contact-enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(submitRes.status).toBe(201);
    const submitJson = (await submitRes.json()) as {
      success: boolean;
      data: { _id: string; createdAt: string };
    };
    expect(submitJson.success).toBe(true);
    expect(submitJson.data._id).toBeTruthy();
    expect(submitJson.data.createdAt).toBeTruthy();
    createdEnquiryIds.push(submitJson.data._id);

    // Duplicate check within 2 minutes
    const dupRes = await fetch(`${baseUrl}/api/v1/cms/contact-enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(dupRes.status).toBe(409);

    // Admin fetches enquiries
    const listRes = await fetch(`${baseUrl}/api/v1/cms-admin/enquiries`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      success: boolean;
      data: Array<{
        _id: string;
        name: string;
        email: string;
        phone?: string;
        subject: string;
        message: string;
        status: string;
        createdAt: string;
      }>;
    };
    expect(listJson.success).toBe(true);
    const found = listJson.data.find((e) => String(e._id) === submitJson.data._id);
    expect(found).toBeTruthy();
    expect(found!.name).toBe(payload.name);
    expect(found!.email).toBe(payload.email);
    expect(found!.phone).toBe(payload.phone);
    expect(found!.subject).toBe(payload.subject);
    expect(found!.message).toBe(payload.message);
    expect(found!.status).toBe('NEW');

    // Admin updates status and verifies persistence
    const patchRes = await fetch(`${baseUrl}/api/v1/cms-admin/enquiries/${submitJson.data._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    expect(patchRes.status).toBe(200);

    const refreshRes = await fetch(`${baseUrl}/api/v1/cms-admin/enquiries`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(refreshRes.status).toBe(200);
    const refreshJson = (await refreshRes.json()) as {
      data: Array<{ _id: string; status: string }>;
    };
    const refreshed = refreshJson.data.find((e) => String(e._id) === submitJson.data._id);
    expect(refreshed?.status).toBe('IN_PROGRESS');
  });
});
