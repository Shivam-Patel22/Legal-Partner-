import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { CompanyMembershipModel, CompanyModel } from '../src/models/company.model.js';
import { BookingModel } from '../src/models/booking.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { ConversationModel } from '../src/models/conversation.model.js';
import { NotificationModel } from '../src/models/notification.model.js';
import { createSessionToken } from '../src/utils/token.js';

const PDF_BASE64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n').toString('base64');
const PNG_BASE64 = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]).toString('base64');

describe('Simplified Booking & Document Upload Flow', () => {
  let server: Server;
  let baseUrl = '';
  let customerToken = '';
  let providerToken = '';
  let adminToken = '';
  let testServiceId = '';

  const createdBookingIds: string[] = [];
  const createdDocIds: string[] = [];
  const createdUserIds: string[] = [];
  let createdCompanyId: string | null = null;
  let createdServiceId: string | null = null;
  let createdMembershipId: string | null = null;

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const suffix = Date.now();

    let customer = await UserModel.findOne({ role: 'CUSTOMER', isActive: true }).lean();
    if (!customer) {
      const createdCustomer = await UserModel.create({
        email: `sbf-cust-${suffix}@test.local`,
        passwordHash: 'salt:hash',
        fullName: 'Simplified Booking Test Customer',
        role: 'CUSTOMER',
        isActive: true,
      });
      createdUserIds.push(String(createdCustomer._id));
      customer = createdCustomer.toObject();
    }

    let admin = await UserModel.findOne({ role: { $in: ['SUPER_ADMIN', 'PLATFORM_ADMIN', 'ADMIN'] }, isActive: true }).lean();
    if (!admin) {
      const createdAdmin = await UserModel.create({
        email: `sbf-admin-${suffix}@test.local`,
        passwordHash: 'salt:hash',
        fullName: 'Simplified Booking Test Admin',
        role: 'PLATFORM_ADMIN',
        isActive: true,
      });
      createdUserIds.push(String(createdAdmin._id));
      admin = createdAdmin.toObject();
    }

    let providerUser = await UserModel.findOne({
      role: { $in: ['PROVIDER_ADMIN', 'COMPANY_ADMIN', 'SERVICE_PROVIDER'] },
      isActive: true,
    }).lean();
    if (!providerUser) {
      const createdProvider = await UserModel.create({
        email: `sbf-prov-${suffix}@test.local`,
        passwordHash: 'salt:hash',
        fullName: 'Simplified Booking Test Provider',
        role: 'PROVIDER_ADMIN',
        isActive: true,
      });
      createdUserIds.push(String(createdProvider._id));
      providerUser = createdProvider.toObject();
    }

    const company = await CompanyModel.create({
      ownerId: providerUser._id,
      name: `[TEST] Legal Firm ${suffix}`,
      slug: `test-legal-firm-${suffix}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Mumbai',
      contactEmail: `firm-${suffix}@test.local`,
      authorizedRepresentative: {
        name: 'Test Rep',
        title: 'Partner',
        email: `rep-${suffix}@test.local`,
      },
      verificationStatus: 'VERIFIED',
      isActive: true,
    });
    createdCompanyId = String(company._id);

    if (!providerUser.companyId) {
      await UserModel.updateOne({ _id: providerUser._id }, { companyId: company._id });
    }

    const membership = await CompanyMembershipModel.create({
      companyId: company._id,
      userId: providerUser._id,
      role: 'COMPANY_ADMIN',
      status: 'ACTIVE',
    });
    createdMembershipId = String(membership._id);

    const createdService = await ServiceListingModel.create({
      companyId: company._id,
      createdBy: providerUser._id,
      title: `[TEST] Contract Review ${suffix}`,
      slug: `test-contract-review-${suffix}`,
      shortDescription: 'Test legal service listing',
      detailedDescription: 'Detailed test legal service listing',
      pricingModel: 'FIXED',
      price: 5000,
      currency: 'INR',
      status: 'ACTIVE',
    });
    createdServiceId = String(createdService._id);
    const service = createdService.toObject();

    expect(customer).toBeTruthy();
    expect(admin).toBeTruthy();
    expect(service).toBeTruthy();
    expect(providerUser).toBeTruthy();

    testServiceId = String(service._id);

    customerToken = createSessionToken({
      id: String(customer._id),
      email: customer.email,
      role: customer.role,
      fullName: customer.fullName || 'Customer User',
    });

    providerToken = createSessionToken({
      id: String(providerUser._id),
      email: providerUser.email,
      role: providerUser.role,
      fullName: providerUser.fullName || 'Provider User',
      companyId: String(company._id),
    });

    adminToken = createSessionToken({
      id: String(admin._id),
      email: admin.email,
      role: admin.role,
      fullName: admin.fullName || 'Admin User',
    });
  });

  afterAll(async () => {
    if (createdBookingIds.length > 0) {
      const bookingObjectIds = createdBookingIds.map((id) => new mongoose.Types.ObjectId(id));
      await BookingModel.deleteMany({ _id: { $in: bookingObjectIds } });
      await ConversationModel.deleteMany({ bookingId: { $in: bookingObjectIds } });
      await NotificationModel.deleteMany({ 'metadata.bookingId': { $in: createdBookingIds } });
    }
    if (createdDocIds.length > 0) {
      const docObjectIds = createdDocIds.map((id) => new mongoose.Types.ObjectId(id));
      await MarketplaceDocumentModel.deleteMany({ _id: { $in: docObjectIds } });
    }
    if (createdServiceId) {
      await ServiceListingModel.deleteOne({ _id: new mongoose.Types.ObjectId(createdServiceId) });
    }
    if (createdMembershipId) {
      await CompanyMembershipModel.deleteOne({ _id: new mongoose.Types.ObjectId(createdMembershipId) });
    }
    if (createdCompanyId) {
      await CompanyModel.deleteOne({ _id: new mongoose.Types.ObjectId(createdCompanyId) });
    }
    if (createdUserIds.length > 0) {
      await UserModel.deleteMany({ _id: { $in: createdUserIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('rejects unsupported MIME types and spoofed magic bytes on document upload', async () => {
    const badMimeRes = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        title: '[TEST] executable',
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        contentBase64: Buffer.from('MZtest').toString('base64'),
        visibility: 'BOOKING_PARTICIPANTS',
      }),
    });
    expect(badMimeRes.status).toBe(400);

    const spoofedPdfRes = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        title: '[TEST] spoofed pdf',
        fileName: 'fake.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('not-a-pdf-header').toString('base64'),
        visibility: 'BOOKING_PARTICIPANTS',
      }),
    });
    expect(spoofedPdfRes.status).toBe(400);
  });

  it('uploads valid PDF & PNG documents and supports comment-only, document-only, combined, and idempotent bookings', async () => {
    const pdfRes = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        title: '[TEST] Incorporation Brief',
        fileName: 'brief.pdf',
        mimeType: 'application/pdf',
        contentBase64: PDF_BASE64,
        visibility: 'BOOKING_PARTICIPANTS',
      }),
    });
    expect(pdfRes.status).toBe(201);
    const pdfJson = (await pdfRes.json()) as { data: { _id: string } };
    const pdfDocId = pdfJson.data._id;
    createdDocIds.push(pdfDocId);

    const pngRes = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        title: '[TEST] ID Proof',
        fileName: 'id-proof.png',
        mimeType: 'image/png',
        contentBase64: PNG_BASE64,
        visibility: 'BOOKING_PARTICIPANTS',
      }),
    });
    expect(pngRes.status).toBe(201);
    const pngJson = (await pngRes.json()) as { data: { _id: string } };
    const pngDocId = pngJson.data._id;
    createdDocIds.push(pngDocId);

    // Allow booking when both comment and documents are omitted (both optional)
    const emptyRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        serviceId: testServiceId,
        requirementsSummary: '   ',
        documentIds: [],
        requestType: 'BOOKING',
        idempotencyKey: `test-empty-optional-${Date.now()}`,
      }),
    });
    expect(emptyRes.status).toBe(201);
    const emptyJson = (await emptyRes.json()) as { data: { _id: string; requirementsSummary: string } };
    createdBookingIds.push(emptyJson.data._id);
    expect(emptyJson.data.requirementsSummary).toBe('No additional requirements provided.');

    // 1. Comment-only booking
    const commentOnlyRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        serviceId: testServiceId,
        requirementsSummary: '[TEST] Need assistance drafting our SaaS vendor agreement.',
        documentIds: [],
        requestType: 'BOOKING',
        idempotencyKey: `test-comment-only-${Date.now()}`,
      }),
    });
    expect(commentOnlyRes.status).toBe(201);
    const commentOnlyJson = (await commentOnlyRes.json()) as { data: { _id: string; requirementsSummary: string } };
    createdBookingIds.push(commentOnlyJson.data._id);
    expect(commentOnlyJson.data.requirementsSummary).toContain('SaaS vendor agreement');

    // 2. Document-only booking
    const docOnlyRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        serviceId: testServiceId,
        requirementsSummary: '',
        documentIds: [pdfDocId],
        requestType: 'BOOKING',
        idempotencyKey: `test-doc-only-${Date.now()}`,
      }),
    });
    expect(docOnlyRes.status).toBe(201);
    const docOnlyJson = (await docOnlyRes.json()) as {
      data: { _id: string; requirementsSummary: string; documentIds: string[] };
    };
    createdBookingIds.push(docOnlyJson.data._id);
    expect(docOnlyJson.data.requirementsSummary).toBe('Supporting documents attached.');
    expect(docOnlyJson.data.documentIds.map(String)).toContain(pdfDocId);

    // 3. Comment + multiple documents + duplicate idempotency check
    const idemKey = `test-both-${Date.now()}`;
    const bothRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        serviceId: testServiceId,
        requirementsSummary: '[TEST] Review attached brief and ID proof.',
        documentIds: [pdfDocId, pngDocId],
        requestType: 'BOOKING',
        idempotencyKey: idemKey,
      }),
    });
    expect(bothRes.status).toBe(201);
    const bothJson = (await bothRes.json()) as { data: { _id: string; documentIds: string[] } };
    createdBookingIds.push(bothJson.data._id);
    expect(bothJson.data.documentIds).toHaveLength(2);

    const dupRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        serviceId: testServiceId,
        requirementsSummary: '[TEST] Review attached brief and ID proof.',
        documentIds: [pdfDocId, pngDocId],
        requestType: 'BOOKING',
        idempotencyKey: idemKey,
      }),
    });
    expect(dupRes.status).toBe(200);
    const dupJson = (await dupRes.json()) as { duplicate: boolean; data: { _id: string } };
    expect(dupJson.duplicate).toBe(true);
    expect(dupJson.data._id).toBe(bothJson.data._id);

    // Verify visibility across Customer, Provider, and Admin endpoints
    const myRes = await fetch(`${baseUrl}/api/v1/bookings/my`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(myRes.status).toBe(200);
    const myJson = (await myRes.json()) as { data: Array<{ _id: string }> };
    const myIds = myJson.data.map((b) => String(b._id));
    expect(myIds).toContain(commentOnlyJson.data._id);
    expect(myIds).toContain(docOnlyJson.data._id);
    expect(myIds).toContain(bothJson.data._id);

    const companyRes = await fetch(`${baseUrl}/api/v1/bookings/company`, {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(companyRes.status).toBe(200);
    const companyJson = (await companyRes.json()) as { data: Array<{ _id: string }> };
    const companyIds = companyJson.data.map((b) => String(b._id));
    expect(companyIds).toContain(bothJson.data._id);

    const adminRes = await fetch(`${baseUrl}/api/v1/marketplace-admin/bookings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminRes.status).toBe(200);
    const adminJson = (await adminRes.json()) as { data: Array<{ _id: string }> };
    const adminIds = adminJson.data.map((b) => String(b._id));
    expect(adminIds).toContain(bothJson.data._id);
  });
});
