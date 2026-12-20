import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CmsPageConfigModel, CmsPricingPlanModel } from '../src/models/cms.model.js';
import { BookingModel } from '../src/models/booking.model.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Admin Pricing Plans, Footer CMS & Website Settings Flow', () => {
  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let customerToken = '';
  const createdPlanIds: string[] = [];
  let hadFooterBefore = false;
  let hadSettingsBefore = false;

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

    hadFooterBefore = Boolean(await CmsPageConfigModel.findOne({ pageKey: 'footer' }).lean());
    hadSettingsBefore = Boolean(await CmsPageConfigModel.findOne({ pageKey: 'settings' }).lean());
  });

  afterAll(async () => {
    if (createdPlanIds.length > 0) {
      await CmsPricingPlanModel.deleteMany({
        _id: { $in: createdPlanIds.map((id) => new mongoose.Types.ObjectId(id)) },
      });
    }
    if (!hadFooterBefore) {
      await CmsPageConfigModel.deleteOne({ pageKey: 'footer' });
    }
    if (!hadSettingsBefore) {
      await CmsPageConfigModel.deleteOne({ pageKey: 'settings' });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('enforces admin-only RBAC on pricing plans and website settings APIs', async () => {
    const unauthPlan = await fetch(`${baseUrl}/api/v1/cms-admin/pricing-plans`);
    expect(unauthPlan.status).toBe(401);

    const custPlan = await fetch(`${baseUrl}/api/v1/cms-admin/pricing-plans`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(custPlan.status).toBe(403);

    const custSettings = await fetch(`${baseUrl}/api/v1/cms-admin/pages/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ status: 'PUBLISHED', siteTitle: 'Hijacked' }),
    });
    expect(custSettings.status).toBe(403);
  });

  it('supports full pricing plan CRUD, enable/disable visibility, and leaves bookings untouched', async () => {
    const bookingCountBefore = await BookingModel.countDocuments();

    // Auto-seeds 5 default plans and returns them
    const listAdminRes = await fetch(`${baseUrl}/api/v1/cms-admin/pricing-plans`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listAdminRes.status).toBe(200);
    const listAdminJson = (await listAdminRes.json()) as { data: Array<{ _id: string; name: string }> };
    expect(listAdminJson.data.length).toBeGreaterThanOrEqual(5);

    // Create a new custom plan
    const createRes = await fetch(`${baseUrl}/api/v1/cms-admin/pricing-plans`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Scale Plus Test',
        description: 'Custom test tier for enterprise legal teams',
        monthlyPrice: '₹4,999',
        yearlyPrice: '₹49,990',
        monthlyPeriod: '/month',
        yearlyPeriod: '/year',
        billingOptions: 'BOTH',
        features: ['Unlimited team members', 'Dedicated account lead'],
        ctaLabel: 'Buy Now',
        highlighted: true,
        isEnabled: true,
        displayOrder: 99,
      }),
    });
    expect(createRes.status).toBe(201);
    const createJson = (await createRes.json()) as { data: { _id: string; name: string } };
    const planId = createJson.data._id;
    createdPlanIds.push(planId);

    // Verify public endpoint shows the newly created enabled plan
    const pubRes1 = await fetch(`${baseUrl}/api/v1/cms/pricing-plans`);
    expect(pubRes1.status).toBe(200);
    const pubJson1 = (await pubRes1.json()) as {
      data: Array<{ _id: string; monthlyPrice: string; features: string[]; highlighted: boolean }>;
    };
    const pubPlan = pubJson1.data.find((p) => String(p._id) === planId);
    expect(pubPlan).toBeTruthy();
    expect(pubPlan!.monthlyPrice).toBe('₹4,999');
    expect(pubPlan!.features).toContain('Dedicated account lead');

    // Update price, features, and disable the plan
    const patchRes = await fetch(`${baseUrl}/api/v1/cms-admin/pricing-plans/${planId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        monthlyPrice: '₹5,499',
        features: ['Unlimited team members', '24/7 priority SLA'],
        isEnabled: false,
      }),
    });
    expect(patchRes.status).toBe(200);

    // Public endpoint hides disabled plan
    const pubRes2 = await fetch(`${baseUrl}/api/v1/cms/pricing-plans`);
    const pubJson2 = (await pubRes2.json()) as { data: Array<{ _id: string }> };
    expect(pubJson2.data.find((p) => String(p._id) === planId)).toBeUndefined();

    // Delete test plan
    const delRes = await fetch(`${baseUrl}/api/v1/cms-admin/pricing-plans/${planId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delRes.status).toBe(200);

    const bookingCountAfter = await BookingModel.countDocuments();
    expect(bookingCountAfter).toBe(bookingCountBefore);
  });

  it('publishes and unpublishes footer & website settings while keeping drafts hidden publicly', async () => {
    // Save as DRAFT
    const draftRes = await fetch(`${baseUrl}/api/v1/cms-admin/pages/footer`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'DRAFT',
        footerDescription: 'Draft footer description hidden from public',
      }),
    });
    expect(draftRes.status).toBe(200);

    const pubDraftCheck = await fetch(`${baseUrl}/api/v1/cms/pages/footer`);
    const pubDraftJson = (await pubDraftCheck.json()) as {
      data: { intentionallyUnpublished: boolean; page: unknown };
    };
    expect(pubDraftJson.data.intentionallyUnpublished).toBe(true);
    expect(pubDraftJson.data.page).toBeNull();

    // Publish website settings
    const pubSettingsRes = await fetch(`${baseUrl}/api/v1/cms-admin/pages/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'PUBLISHED',
        siteTitle: 'My Legal Team',
        seoTitle: 'My Legal Team — Trusted Legal Marketplace',
        socialLinks: [{ label: 'LinkedIn', url: 'https://linkedin.com' }],
        featureFlags: { showPricing: true, showBlog: true },
      }),
    });
    expect(pubSettingsRes.status).toBe(200);

    const pubSettingsGet = await fetch(`${baseUrl}/api/v1/cms/pages/settings`);
    const pubSettingsJson = (await pubSettingsGet.json()) as {
      data: { page: { siteTitle: string; seoTitle: string; socialLinks: Array<{ label: string }> } | null };
    };
    expect(pubSettingsJson.data.page?.siteTitle).toBe('My Legal Team');
    expect(pubSettingsJson.data.page?.seoTitle).toBe('My Legal Team — Trusted Legal Marketplace');
    expect(pubSettingsJson.data.page?.socialLinks[0]?.label).toBe('LinkedIn');
  });
});
