import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { ensureDefaultCategoriesSeeded } from '../src/services/marketplaceSeed.service.js';
import {
  seedDemoUsers,
  seedDemoCompanies,
  seedDemoServices,
  seedDemoBookingsQuotationsAndComms,
} from '../src/scripts/demo/seedDemoData.js';

let serverUrl = '';
let serverInstance: ReturnType<typeof app.listen>;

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

describe('Seeded Marketplace Demo Accounts & Workflows', () => {
  beforeAll(async () => {
    await connectDB();
    await ensureDefaultCategoriesSeeded();
    const { byEmail: userByEmail } = await seedDemoUsers();
    const { bySlug: companyBySlug } = await seedDemoCompanies(userByEmail);
    const { bySlug: serviceBySlug } = await seedDemoServices(companyBySlug);
    await seedDemoBookingsQuotationsAndComms(userByEmail, serviceBySlug);
    serverInstance = app.listen(0);
    const addr = serverInstance.address();
    const port = typeof addr === 'object' && addr ? addr.port : 5097;
    serverUrl = `http://127.0.0.1:${port}/api/v1`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => serverInstance.close(() => resolve()));
  });

  it('logs in Customer, Provider 1, and Admin and verifies seeded marketplace workflows', async () => {
    // 1. Login all demo roles via real /auth/login (including provider2 & provider3)
    const [custLogin, provLogin, prov2Login, prov3Login, admLogin] = await Promise.all([
      api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'customer@legalpartner.example.com', password: 'Demo123!' }),
      }),
      api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'provider1@legalpartner.example.com', password: 'Demo123!' }),
      }),
      api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'provider2@legalpartner.example.com', password: 'Demo123!' }),
      }),
      api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'provider3@legalpartner.example.com', password: 'Demo123!' }),
      }),
      api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@legalpartner.example.com', password: 'Admin123!' }),
      }),
    ]);

    expect(prov2Login.status).toBe(200);
    expect(prov2Login.body.data.user.role).toBe('PROVIDER');
    expect(prov3Login.status).toBe(200);
    expect(prov3Login.body.data.user.role).toBe('PROVIDER');

    expect(custLogin.status).toBe(200);
    expect(custLogin.body.data.user.role).toBe('CUSTOMER');
    const custToken = custLogin.body.data.token as string;

    expect(provLogin.status).toBe(200);
    expect(provLogin.body.data.user.role).toBe('PROVIDER');
    const provToken = provLogin.body.data.token as string;

    expect(admLogin.status).toBe(200);
    expect(admLogin.body.data.user.role).toBe('PLATFORM_ADMIN');
    const admToken = admLogin.body.data.token as string;

    // 2. Customer workflow: search Trademark Registration, filter Corporate Law, view company & service, check bookings/notifs/messages
    const tmSearch = await api('/services?search=Trademark+Registration');
    expect(tmSearch.status).toBe(200);
    expect(tmSearch.body.data.items.length).toBeGreaterThanOrEqual(1);

    const corpFilter = await api('/services?category=corporate-commercial-law');
    expect(corpFilter.status).toBe(200);
    expect(corpFilter.body.data.items.length).toBeGreaterThanOrEqual(1);

    const compProfile = await api('/companies/apex-legal-associates-demo');
    expect(compProfile.status).toBe(200);
    expect(compProfile.body.data.services.length).toBeGreaterThanOrEqual(4);

    // Unverified demo company must NOT be visible publicly
    const unverifiedComp = await api('/companies/veritas-business-law-demo');
    expect(unverifiedComp.status).toBe(404);

    const svcDetail = await api('/services/pvt-ltd-registration-demo');
    expect(svcDetail.status).toBe(200);

    const [custBookings, custNotifs, custConvs] = await Promise.all([
      api('/bookings/my', {}, custToken),
      api('/notifications', {}, custToken),
      api('/messages/conversations', {}, custToken),
    ]);
    expect(custBookings.status).toBe(200);
    expect(custBookings.body.data.length).toBeGreaterThanOrEqual(4);
    expect(custNotifs.status).toBe(200);
    expect(custNotifs.body.data.items.length).toBeGreaterThanOrEqual(2);
    expect(custConvs.status).toBe(200);
    expect(custConvs.body.data.length).toBeGreaterThanOrEqual(2);

    // 3. Provider 1 workflow: own company, own services (published + draft), received bookings, messages
    const [provComp, provServices, provBookings, provConvs] = await Promise.all([
      api('/companies/me', {}, provToken),
      api('/services/my', {}, provToken),
      api('/bookings/company', {}, provToken),
      api('/messages/conversations', {}, provToken),
    ]);
    expect(provComp.status).toBe(200);
    expect(provComp.body.data.name).toBe('Apex Legal Associates (DEMO)');
    expect(provServices.status).toBe(200);
    expect(provServices.body.data.length).toBe(5);
    expect(provBookings.status).toBe(200);
    expect(provBookings.body.data.length).toBeGreaterThanOrEqual(4);
    expect(provConvs.status).toBe(200);
    expect(provConvs.body.data.length).toBeGreaterThanOrEqual(1);

    // 4. Admin workflow: overview KPIs, all companies (verified + pending), services, bookings
    const [admOverview, admProviders, admServices, admBookings] = await Promise.all([
      api('/marketplace-admin/overview', {}, admToken),
      api('/marketplace-admin/providers', {}, admToken),
      api('/marketplace-admin/services', {}, admToken),
      api('/marketplace-admin/bookings', {}, admToken),
    ]);
    expect(admOverview.status).toBe(200);
    expect(admOverview.body.data.verifiedProviders).toBeGreaterThanOrEqual(3);
    expect(admOverview.body.data.pendingVerifications).toBeGreaterThanOrEqual(2);
    expect(admOverview.body.data.publishedServices).toBeGreaterThanOrEqual(13);
    expect(admOverview.body.data.totalBookings).toBeGreaterThanOrEqual(15);
    expect(admProviders.status).toBe(200);
    expect(admProviders.body.data.length).toBeGreaterThanOrEqual(5);
    expect(admServices.status).toBe(200);
    expect(admServices.body.data.length).toBeGreaterThanOrEqual(25);
    expect(admBookings.status).toBe(200);
    expect(admBookings.body.data.length).toBeGreaterThanOrEqual(15);
  });
});
