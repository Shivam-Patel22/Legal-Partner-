import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CmsContactEnquiryModel, CmsTestimonialModel } from '../src/models/cms.model.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Public CMS Flow: Insights, Contact Enquiries & Testimonials', () => {
  let server: Server;
  let baseUrl = '';
  let adminToken = '';
  let createdEnquiryId = '';
  let draftTestimonialId = '';

  beforeAll(async () => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const admin = await UserModel.findOne({ role: 'SUPER_ADMIN', isActive: true }).lean();
    adminToken = createSessionToken({
      id: admin?._id ? String(admin._id) : '000000000000000000000001',
      email: admin?.email || 'superadmin@test.local',
      role: 'SUPER_ADMIN',
      fullName: admin?.fullName || 'Super Admin',
    });
  });

  afterAll(async () => {
    if (createdEnquiryId) {
      await CmsContactEnquiryModel.deleteOne({ _id: createdEnquiryId });
    }
    if (draftTestimonialId) {
      await CmsTestimonialModel.findByIdAndUpdate(draftTestimonialId, {
        $set: { status: 'DRAFT' },
      });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('returns seeded Insights articles, filters by type, searches by q, and loads article detail', async () => {
    const allRes = await fetch(`${baseUrl}/api/v1/cms/blog?limit=20`);
    expect(allRes.status).toBe(200);
    const allJson = (await allRes.json()) as {
      data: { items: Array<{ slug: string; type: string; title: string }>; total: number };
    };
    expect(allJson.data.total).toBeGreaterThanOrEqual(10);

    for (const type of ['ARTICLE', 'INSIGHT', 'NEWS', 'ANNOUNCEMENT']) {
      const fRes = await fetch(`${baseUrl}/api/v1/cms/blog?type=${type}`);
      expect(fRes.status).toBe(200);
      const fJson = (await fRes.json()) as { data: { items: Array<{ type: string }> } };
      expect(fJson.data.items.length).toBeGreaterThan(0);
      expect(fJson.data.items.every((item) => item.type === type)).toBe(true);
    }

    const qRes = await fetch(`${baseUrl}/api/v1/cms/blog?q=Transparency`);
    expect(qRes.status).toBe(200);
    const qJson = (await qRes.json()) as { data: { items: Array<{ title: string }> } };
    expect(qJson.data.items.some((i) => i.title.includes('Transparency'))).toBe(true);

    const firstSlug = allJson.data.items[0].slug;
    const detailRes = await fetch(`${baseUrl}/api/v1/cms/blog/${firstSlug}`);
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as { data: { content: string } };
    expect(detailJson.data.content.length).toBeGreaterThan(30);
  });

  it('validates and persists Contact Us enquiries', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/v1/cms/contact-enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad', subject: 'Hi', message: 'short' }),
    });
    expect(invalidRes.status).toBe(400);

    const validRes = await fetch(`${baseUrl}/api/v1/cms/contact-enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Contact User',
        email: 'contact-test@example.com',
        phone: '+91 9876543210',
        subject: '[General Enquiry] Platform Verification Check',
        message: 'Automated integration test verifying contact enquiry submission.',
        privacyAccepted: true,
      }),
    });
    expect(validRes.status).toBe(201);
    const validJson = (await validRes.json()) as { data: { _id: string } };
    createdEnquiryId = validJson.data._id;
  });

  it('lists published testimonials, hides drafts, and supports admin publish/unpublish', async () => {
    const pubRes = await fetch(`${baseUrl}/api/v1/cms/testimonials`);
    expect(pubRes.status).toBe(200);
    const pubJson = (await pubRes.json()) as {
      data: Array<{ _id: string; status: string; storyTitle?: string }>;
    };
    expect(pubJson.data.length).toBeGreaterThanOrEqual(6);
    expect(pubJson.data.some((t) => t.storyTitle === 'Unpublished draft testimonial')).toBe(false);

    const adminList = await fetch(`${baseUrl}/api/v1/cms-admin/testimonials`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminList.status).toBe(200);
    const adminJson = (await adminList.json()) as {
      data: Array<{ _id: string; storyTitle?: string }>;
    };
    const draft = adminJson.data.find((t) => t.storyTitle === 'Unpublished draft testimonial');
    expect(draft).toBeDefined();
    draftTestimonialId = draft!._id;

    // Publish & verify it appears publicly, then revert to DRAFT
    const publishRes = await fetch(
      `${baseUrl}/api/v1/cms-admin/testimonials/${draftTestimonialId}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'PUBLISHED' }),
      }
    );
    expect(publishRes.status).toBe(200);

    const afterPublish = await fetch(`${baseUrl}/api/v1/cms/testimonials`);
    const afterJson = (await afterPublish.json()) as { data: Array<{ _id: string }> };
    expect(afterJson.data.some((t) => t._id === draftTestimonialId)).toBe(true);
  });
});
