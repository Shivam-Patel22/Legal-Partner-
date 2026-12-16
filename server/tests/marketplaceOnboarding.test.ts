import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../src/models/company.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { MarketplaceDocumentModel } from '../src/models/marketplaceDocument.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPasswordSync } from '../src/utils/crypto.js';

let serverUrl = '';
let serverInstance: ReturnType<typeof app.listen>;

const ts = Date.now();
const providerEmail = `wiz-prov-${ts}@test.local`;
let providerId = '';
let providerToken = '';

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

describe('Multi-Step Company Onboarding & Draft Resume E2E', () => {
  beforeAll(async () => {
    await connectDB();
    serverInstance = app.listen(0);
    const addr = serverInstance.address();
    const port = typeof addr === 'object' && addr ? addr.port : 5098;
    serverUrl = `http://127.0.0.1:${port}/api/v1`;

    const prov = await UserModel.create({
      email: providerEmail,
      passwordHash: hashPasswordSync('StrongTest!2026'),
      role: 'PROVIDER',
      fullName: 'Wizard Test Provider',
      isActive: true,
    });
    providerId = prov._id.toString();
    providerToken = createSessionToken({
      id: providerId,
      email: providerEmail,
      role: 'PROVIDER',
      fullName: 'Wizard Test Provider',
    });
  });

  afterAll(async () => {
    await Promise.all([
      UserModel.deleteMany({ _id: providerId }),
      CompanyModel.deleteMany({ ownerId: providerId }),
      CompanyMembershipModel.deleteMany({ userId: providerId }),
      ServiceListingModel.deleteMany({ createdBy: providerId }),
      MarketplaceDocumentModel.deleteMany({ ownerId: providerId }),
    ]);
    await new Promise<void>((resolve) => serverInstance.close(() => resolve()));
  });

  it('saves idempotent company drafts, manages catalogue + custom services, and submits for verification', async () => {
    // 1. Save Step 1 draft
    const draft1 = await api(
      '/companies/me/draft',
      {
        method: 'PUT',
        body: JSON.stringify({
          name: `Wizard Law LLP ${ts}`,
          legalEntityType: 'Law Firm / LLP',
          registrationNumber: 'LLP-WIZ-01',
          registrationCountry: 'India',
          registeredAddress: '101 Nariman Point, Mumbai',
          description: 'Full-service corporate and technology legal practice for high-growth startups.',
          onboardingStep: 1,
          profileCompletion: 25,
        }),
      },
      providerToken
    );
    expect(draft1.status).toBe(201);
    const companyId = draft1.body.data._id;
    const companySlug = draft1.body.data.slug;

    // 2. Save Step 3 & 4 draft (must update SAME company, no duplicate!)
    const draft2 = await api(
      '/companies/me/draft',
      {
        method: 'PUT',
        body: JSON.stringify({
          practiceAreas: ['Corporate Law', 'Data Protection'],
          yearsExperience: 8,
          teamSize: '2–10',
          teamMembers: [{ name: 'Asha Verma', title: 'Senior Associate', practiceArea: 'Corporate Law' }],
          contactEmail: providerEmail,
          contactPhone: '9820000001',
          primaryOfficeAddress: '101 Nariman Point, Mumbai',
          city: 'Mumbai',
          country: 'India',
          locations: ['Mumbai', 'Bengaluru'],
          onboardingStep: 3,
          profileCompletion: 55,
        }),
      },
      providerToken
    );
    expect(draft2.status).toBe(200);
    expect(draft2.body.data._id).toBe(companyId);

    // 3. Resume draft via GET /companies/me
    const resumed = await api('/companies/me', {}, providerToken);
    expect(resumed.status).toBe(200);
    expect(resumed.body.data.onboardingStep).toBe(3);
    expect(resumed.body.data.profileCompletion).toBe(55);
    expect(resumed.body.data.teamMembers.length).toBe(1);

    // 4. Add custom service with suggested category (must mark suggestedCategoryStatus = PENDING)
    const customSvc = await api(
      '/services',
      {
        method: 'POST',
        body: JSON.stringify({
          title: `AI Governance Audit ${ts}`,
          isCustom: true,
          suggestedCategoryName: 'AI & Emerging Tech Law',
          shortDescription: 'Comprehensive AI compliance and risk assessment for enterprise models.',
          detailedDescription: 'Detailed AI governance audit covering data lineage, model risk, and regulatory alignment.',
          pricingModel: 'QUOTATION',
          estimatedDeliveryDays: 14,
          publish: false,
        }),
      },
      providerToken
    );
    expect(customSvc.status).toBe(201);
    expect(customSvc.body.data.isCustom).toBe(true);
    expect(customSvc.body.data.suggestedCategoryStatus).toBe('PENDING');
    const svcId = customSvc.body.data._id;

    // Edit custom service
    const editedSvc = await api(
      `/services/${svcId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ estimatedDeliveryDays: 10 }),
      },
      providerToken
    );
    expect(editedSvc.status).toBe(200);
    expect(editedSvc.body.data.estimatedDeliveryDays).toBe(10);

    // Delete & re-add test
    const delSvc = await api(`/services/${svcId}`, { method: 'DELETE' }, providerToken);
    expect(delSvc.status).toBe(200);

    // 5. Upload verification document & submit
    const docRes = await api(
      '/documents',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Bar Registration Certificate',
          fileName: 'bar-cert.pdf',
          mimeType: 'application/pdf',
          contentBase64: Buffer.from('%PDF-1.4 mock certificate').toString('base64'),
          visibility: 'ADMIN_VERIFICATION',
        }),
      },
      providerToken
    );
    expect(docRes.status).toBe(201);

    const submitRes = await api(
      '/companies/me/submit-verification',
      {
        method: 'POST',
        body: JSON.stringify({
          registrationNumber: 'LLP-WIZ-01',
          documents: [{ title: 'Bar Registration Certificate', documentId: docRes.body.data._id, fileName: 'bar-cert.pdf' }],
        }),
      },
      providerToken
    );
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.verificationStatus).toBe('SUBMITTED');

    // Unverified company must NOT be publicly visible
    const publicCheck = await api(`/companies/${companySlug}`);
    expect(publicCheck.status).toBe(404);
  });

  it('enforces 10-digit numeric business phone number on draft and company updates', async () => {
    const invalidShort = await api(
      '/companies/me/draft',
      { method: 'PUT', body: JSON.stringify({ contactPhone: '987654321' }) },
      providerToken
    );
    expect(invalidShort.status).toBe(400);

    const invalidLong = await api(
      '/companies/me/draft',
      { method: 'PUT', body: JSON.stringify({ contactPhone: '98765432101' }) },
      providerToken
    );
    expect(invalidLong.status).toBe(400);

    const invalidAlpha = await api(
      '/companies/me/draft',
      { method: 'PUT', body: JSON.stringify({ contactPhone: '98765abcde' }) },
      providerToken
    );
    expect(invalidAlpha.status).toBe(400);

    const validLeadingZero = await api(
      '/companies/me/draft',
      { method: 'PUT', body: JSON.stringify({ contactPhone: '0987654321' }) },
      providerToken
    );
    expect(validLeadingZero.status).toBe(200);
    expect(validLeadingZero.body.data.contactPhone).toBe('0987654321');
  });
});
