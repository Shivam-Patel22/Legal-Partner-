import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import { InvoiceModel, PaymentModel } from '../src/models/billing.model.js';
import { hashPasswordSync } from '../src/utils/crypto.js';
import { createSessionToken } from '../src/utils/token.js';

describe('GET /api/v1/invoices/:id/pdf (Isolated DB Integration Tests)', () => {
  let server: Server;
  let baseUrl = '';
  const userIds: string[] = [];
  const companyIds: string[] = [];
  const invoiceIds: string[] = [];
  const paymentIds: string[] = [];

  let customerToken = '';
  let otherCustomerToken = '';
  let providerToken = '';
  let otherProviderToken = '';
  let adminToken = '';
  let issuedInvoiceId = '';
  let draftInvoiceId = '';

  beforeAll(async () => {
    if (env.isProduction || env.MONGODB_URI.includes('mongodb+srv://')) {
      throw new Error('REFUSING to run DB invoice PDF tests against non-isolated/production DB.');
    }
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const mkUser = async (role: string, suffix: string) => {
      const email = `invpdf-${suffix}-${Date.now()}@test.local`;
      const u = await UserModel.create({
        email,
        passwordHash: hashPasswordSync('StrongPass123!'),
        fullName: `Invoice PDF ${suffix}`,
        role,
        isActive: true,
        tokenVersion: 0,
      });
      userIds.push(String(u._id));
      const token = createSessionToken({ id: String(u._id), email, role, fullName: u.fullName, tokenVersion: 0 });
      return { user: u, token };
    };

    const cust = await mkUser('CUSTOMER', 'cust1');
    const otherCust = await mkUser('CUSTOMER', 'cust2');
    const prov = await mkUser('PROVIDER_ADMIN', 'prov1');
    const otherProv = await mkUser('PROVIDER_ADMIN', 'prov2');
    const admin = await mkUser('PLATFORM_ADMIN', 'admin');

    customerToken = cust.token;
    otherCustomerToken = otherCust.token;
    providerToken = prov.token;
    otherProviderToken = otherProv.token;
    adminToken = admin.token;

    const comp1 = await CompanyModel.create({
      name: 'PDF Test Law LLP',
      slug: `pdf-test-1-${Date.now()}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Mumbai',
      contactEmail: prov.user.email,
      authorizedRepresentative: { name: 'Prov 1', title: 'Partner', email: prov.user.email },
      ownerId: prov.user._id,
      isActive: true,
    });
    const comp2 = await CompanyModel.create({
      name: 'Other Law LLP',
      slug: `pdf-test-2-${Date.now()}`,
      legalEntityType: 'Law Firm / LLP',
      headquarters: 'Delhi',
      contactEmail: otherProv.user.email,
      authorizedRepresentative: { name: 'Prov 2', title: 'Partner', email: otherProv.user.email },
      ownerId: otherProv.user._id,
      isActive: true,
    });
    companyIds.push(String(comp1._id), String(comp2._id));

    const inv = await InvoiceModel.create({
      invoiceNumber: `INV-PDF-${Date.now()}`,
      serviceName: 'Contract Review',
      customerId: cust.user._id,
      companyId: comp1._id,
      lineItems: [{ description: 'Contract Drafting', quantity: 1, unitPrice: 5000, amount: 5000 }],
      subtotal: 5000,
      taxRate: 18,
      taxAmount: 900,
      totalAmount: 5900,
      amountPaid: 5900,
      outstandingAmount: 0,
      currency: 'INR',
      status: 'PAID',
      issuedAt: new Date(),
    });
    issuedInvoiceId = String(inv._id);
    invoiceIds.push(issuedInvoiceId);

    const pay = await PaymentModel.create({
      invoiceId: inv._id,
      customerId: cust.user._id,
      companyId: comp1._id,
      amount: 5900,
      currency: 'INR',
      status: 'PAID',
      paymentMethod: 'BANK_TRANSFER',
      externalReference: 'UTR99887766',
      receiptNumber: 'RCPT-PDF-1',
    });
    paymentIds.push(String(pay._id));

    const draft = await InvoiceModel.create({
      invoiceNumber: `INV-DRAFT-${Date.now()}`,
      serviceName: 'Internal Draft Service',
      customerId: cust.user._id,
      companyId: comp1._id,
      lineItems: [{ description: 'Draft Item', quantity: 1, unitPrice: 1000, amount: 1000 }],
      subtotal: 1000,
      taxAmount: 0,
      totalAmount: 1000,
      currency: 'INR',
      status: 'DRAFT',
      issuedAt: new Date(),
    });
    draftInvoiceId = String(draft._id);
    invoiceIds.push(draftInvoiceId);
  });

  afterAll(async () => {
    if (paymentIds.length) {
      await PaymentModel.deleteMany({ _id: { $in: paymentIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    if (invoiceIds.length) {
      await InvoiceModel.deleteMany({ _id: { $in: invoiceIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    if (companyIds.length) {
      await CompanyModel.deleteMany({ _id: { $in: companyIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    if (userIds.length) {
      await UserModel.deleteMany({ _id: { $in: userIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/invoices/${issuedInvoiceId}/pdf`);
    expect(res.status).toBe(401);
  });

  it('returns valid PDF with proper headers for Customer, Provider, and Admin', async () => {
    for (const token of [customerToken, providerToken, adminToken]) {
      const res = await fetch(`${baseUrl}/api/v1/invoices/${issuedInvoiceId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('application/pdf');
      expect(res.headers.get('cache-control')).toBe('private, no-store');
      expect(res.headers.get('content-disposition')).toMatch(/^attachment; filename="[a-zA-Z0-9_-]+\.pdf"$/);
      const buf = Buffer.from(await res.arrayBuffer());
      expect(buf.subarray(0, 8).toString('utf8')).toBe('%PDF-1.4');
    }
  });

  it('blocks unauthorized customer and cross-company provider with 403', async () => {
    const rCust = await fetch(`${baseUrl}/api/v1/invoices/${issuedInvoiceId}/pdf`, {
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
    });
    expect(rCust.status).toBe(403);

    const rProv = await fetch(`${baseUrl}/api/v1/invoices/${issuedInvoiceId}/pdf`, {
      headers: { Authorization: `Bearer ${otherProviderToken}` },
    });
    expect(rProv.status).toBe(403);
  });

  it('hides DRAFT invoice PDF from customer (404) while allowing provider (200)', async () => {
    const rCust = await fetch(`${baseUrl}/api/v1/invoices/${draftInvoiceId}/pdf`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(rCust.status).toBe(404);

    const rProv = await fetch(`${baseUrl}/api/v1/invoices/${draftInvoiceId}/pdf`, {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(rProv.status).toBe(200);
  });

  it('returns 400 for invalid ID and 404 for nonexistent invoice', async () => {
    const rBad = await fetch(`${baseUrl}/api/v1/invoices/not-an-object-id/pdf`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(rBad.status).toBe(400);

    const rMissing = await fetch(`${baseUrl}/api/v1/invoices/${new mongoose.Types.ObjectId()}/pdf`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(rMissing.status).toBe(404);
  });

  it('leaves invoice record unchanged after PDF download and preserves GET /invoices/:id', async () => {
    const before = await InvoiceModel.findById(issuedInvoiceId).lean();
    const pdfRes = await fetch(`${baseUrl}/api/v1/invoices/${issuedInvoiceId}/pdf`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(pdfRes.status).toBe(200);
    const after = await InvoiceModel.findById(issuedInvoiceId).lean();
    expect(after?.totalAmount).toBe(before?.totalAmount);
    expect(after?.status).toBe(before?.status);
    expect(after?.updatedAt?.getTime()).toBe(before?.updatedAt?.getTime());

    const jsonRes = await fetch(`${baseUrl}/api/v1/invoices/${issuedInvoiceId}`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(jsonRes.status).toBe(200);
  });
});
