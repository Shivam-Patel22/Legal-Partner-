import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../src/models/company.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { BookingModel, QuotationModel } from '../src/models/booking.model.js';
import { ReviewModel } from '../src/models/review.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { InvoiceModel, PaymentModel } from '../src/models/billing.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPasswordSync } from '../src/utils/crypto.js';

let serverUrl = '';
let serverInstance: ReturnType<typeof app.listen>;

const ts = Date.now();
const customerEmail = `mkt-cust-${ts}@test.local`;
const otherCustomerEmail = `mkt-cust2-${ts}@test.local`;
const providerEmail = `mkt-prov-${ts}@test.local`;
const adminEmail = `mkt-admin-${ts}@test.local`;

let customerToken = '';
let otherCustomerToken = '';
let providerToken = '';
let adminToken = '';

let customerId = '';
let otherCustomerId = '';
let providerId = '';
let adminId = '';

async function api(path: string, options: RequestInit = {}, token?: string) {
  const res = await fetch(`${serverUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

describe('Legal Partner Marketplace E2E & Security Isolation', () => {
  beforeAll(async () => {
    await connectDB();
    serverInstance = app.listen(0);
    const addr = serverInstance.address();
    const port = typeof addr === 'object' && addr ? addr.port : 5099;
    serverUrl = `http://127.0.0.1:${port}/api/v1`;

    const pwHash = hashPasswordSync('StrongTest!2026');
    const [cust, otherCust, prov, adm] = await Promise.all([
      UserModel.create({ email: customerEmail, passwordHash: pwHash, role: 'CUSTOMER', fullName: 'Test Customer', isActive: true }),
      UserModel.create({ email: otherCustomerEmail, passwordHash: pwHash, role: 'CUSTOMER', fullName: 'Other Customer', isActive: true }),
      UserModel.create({ email: providerEmail, passwordHash: pwHash, role: 'PROVIDER', fullName: 'Test Provider', isActive: true }),
      UserModel.create({ email: adminEmail, passwordHash: pwHash, role: 'PLATFORM_ADMIN', fullName: 'Test Admin', isActive: true }),
    ]);

    customerId = cust._id.toString();
    otherCustomerId = otherCust._id.toString();
    providerId = prov._id.toString();
    adminId = adm._id.toString();

    customerToken = createSessionToken({ id: customerId, email: customerEmail, role: 'CUSTOMER', fullName: 'Test Customer' });
    otherCustomerToken = createSessionToken({ id: otherCustomerId, email: otherCustomerEmail, role: 'CUSTOMER', fullName: 'Other Customer' });
    providerToken = createSessionToken({ id: providerId, email: providerEmail, role: 'PROVIDER', fullName: 'Test Provider' });
    adminToken = createSessionToken({ id: adminId, email: adminEmail, role: 'PLATFORM_ADMIN', fullName: 'Test Admin' });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [customerId, otherCustomerId, providerId, adminId] } }),
      CompanyModel.deleteMany({ ownerId: providerId }),
      CompanyMembershipModel.deleteMany({ userId: providerId }),
      ServiceListingModel.deleteMany({ createdBy: providerId }),
      BookingModel.deleteMany({ customerId: { $in: [customerId, otherCustomerId] } }),
      QuotationModel.deleteMany({ customerId: { $in: [customerId, otherCustomerId] } }),
      ReviewModel.deleteMany({ customerId }),
      MarketplaceDocumentModel.deleteMany({ ownerId: { $in: [customerId, providerId] } }),
      InvoiceModel.deleteMany({ customerId }),
      PaymentModel.deleteMany({ customerId }),
    ]);
    await new Promise<void>((resolve) => serverInstance.close(() => resolve()));
  });

  it('seeds and serves hierarchical legal service categories', async () => {
    const res = await api('/categories');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(18);
    expect(res.body.data[0].subcategories.length).toBeGreaterThan(0);
  });

  it('runs complete provider onboarding, admin verification, service publishing, booking, quotation, completion, and review flow with strict isolation', async () => {
    const catRes = await api('/categories');
    const categoryId = catRes.body.data[0]._id;
    const subcategoryId = catRes.body.data[0].subcategories[0]._id;

    // 1. Provider registers company (starts as DRAFT, hidden from public)
    const compRes = await api(
      '/companies',
      {
        method: 'POST',
        body: JSON.stringify({
          name: `Apex Legal Services ${ts}`,
          legalEntityType: 'Law Firm / LLP',
          headquarters: 'Mumbai',
          locations: ['Mumbai', 'Delhi'],
          contactEmail: providerEmail,
          authorizedRepresentative: { name: 'Test Provider', title: 'Managing Partner', email: providerEmail },
          practiceAreas: ['Corporate Law', 'Incorporation'],
          categoryIds: [categoryId],
        }),
      },
      providerToken
    );
    expect(compRes.status).toBe(201);
    const companyId = compRes.body.data._id;
    const companySlug = compRes.body.data.slug;

    // Public profile must return 404 before verification
    const unverifiedPublic = await api(`/companies/${companySlug}`);
    expect(unverifiedPublic.status).toBe(404);

    // 2. Submit verification
    const submitVer = await api(
      '/companies/me/submit-verification',
      { method: 'POST', body: JSON.stringify({ registrationNumber: 'LLP-12345' }) },
      providerToken
    );
    expect(submitVer.status).toBe(200);
    expect(submitVer.body.data.verificationStatus).toBe('SUBMITTED');

    // Non-admin cannot verify
    const forbiddenVerify = await api(
      `/marketplace-admin/providers/${companyId}/verify`,
      { method: 'PATCH', body: JSON.stringify({ status: 'VERIFIED' }) },
      customerToken
    );
    expect(forbiddenVerify.status).toBe(403);

    // Admin verifies company
    const adminVerify = await api(
      `/marketplace-admin/providers/${companyId}/verify`,
      { method: 'PATCH', body: JSON.stringify({ status: 'VERIFIED', notes: 'Bar registration verified' }) },
      adminToken
    );
    expect(adminVerify.status).toBe(200);
    expect(adminVerify.body.data.verificationStatus).toBe('VERIFIED');

    // 3. Provider creates two independent services (starts PENDING_APPROVAL)
    const svc1Res = await api(
      '/services',
      {
        method: 'POST',
        body: JSON.stringify({
          title: `Private Limited Incorporation ${ts}`,
          categoryId,
          subcategoryId,
          shortDescription: 'End-to-end company incorporation and statutory filings.',
          detailedDescription: 'Complete incorporation package including DIN, DSC, MOA, AOA, and Certificate of Incorporation.',
          scopeOfWork: ['Name approval', 'MOA & AOA drafting'],
          deliverables: ['Certificate of Incorporation', 'PAN & TAN'],
          pricingModel: 'FIXED',
          price: 15000,
          currency: 'INR',
          estimatedDeliveryDays: 10,
          publish: true,
        }),
      },
      providerToken
    );
    expect(svc1Res.status).toBe(201);
    expect(svc1Res.body.data.status).toBe('PENDING_APPROVAL');
    const svc1Id = svc1Res.body.data._id;
    const svc1Slug = svc1Res.body.data.slug;

    // Unapproved service must not appear publicly
    const unapprovedPublic = await api(`/services/${svc1Slug}`);
    expect(unapprovedPublic.status).toBe(404);

    // Admin approves service
    const approveSvc = await api(
      `/marketplace-admin/services/${svc1Id}/moderate`,
      { method: 'PATCH', body: JSON.stringify({ status: 'ACTIVE', isFeatured: true }) },
      adminToken
    );
    expect(approveSvc.status).toBe(200);

    // Public discovery now shows the service
    const publicSearch = await api(`/services?search=${ts}`);
    expect(publicSearch.status).toBe(200);
    expect(publicSearch.body.data.items.length).toBe(1);

    // 4. Customer uploads a document and submits a custom quotation request
    const docRes = await api(
      '/documents',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Founder ID Proof',
          fileName: 'id-proof.txt',
          mimeType: 'text/plain',
          contentBase64: Buffer.from('Confidential ID Proof Content').toString('base64'),
          visibility: 'BOOKING_PARTICIPANTS',
        }),
      },
      customerToken
    );
    expect(docRes.status).toBe(201);
    const docId = docRes.body.data._id;

    const bookingRes = await api(
      '/bookings',
      {
        method: 'POST',
        body: JSON.stringify({
          serviceId: svc1Id,
          requirementsSummary: 'Need incorporation for 3 founders with custom ESOP clause.',
          documentIds: [docId],
          requestType: 'QUOTATION',
        }),
      },
      customerToken
    );
    expect(bookingRes.status).toBe(201);
    const bookingId = bookingRes.body.data._id;

    // 5. Security isolation: another customer cannot read booking or download document
    const otherCustRead = await api(`/bookings/${bookingId}`, {}, otherCustomerToken);
    expect(otherCustRead.status).toBe(403);

    const otherCustDoc = await fetch(`${serverUrl}/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
    });
    expect(otherCustDoc.status).toBe(403);

    // 6. Provider sends quotation -> Customer accepts -> Invoice & PENDING_INTEGRATION payment created
    const quoteRes = await api(
      `/bookings/${bookingId}/quotations`,
      {
        method: 'POST',
        body: JSON.stringify({
          amount: 22000,
          currency: 'INR',
          estimatedDeliveryDays: 12,
          scopeNotes: 'Includes custom ESOP shareholder addendum.',
          deliverables: ['COI', 'ESOP Clause'],
        }),
      },
      providerToken
    );
    expect(quoteRes.status).toBe(201);
    const quotationId = quoteRes.body.data._id;

    const acceptRes = await api(
      `/bookings/quotations/${quotationId}/respond`,
      { method: 'POST', body: JSON.stringify({ action: 'ACCEPT' }) },
      customerToken
    );
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.booking.status).toBe('ACCEPTED');
    expect(acceptRes.body.data.booking.agreedPrice).toBe(22000);

    // Verify invoice & pending-integration payment
    const billRes = await api('/documents/billing/my', {}, customerToken);
    expect(billRes.status).toBe(200);
    expect(billRes.body.data.invoices.length).toBe(1);
    expect(billRes.body.data.payments[0].status).toBe('PENDING_INTEGRATION');

    // 7. Provider completes booking -> Customer submits review -> Duplicate review blocked
    await api(`/bookings/${bookingId}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'IN_PROGRESS' }) }, providerToken);
    const completeRes = await api(`/bookings/${bookingId}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'COMPLETED' }) }, providerToken);
    expect(completeRes.status).toBe(200);

    const revRes = await api(
      '/reviews',
      {
        method: 'POST',
        body: JSON.stringify({
          bookingId,
          overallRating: 5,
          serviceRating: 5,
          comment: 'Very clear process and timely delivery of incorporation documents.',
        }),
      },
      customerToken
    );
    expect(revRes.status).toBe(201);

    const dupRev = await api(
      '/reviews',
      {
        method: 'POST',
        body: JSON.stringify({
          bookingId,
          overallRating: 4,
          serviceRating: 4,
          comment: 'Duplicate review attempt should fail.',
        }),
      },
      customerToken
    );
    expect(dupRev.status).toBe(409);
  });
});
