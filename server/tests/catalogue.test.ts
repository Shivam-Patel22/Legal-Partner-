import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { ensureDefaultCatalogueSeeded } from '../src/services/marketplaceSeed.service.js';
import { ServiceCatalogueModel, ServiceEnquiryModel } from '../src/models/serviceCatalogue.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import { UserModel } from '../src/models/user.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPasswordSync } from '../src/utils/crypto.js';

let serverUrl = '';
let serverInstance: ReturnType<typeof app.listen>;

const ts = Date.now();
let prov1Id = '';
let prov2Id = '';
let adminId = '';
let prov1Token = '';
let prov2Token = '';
let adminToken = '';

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

describe('10 Predefined Legal Services Catalogue E2E', () => {
  beforeAll(async () => {
    await connectDB();
    serverInstance = app.listen(0);
    const addr = serverInstance.address();
    const port = typeof addr === 'object' && addr ? addr.port : 5096;
    serverUrl = `http://127.0.0.1:${port}/api/v1`;

    const pw = hashPasswordSync('StrongTest!2026');
    const [p1, p2, adm] = await Promise.all([
      UserModel.create({ email: `cat-p1-${ts}@test.local`, passwordHash: pw, role: 'PROVIDER', fullName: 'Cat P1', isActive: true }),
      UserModel.create({ email: `cat-p2-${ts}@test.local`, passwordHash: pw, role: 'PROVIDER', fullName: 'Cat P2', isActive: true }),
      UserModel.create({ email: `cat-adm-${ts}@test.local`, passwordHash: pw, role: 'PLATFORM_ADMIN', fullName: 'Cat Admin', isActive: true }),
    ]);

    prov1Id = p1._id.toString();
    prov2Id = p2._id.toString();
    adminId = adm._id.toString();

    const [c1, c2] = await Promise.all([
      CompanyModel.create({
        name: `Cat Firm One ${ts}`,
        slug: `cat-firm-1-${ts}`,
        legalEntityType: 'Law Firm / LLP',
        headquarters: 'Mumbai',
        contactEmail: `cat-p1-${ts}@test.local`,
        authorizedRepresentative: { name: 'Cat P1', title: 'Partner', email: `cat-p1-${ts}@test.local` },
        ownerId: p1._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      }),
      CompanyModel.create({
        name: `Cat Firm Two ${ts}`,
        slug: `cat-firm-2-${ts}`,
        legalEntityType: 'Law Firm / LLP',
        headquarters: 'Ahmedabad',
        contactEmail: `cat-p2-${ts}@test.local`,
        authorizedRepresentative: { name: 'Cat P2', title: 'Partner', email: `cat-p2-${ts}@test.local` },
        ownerId: p2._id,
        verificationStatus: 'VERIFIED',
        isActive: true,
      }),
    ]);

    await Promise.all([
      UserModel.updateOne({ _id: p1._id }, { companyId: c1._id }),
      UserModel.updateOne({ _id: p2._id }, { companyId: c2._id }),
    ]);

    prov1Token = createSessionToken({ id: prov1Id, email: p1.email, role: 'PROVIDER', fullName: 'Cat P1', companyId: c1._id.toString() });
    prov2Token = createSessionToken({ id: prov2Id, email: p2.email, role: 'PROVIDER', fullName: 'Cat P2', companyId: c2._id.toString() });
    adminToken = createSessionToken({ id: adminId, email: adm.email, role: 'PLATFORM_ADMIN', fullName: 'Cat Admin' });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: { $in: [prov1Id, prov2Id, adminId] } }),
      CompanyModel.deleteMany({ ownerId: { $in: [prov1Id, prov2Id] } }),
      ServiceListingModel.deleteMany({ createdBy: { $in: [prov1Id, prov2Id] } }),
      ServiceCatalogueModel.deleteMany({ slug: new RegExp(`-${ts}$`) }),
      ServiceEnquiryModel.deleteMany({ email: `enq-${ts}@test.local` }),
    ]);
    await new Promise<void>((resolve) => serverInstance.close(() => resolve()));
  });

  it('seeds all 10 predefined services idempotently, links multiple providers, supports enquiries & admin approval of suggestions', async () => {
    const res1 = await api('/catalogue');
    expect(res1.status).toBe(200);
    expect(res1.body.data.length).toBeGreaterThanOrEqual(10);

    // Idempotency check
    await ensureDefaultCatalogueSeeded();
    const res2 = await api('/catalogue');
    expect(res2.body.data.length).toBe(res1.body.data.length);

    const corpReg = res1.body.data.find((s: { slug: string }) => s.slug === 'company-registration');
    expect(corpReg).toBeDefined();

    // Two providers link offerings to the same predefined catalogue service
    const [svc1, svc2] = await Promise.all([
      api(
        '/services',
        {
          method: 'POST',
          body: JSON.stringify({
            title: `Incorporation Standard ${ts}`,
            catalogueServiceId: corpReg._id,
            categoryId: corpReg.categoryId,
            shortDescription: 'Fast company incorporation package.',
            detailedDescription: 'Complete incorporation package with DIN, DSC, and MOA/AOA.',
            pricingModel: 'FIXED',
            price: 10999,
            currency: 'INR',
            publish: true,
          }),
        },
        prov1Token
      ),
      api(
        '/services',
        {
          method: 'POST',
          body: JSON.stringify({
            title: `Incorporation Premium ${ts}`,
            catalogueServiceId: corpReg._id,
            categoryId: corpReg.categoryId,
            shortDescription: 'Premium incorporation with founder advisory.',
            detailedDescription: 'Complete incorporation package with founder agreements.',
            pricingModel: 'FIXED',
            price: 18999,
            currency: 'INR',
            publish: true,
          }),
        },
        prov2Token
      ),
    ]);
    expect(svc1.status).toBe(201);
    expect(svc2.status).toBe(201);

    // Admin approves both listings
    await Promise.all([
      api(`/marketplace-admin/services/${svc1.body.data._id}/moderate`, { method: 'PATCH', body: JSON.stringify({ status: 'ACTIVE' }) }, adminToken),
      api(`/marketplace-admin/services/${svc2.body.data._id}/moderate`, { method: 'PATCH', body: JSON.stringify({ status: 'ACTIVE' }) }, adminToken),
    ]);

    const catDetail = await api('/catalogue/company-registration');
    expect(catDetail.status).toBe(200);
    expect(catDetail.body.data.providerOfferings.length).toBeGreaterThanOrEqual(2);

    // Enquiry submission when needed
    const enqRes = await api('/catalogue/data-protection-privacy/enquiry', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test Enquirer',
        email: `enq-${ts}@test.local`,
        requirements: 'Need DPDP privacy policy review for our SaaS product.',
      }),
    });
    expect(enqRes.status).toBe(201);

    // Provider custom catalogue suggestion -> hidden until admin approves
    const sugRes = await api(
      '/catalogue/suggestions',
      {
        method: 'POST',
        body: JSON.stringify({
          title: `ESG Compliance ${ts}`,
          categoryName: 'Environmental Law',
          shortDescription: 'ESG reporting and regulatory compliance advisory.',
        }),
      },
      prov1Token
    );
    expect(sugRes.status).toBe(201);
    expect(sugRes.body.data.status).toBe('PENDING_SUGGESTION');

    const beforeApprove = await api('/catalogue');
    expect(beforeApprove.body.data.some((s: { _id: string }) => s._id === sugRes.body.data._id)).toBe(false);

    const approveSug = await api(
      `/catalogue/admin/${sugRes.body.data._id}`,
      { method: 'PATCH', body: JSON.stringify({ status: 'ACTIVE' }) },
      adminToken
    );
    expect(approveSug.status).toBe(200);
    expect(approveSug.body.data.status).toBe('ACTIVE');
  });
});
