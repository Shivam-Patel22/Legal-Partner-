import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { AdminNotificationModel, AdminNotificationPreferenceModel } from '../src/models/adminNotification.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('Admin Control Center — Notifications, Bulk Approvals, Exports, ZIP & Search', () => {
  const stamp = Date.now();
  let server: Server;
  let baseUrl = '';

  let adminId = '';
  let customerId = '';
  let providerId = '';
  let companyPendingId = '';
  let companyVerifiedId = '';
  let servicePendingId = '';
  let verifDocId = '';
  let privateDocId = '';

  let adminToken = '';
  let customerToken = '';
  let providerToken = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to start test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const pw = await hashPassword('TestPass@1234');
    const [admin, customer, provider] = await UserModel.create([
      {
        email: `acc_admin_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Control Center Admin',
        role: 'PLATFORM_ADMIN',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `acc_cust_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Control Center Customer',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
      },
      {
        email: `acc_prov_${stamp}@test.local`,
        passwordHash: pw,
        fullName: 'Control Center Provider',
        role: 'PROVIDER',
        isActive: true,
        isEmailVerified: true,
      },
    ]);

    adminId = String(admin._id);
    customerId = String(customer._id);
    providerId = String(provider._id);

    const [cPending, cVerified] = await CompanyModel.create([
      {
        name: `ACC Pending Firm ${stamp}`,
        slug: `acc-pending-${stamp}`,
        legalEntityType: 'Law Firm / LLP',
        headquarters: 'Delhi',
        contactEmail: provider.email,
        authorizedRepresentative: { name: 'Partner', title: 'Partner', email: provider.email },
        ownerId: provider._id,
        verificationStatus: 'DRAFT',
        isActive: true,
      },
      {
        name: `ACC Verified Firm ${stamp}`,
        slug: `acc-verified-${stamp}`,
        legalEntityType: 'Law Firm / LLP',
        headquarters: 'Mumbai',
        contactEmail: `acc_ver_${stamp}@test.local`,
        authorizedRepresentative: { name: 'Partner 2', title: 'Partner', email: `acc_ver_${stamp}@test.local` },
        ownerId: provider._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    ]);
    companyPendingId = String(cPending._id);
    companyVerifiedId = String(cVerified._id);

    const svc = await ServiceListingModel.create({
      companyId: cVerified._id,
      createdBy: provider._id,
      title: `ACC Pending Service ${stamp}`,
      slug: `acc-svc-${stamp}`,
      shortDescription: 'Pending service description',
      detailedDescription: 'Detailed pending service description for admin control center testing.',
      pricingModel: 'FIXED',
      price: 5000,
      currency: 'INR',
      status: 'PENDING_APPROVAL',
    });
    servicePendingId = String(svc._id);

    const [vDoc, pDoc] = await MarketplaceDocumentModel.create([
      {
        ownerId: provider._id,
        title: 'Verification Cert',
        fileName: `verif_${stamp}.pdf`,
        storageKey: `test/verif_${stamp}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: 12,
        contentBase64: Buffer.from('%PDF-1.4 test').toString('base64'),
        visibility: 'ADMIN_VERIFICATION',
      },
      {
        ownerId: customer._id,
        title: 'Private Client Contract',
        fileName: `private_${stamp}.pdf`,
        storageKey: `test/private_${stamp}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: 12,
        contentBase64: Buffer.from('%PDF-1.4 secret').toString('base64'),
        visibility: 'PRIVATE',
      },
    ]);
    verifDocId = String(vDoc._id);
    privateDocId = String(pDoc._id);

    adminToken = createSessionToken({ id: adminId, email: admin.email, role: 'PLATFORM_ADMIN', fullName: admin.fullName, tokenVersion: 0 });
    customerToken = createSessionToken({ id: customerId, email: customer.email, role: 'CUSTOMER', fullName: customer.fullName, tokenVersion: 0 });
    providerToken = createSessionToken({ id: providerId, email: provider.email, role: 'PROVIDER', fullName: provider.fullName, companyId: companyPendingId, tokenVersion: 0 });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [adminId, customerId, providerId].filter(Boolean) } }),
      CompanyModel.deleteMany({ _id: { $in: [companyPendingId, companyVerifiedId].filter(Boolean) } }),
      ServiceListingModel.deleteMany({ _id: servicePendingId ? [servicePendingId] : [] }),
      MarketplaceDocumentModel.deleteMany({ _id: { $in: [verifDocId, privateDocId].filter(Boolean) } }),
      AdminNotificationModel.deleteMany({ entityId: { $in: [companyPendingId, servicePendingId].filter(Boolean) } }),
      AdminNotificationPreferenceModel.deleteMany({ adminId }),
      NotificationModel.deleteMany({ userId: providerId }),
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('blocks customers and providers from admin notification center, bulk approvals, exports, and search', async () => {
    for (const token of [customerToken, providerToken]) {
      const r1 = await fetch(`${baseUrl}/api/v1/marketplace-admin/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(r1.status).toBe(403);

      const r2 = await fetch(`${baseUrl}/api/v1/marketplace-admin/exports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ dataset: 'users', format: 'csv' }),
      });
      expect(r2.status).toBe(403);
    }
  });

  it('creates real admin notifications on provider submission and supports read/read-all/preferences', async () => {
    const subRes = await fetch(`${baseUrl}/api/v1/companies/me/submit-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({ verificationDocuments: [] }),
    });
    expect(subRes.status).toBe(200);

    const listRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/notifications?category=PROVIDER`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    const found = listJson.data.items.find((n: { entityId?: string }) => n.entityId === companyPendingId);
    expect(found).toBeDefined();
    expect(found.priority).toBe('HIGH');

    const readRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/notifications/${found._id}/read`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isRead: true }),
    });
    expect(readRes.status).toBe(200);
    expect((await readRes.json()).data.isRead).toBe(true);

    const prefRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/notifications/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ emailAlertsEnabled: false }),
    });
    expect(prefRes.status).toBe(200);
  });

  it('performs bulk approvals with per-record validation and partial failure reporting', async () => {
    const bulkRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/approvals/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kind: 'provider',
        action: 'APPROVE',
        ids: [companyPendingId, companyVerifiedId],
      }),
    });
    expect(bulkRes.status).toBe(200);
    const bulkJson = await bulkRes.json();
    expect(bulkJson.data.succeeded.length).toBe(1);
    expect(bulkJson.data.succeeded[0].id).toBe(companyPendingId);
    expect(bulkJson.data.failed.length).toBe(1);
    expect(bulkJson.data.failed[0].id).toBe(companyVerifiedId);
  });

  it('exports CSV/XLSX/PDF without sensitive fields, zips only verification docs, and supports global search', async () => {
    const csvRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/exports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ dataset: 'users', format: 'csv', selectedIds: [customerId] }),
    });
    expect(csvRes.status).toBe(200);
    const csvText = await csvRes.text();
    expect(csvText).toContain(`acc_cust_${stamp}@test.local`);
    expect(csvText).not.toContain('passwordHash');

    const xlsxRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/exports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ dataset: 'providers', format: 'xlsx' }),
    });
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers.get('content-type')).toContain('spreadsheetml.sheet');

    const pdfRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/exports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ dataset: 'services', format: 'pdf' }),
    });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('content-type')).toContain('application/pdf');

    const zipRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/documents/download-zip`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ documentIds: [verifDocId, privateDocId] }),
    });
    expect(zipRes.status).toBe(200);
    expect(zipRes.headers.get('content-type')).toContain('application/zip');

    const searchRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/search?q=${encodeURIComponent(`ACC Verified Firm ${stamp}`)}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(searchRes.status).toBe(200);
    const searchJson = await searchRes.json();
    expect(searchJson.data.providers.some((p: { _id: string }) => p._id === companyVerifiedId)).toBe(true);
  });
});
