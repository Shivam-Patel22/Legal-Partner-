import http from 'node:http';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { CompanyModel } from '../src/models/company.model.js';
import { ServiceCategoryModel } from '../src/models/serviceCategory.model.js';
import { ServiceListingModel } from '../src/models/serviceListing.model.js';
import { BookingModel } from '../src/models/booking.model.js';
import { InvoiceModel, PaymentModel } from '../src/models/billing.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { hashPasswordSync } from '../src/utils/crypto.js';

describe('Service Completion, Invoice Generation & Payment Lifecycle', () => {
  let server: http.Server;
  let baseUrl = '';
  const ts = Date.now();

  let customerToken = '';
  let otherCustomerToken = '';
  let providerToken = '';
  let customerId!: mongoose.Types.ObjectId;
  let otherCustomerId!: mongoose.Types.ObjectId;
  let providerUserId!: mongoose.Types.ObjectId;
  let companyId!: mongoose.Types.ObjectId;
  let categoryId!: mongoose.Types.ObjectId;
  let serviceId!: mongoose.Types.ObjectId;
  let bookingId!: mongoose.Types.ObjectId;
  let createdInvoiceId = '';
  let createdPaymentId = '';

  beforeAll(async () => {
    await connectDB();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;

    const pw = hashPasswordSync('TestPass123!');
    const [cust, otherCust, prov] = await Promise.all([
      UserModel.create({ email: `inv-cust-${ts}@example.com`, passwordHash: pw, fullName: 'Invoice Customer', role: 'CUSTOMER', isActive: true }),
      UserModel.create({ email: `inv-other-${ts}@example.com`, passwordHash: pw, fullName: 'Other Customer', role: 'CUSTOMER', isActive: true }),
      UserModel.create({ email: `inv-prov-${ts}@example.com`, passwordHash: pw, fullName: 'Invoice Provider', role: 'PROVIDER_ADMIN', isActive: true }),
    ]);
    customerId = cust._id as mongoose.Types.ObjectId;
    otherCustomerId = otherCust._id as mongoose.Types.ObjectId;
    providerUserId = prov._id as mongoose.Types.ObjectId;

    const company = await CompanyModel.create({
      ownerId: providerUserId,
      name: `Lex Billing LLP ${ts}`,
      slug: `lex-billing-${ts}`,
      description: 'Test law firm for invoicing',
      contactEmail: `billing-${ts}@example.com`,
      headquarters: 'Mumbai, India',
      authorizedRepresentative: {
        name: 'Invoice Provider',
        title: 'Managing Partner',
        email: `billing-${ts}@example.com`,
      },
      verificationStatus: 'VERIFIED',
      isActive: true,
    });
    companyId = company._id as mongoose.Types.ObjectId;
    await UserModel.findByIdAndUpdate(providerUserId, { companyId });

    const cat = await ServiceCategoryModel.create({
      name: `Billing Test Cat ${ts}`,
      slug: `billing-test-cat-${ts}`,
      description: 'Test category for billing lifecycle',
      isActive: true,
    });
    categoryId = cat._id as mongoose.Types.ObjectId;

    const svc = await ServiceListingModel.create({
      companyId,
      categoryId,
      createdBy: providerUserId,
      title: `Contract Drafting ${ts}`,
      slug: `contract-drafting-${ts}`,
      shortDescription: 'Drafting commercial agreements',
      detailedDescription: 'Complete contract drafting and review service',
      pricingModel: 'FIXED',
      basePrice: 10000,
      currency: 'INR',
      estimatedDeliveryDays: 5,
      publicationStatus: 'PUBLISHED',
    });
    serviceId = svc._id as mongoose.Types.ObjectId;

    const bk = await BookingModel.create({
      bookingCode: `BK-INV-${ts}`,
      customerId,
      companyId,
      serviceId,
      pricingModel: 'FIXED',
      agreedPrice: 10000,
      currency: 'INR',
      status: 'COMPLETED',
      requirementsSummary: 'Draft MSA for SaaS vendor',
      completedAt: new Date(),
    });
    bookingId = bk._id as mongoose.Types.ObjectId;

    customerToken = createSessionToken({ id: String(customerId), email: cust.email, role: 'CUSTOMER', fullName: cust.fullName });
    otherCustomerToken = createSessionToken({ id: String(otherCustomerId), email: otherCust.email, role: 'CUSTOMER', fullName: otherCust.fullName });
    providerToken = createSessionToken({ id: String(providerUserId), email: prov.email, role: 'PROVIDER_ADMIN', fullName: prov.fullName, companyId: String(companyId) });
  });

  afterAll(async () => {
    await PaymentModel.deleteMany({ companyId });
    await InvoiceModel.deleteMany({ companyId });
    await BookingModel.deleteMany({ _id: bookingId });
    await ServiceListingModel.deleteMany({ _id: serviceId });
    await ServiceCategoryModel.deleteMany({ _id: categoryId });
    await CompanyModel.deleteMany({ _id: companyId });
    await UserModel.deleteMany({ _id: { $in: [customerId, otherCustomerId, providerUserId] } });
    server?.close();
  });

  it('runs complete invoice issuance, isolation, pending payment submission, and provider confirmation', async () => {
    // 1. Provider generates invoice
    const createRes = await fetch(`${baseUrl}/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${providerToken}` },
      body: JSON.stringify({
        bookingId: String(bookingId),
        lineItems: [{ description: 'MSA Drafting', quantity: 1, unitPrice: 10000 }],
        discountAmount: 0,
        taxRate: 18,
        currency: 'INR',
        status: 'ISSUED',
      }),
    });
    expect(createRes.status).toBe(201);
    const createJson = await createRes.json();
    expect(createJson.data.status).toBe('ISSUED');
    expect(createJson.data.totalAmount).toBe(11800);
    expect(createJson.data.outstandingAmount).toBe(11800);
    createdInvoiceId = createJson.data._id;

    // 2. Customer sees invoice in /invoices/my
    const myRes = await fetch(`${baseUrl}/invoices/my`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(myRes.status).toBe(200);
    const myJson = await myRes.json();
    expect(myJson.data.items.some((i: { _id: string }) => i._id === createdInvoiceId)).toBe(true);

    // 3. Other customer is blocked from viewing invoice (403)
    const forbidRes = await fetch(`${baseUrl}/invoices/${createdInvoiceId}`, {
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
    });
    expect(forbidRes.status).toBe(403);

    // 4. Customer submits manual payment reference -> stays PENDING, invoice NOT marked PAID
    const paySubRes = await fetch(`${baseUrl}/invoices/${createdInvoiceId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        amount: 11800,
        paymentMethod: 'UPI',
        externalReference: 'UTR-99887766',
        confirmImmediately: true, // Customer cannot self-confirm
      }),
    });
    expect(paySubRes.status).toBe(201);
    const paySubJson = await paySubRes.json();
    expect(paySubJson.data.payment.status).toBe('PENDING');
    expect(paySubJson.data.invoice.status).toBe('ISSUED');
    createdPaymentId = paySubJson.data.payment._id;

    // 5. Provider confirms payment -> PAID + receiptNumber + metrics updated
    const confirmRes = await fetch(`${baseUrl}/invoices/${createdInvoiceId}/payments/${createdPaymentId}/confirm`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(confirmRes.status).toBe(200);
    const confirmJson = await confirmRes.json();
    expect(confirmJson.data.payment.status).toBe('PAID');
    expect(confirmJson.data.payment.receiptNumber).toMatch(/^RCPT-/);
    expect(confirmJson.data.invoice.status).toBe('PAID');
    expect(confirmJson.data.invoice.amountPaid).toBe(11800);
    expect(confirmJson.data.invoice.outstandingAmount).toBe(0);

    // 6. Provider /invoices/company metrics match real DB records
    const compRes = await fetch(`${baseUrl}/invoices/company`, {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    expect(compRes.status).toBe(200);
    const compJson = await compRes.json();
    expect(compJson.data.metrics.totalInvoiced).toBe(11800);
    expect(compJson.data.metrics.amountReceived).toBe(11800);
    expect(compJson.data.metrics.outstandingAmount).toBe(0);
    expect(compJson.data.metrics.paidCount).toBe(1);
  });
});
