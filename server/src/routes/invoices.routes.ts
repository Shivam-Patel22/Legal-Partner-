import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { InvoiceModel, PaymentModel, type InvoiceStatus } from '../models/billing.model.js';
import { BookingModel } from '../models/booking.model.js';
import { CompanyModel } from '../models/company.model.js';
import { UserModel } from '../models/user.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { buildMarketplaceInvoicePdf, sanitizePdfFilename } from '../utils/pdfInvoice.js';

export const invoicesRouter = Router();

const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER'];
const ADMIN_ROLES = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

async function resolveProviderCompanyId(req: Request): Promise<string | null> {
  if (req.user?.companyId && mongoose.Types.ObjectId.isValid(req.user.companyId)) {
    return req.user.companyId;
  }
  if (req.user?.id && mongoose.Types.ObjectId.isValid(req.user.id)) {
    const company = await CompanyModel.findOne({ ownerId: req.user.id }).select('_id').lean();
    if (company) return String(company._id);
  }
  return null;
}

function isOverdue(inv: { status: string; dueDate?: Date | string | null }): boolean {
  if (!inv.dueDate) return false;
  if (!['ISSUED', 'UNPAID', 'PARTIALLY_PAID'].includes(inv.status)) return false;
  return new Date(inv.dueDate).getTime() < Date.now();
}

function normalizeInvoiceForResponse<
  T extends {
    status: string;
    dueDate?: Date | string | null;
    totalAmount: number;
    amountPaid?: number;
    outstandingAmount?: number;
  },
>(
  inv: T
): T & {
  effectiveStatus: string;
  paymentStatus: 'PAID' | 'PENDING' | 'VOID' | 'REFUNDED' | 'DRAFT';
  amountPaid: number;
  outstandingAmount: number;
} {
  const paid = typeof inv.amountPaid === 'number' ? inv.amountPaid : inv.status === 'PAID' ? inv.totalAmount : 0;
  const outstanding =
    typeof inv.outstandingAmount === 'number'
      ? inv.outstandingAmount
      : Math.max(0, inv.totalAmount - paid);
  const effectiveStatus = isOverdue(inv) ? 'OVERDUE' : inv.status;
  const paymentStatus: 'PAID' | 'PENDING' | 'VOID' | 'REFUNDED' | 'DRAFT' =
    inv.status === 'VOID'
      ? 'VOID'
      : inv.status === 'REFUNDED'
      ? 'REFUNDED'
      : inv.status === 'DRAFT'
      ? 'DRAFT'
      : inv.status === 'PAID' && outstanding === 0
      ? 'PAID'
      : 'PENDING';
  return {
    ...inv,
    amountPaid: paid,
    outstandingAmount: outstanding,
    effectiveStatus,
    paymentStatus,
  };
}

const createInvoiceSchema = z.object({
  bookingId: z.string().min(1),
  lineItems: z
    .array(
      z.object({
        description: z.string().trim().min(1),
        quantity: z.number().min(1).default(1),
        unitPrice: z.number().min(0),
      })
    )
    .min(1),
  discountAmount: z.number().min(0).default(0),
  taxRate: z.number().min(0).max(100).default(0),
  currency: z.string().trim().min(2).max(8).default('INR'),
  dueDate: z.string().optional(),
  paymentTerms: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
  status: z.enum(['DRAFT', 'ISSUED']).default('ISSUED'),
  providerGstin: z.string().trim().max(40).optional(),
  customerGstin: z.string().trim().max(40).optional(),
  customerBillingAddress: z.string().trim().max(400).optional(),
});

const recordPaymentSchema = z.object({
  amount: z.number().positive(),
  paymentMethod: z.enum(['BANK_TRANSFER', 'UPI', 'CARD', 'CHEQUE', 'MANUAL', 'GATEWAY']).default('BANK_TRANSFER'),
  externalReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
  confirmImmediately: z.boolean().default(false),
});

// GET /api/v1/invoices/my - Customer's invoices with search, filter, sort, pagination
invoicesRouter.get('/my', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customerId = new mongoose.Types.ObjectId(req.user!.id);
    const {
      search = '',
      status = '',
      companyId = '',
      from = '',
      to = '',
      sort = 'newest',
      page = '1',
      limit = '20',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {
      customerId,
      // Customers do not see provider internal drafts
      status: { $ne: 'DRAFT' },
    };

    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ invoiceNumber: rx }, { serviceName: rx }];
    }

    if (status && status !== 'ALL') {
      if (status === 'OVERDUE') {
        filter.status = { $in: ['ISSUED', 'UNPAID', 'PARTIALLY_PAID'] };
        filter.dueDate = { $lt: new Date() };
      } else {
        filter.status = status;
      }
    }

    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) {
      filter.companyId = new mongoose.Types.ObjectId(companyId);
    }

    if (from || to) {
      const dateRange: Record<string, Date> = {};
      if (from) dateRange.$gte = new Date(from);
      if (to) dateRange.$lte = new Date(to);
      filter.issuedAt = dateRange;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const sortSpec: Record<string, 1 | -1> =
      sort === 'oldest'
        ? { issuedAt: 1 }
        : sort === 'amount_desc'
          ? { totalAmount: -1 }
          : sort === 'amount_asc'
            ? { totalAmount: 1 }
            : { issuedAt: -1 };

    const [items, total, payments] = await Promise.all([
      InvoiceModel.find(filter)
        .populate('bookingId', 'bookingCode status pricingModel')
        .populate('companyId', 'name slug logoUrl')
        .sort(sortSpec)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      InvoiceModel.countDocuments(filter),
      PaymentModel.find({ customerId }).sort({ createdAt: -1 }).lean(),
    ]);

    const normalized = items.map(normalizeInvoiceForResponse);

    res.json({
      success: true,
      data: {
        items: normalized,
        payments,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/invoices/company - Provider's invoices, payment history & real financial metrics
invoicesRouter.get('/company', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!PROVIDER_ROLES.includes(req.user!.role) && !ADMIN_ROLES.includes(req.user!.role)) {
      return next(new AppError('Only provider accounts can access company billing', 403, 'FORBIDDEN'));
    }

    const companyIdStr = await resolveProviderCompanyId(req);
    if (!companyIdStr) {
      return next(new AppError('Company profile not found for this provider', 404, 'COMPANY_NOT_FOUND'));
    }

    const companyId = new mongoose.Types.ObjectId(companyIdStr);
    const { status = '', search = '' } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { companyId };
    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ invoiceNumber: rx }, { serviceName: rx }];
    }
    if (status && status !== 'ALL') {
      if (status === 'OVERDUE') {
        filter.status = { $in: ['ISSUED', 'UNPAID', 'PARTIALLY_PAID'] };
        filter.dueDate = { $lt: new Date() };
      } else if (status === 'UNPAID') {
        filter.status = { $in: ['ISSUED', 'UNPAID', 'PARTIALLY_PAID'] };
      } else {
        filter.status = status;
      }
    }

    const [allCompanyInvoices, filteredInvoices, payments] = await Promise.all([
      InvoiceModel.find({ companyId }).select('status totalAmount amountPaid outstandingAmount dueDate').lean(),
      InvoiceModel.find(filter)
        .populate('bookingId', 'bookingCode status serviceId')
        .populate('customerId', 'fullName email')
        .sort({ createdAt: -1 })
        .lean(),
      PaymentModel.find({ companyId })
        .populate('invoiceId', 'invoiceNumber')
        .populate('bookingId', 'bookingCode')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    let totalInvoiced = 0;
    let amountReceived = 0;
    let outstandingAmount = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    for (const inv of allCompanyInvoices) {
      if (inv.status === 'VOID' || inv.status === 'DRAFT' || inv.status === 'REFUNDED') continue;
      totalInvoiced += inv.totalAmount || 0;
      const paid = typeof inv.amountPaid === 'number' ? inv.amountPaid : inv.status === 'PAID' ? inv.totalAmount : 0;
      const out = typeof inv.outstandingAmount === 'number' ? inv.outstandingAmount : Math.max(0, inv.totalAmount - paid);
      amountReceived += paid;
      outstandingAmount += out;
      if (inv.status === 'PAID') paidCount += 1;
      else pendingCount += 1;
      if (isOverdue(inv)) overdueCount += 1;
    }

    res.json({
      success: true,
      data: {
        items: filteredInvoices.map(normalizeInvoiceForResponse),
        payments,
        metrics: {
          totalInvoiced,
          amountReceived,
          outstandingAmount,
          paidCount,
          pendingCount,
          overdueCount,
          totalCount: allCompanyInvoices.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

async function fetchAuthorizedInvoice(req: Request, invoiceId: string) {
  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    throw new AppError('Invalid invoice ID', 400, 'INVALID_ID');
  }

  const isAdmin = ADMIN_ROLES.includes(req.user!.role);
  const [invoice, providerCompanyId] = await Promise.all([
    InvoiceModel.findById(invoiceId)
      .populate('bookingId', 'bookingCode status pricingModel agreedPrice createdAt')
      .populate('companyId', 'name slug logoUrl headquarters contactEmail contactPhone')
      .populate('customerId', 'fullName email')
      .lean(),
    PROVIDER_ROLES.includes(req.user!.role) ? resolveProviderCompanyId(req) : Promise.resolve(null),
  ]);

  if (!invoice) {
    throw new AppError('Invoice not found', 404, 'NOT_FOUND');
  }

  const invCustomerId = String((invoice.customerId as { _id?: unknown })?._id || invoice.customerId);
  const invCompanyId = String((invoice.companyId as { _id?: unknown })?._id || invoice.companyId);
  const isCustomer = invCustomerId === req.user!.id;
  const isProvider = Boolean(providerCompanyId && providerCompanyId === invCompanyId);

  if (!isAdmin && !isCustomer && !isProvider) {
    throw new AppError('Access denied to this invoice', 403, 'FORBIDDEN');
  }
  if (isCustomer && invoice.status === 'DRAFT') {
    throw new AppError('Invoice is still in draft and not yet issued', 404, 'NOT_FOUND');
  }

  const bookingRef = (invoice.bookingId as { _id?: unknown })?._id || invoice.bookingId;
  const paymentQuery = bookingRef
    ? { $or: [{ invoiceId: invoice._id }, { bookingId: bookingRef }] }
    : { invoiceId: invoice._id };
  const payments = await PaymentModel.find(paymentQuery).sort({ createdAt: -1 }).lean();

  return { invoice, payments };
}

// GET /api/v1/invoices/:id/pdf - Read-only PDF export (customer, provider, or admin only)
invoicesRouter.get('/:id/pdf', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { invoice, payments } = await fetchAuthorizedInvoice(req, req.params.id);
    const normalized = normalizeInvoiceForResponse(invoice);
    const companyPop = invoice.companyId as {
      name?: string;
      headquarters?: string;
      contactEmail?: string;
      contactPhone?: string;
    } | null;
    const customerPop = invoice.customerId as {
      fullName?: string;
      email?: string;
    } | null;
    const bookingPop = invoice.bookingId as { bookingCode?: string } | null;

    const pdfBuffer = buildMarketplaceInvoicePdf(
      {
        invoiceNumber: normalized.invoiceNumber,
        serviceName: normalized.serviceName,
        status: normalized.status,
        effectiveStatus: normalized.effectiveStatus,
        paymentStatus: normalized.paymentStatus,
        currency: normalized.currency,
        issuedAt: normalized.issuedAt,
        dueDate: normalized.dueDate,
        paidAt: normalized.paidAt,
        subtotal: normalized.subtotal,
        discountAmount: normalized.discountAmount,
        taxRate: normalized.taxRate,
        taxAmount: normalized.taxAmount,
        totalAmount: normalized.totalAmount,
        amountPaid: normalized.amountPaid,
        outstandingAmount: normalized.outstandingAmount,
        paymentTerms: normalized.paymentTerms,
        notes: normalized.notes,
        lineItems: normalized.lineItems || [],
        bookingCode: bookingPop?.bookingCode,
        providerSnapshot: {
          name: normalized.providerSnapshot?.name || companyPop?.name,
          address: normalized.providerSnapshot?.address || companyPop?.headquarters,
          email: normalized.providerSnapshot?.email || companyPop?.contactEmail,
          phone: normalized.providerSnapshot?.phone || companyPop?.contactPhone,
          gstin: normalized.providerSnapshot?.gstin,
          taxId: normalized.providerSnapshot?.taxId,
        },
        customerSnapshot: {
          name: normalized.customerSnapshot?.name || customerPop?.fullName,
          companyName: normalized.customerSnapshot?.companyName,
          billingAddress: normalized.customerSnapshot?.billingAddress,
          email: normalized.customerSnapshot?.email || customerPop?.email,
          phone: normalized.customerSnapshot?.phone,
          gstin: normalized.customerSnapshot?.gstin,
        },
      },
      payments.map((p) => ({
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        paymentMethod: p.paymentMethod,
        externalReference: p.externalReference,
        receiptNumber: p.receiptNumber,
        paidAt: p.paidAt,
      }))
    );

    const safeFilename = sanitizePdfFilename(normalized.invoiceNumber);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.pdf"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/invoices/:id - Detailed invoice view (customer, provider, or admin only)
invoicesRouter.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { invoice, payments } = await fetchAuthorizedInvoice(req, req.params.id);

    res.json({
      success: true,
      data: {
        invoice: normalizeInvoiceForResponse(invoice),
        payments,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/invoices - Provider creates a new invoice linked to an actual booking
invoicesRouter.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!PROVIDER_ROLES.includes(req.user!.role) && !ADMIN_ROLES.includes(req.user!.role)) {
      return next(new AppError('Only providers can generate invoices', 403, 'FORBIDDEN'));
    }

    const parsed = createInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid invoice payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const { bookingId, lineItems, discountAmount, taxRate, currency, dueDate, paymentTerms, notes, status } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return next(new AppError('Invalid booking ID', 400, 'INVALID_ID'));
    }

    const [booking, providerCompanyId] = await Promise.all([
      BookingModel.findById(bookingId)
        .populate('serviceId', 'title')
        .lean(),
      resolveProviderCompanyId(req),
    ]);
    if (!booking) {
      return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
    }

    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    if (!isAdmin && (!providerCompanyId || String(booking.companyId) !== providerCompanyId)) {
      return next(new AppError('You can only invoice bookings belonging to your company', 403, 'FORBIDDEN'));
    }

    const [company, customer] = await Promise.all([
      CompanyModel.findById(booking.companyId).select('name logoUrl headquarters contactEmail contactPhone').lean(),
      UserModel.findById(booking.customerId).select('fullName email').lean(),
    ]);

    const normalizedItems = lineItems.map((li) => ({
      description: li.description,
      quantity: li.quantity,
      unitPrice: li.unitPrice,
      amount: Math.round(li.quantity * li.unitPrice * 100) / 100,
    }));
    const subtotal = Math.round(normalizedItems.reduce((s, li) => s + li.amount, 0) * 100) / 100;
    const clampedDiscount = Math.min(subtotal, Math.max(0, discountAmount));
    const taxableAmount = Math.round((subtotal - clampedDiscount) * 100) / 100;
    const taxAmount = Math.round(((taxableAmount * taxRate) / 100) * 100) / 100;
    const totalAmount = Math.round((taxableAmount + taxAmount) * 100) / 100;

    const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const serviceTitle = (booking.serviceId as { title?: string })?.title || 'Legal Service';
    const customerDetails = (booking.customerDetails || {}) as Record<string, string>;

    const invoice = await InvoiceModel.create({
      invoiceNumber,
      bookingId: booking._id,
      serviceId: (booking.serviceId as { _id?: mongoose.Types.ObjectId })?._id || booking.serviceId,
      serviceName: serviceTitle,
      customerId: booking.customerId,
      companyId: booking.companyId,
      lineItems: normalizedItems,
      subtotal,
      discountAmount: clampedDiscount,
      taxRate,
      taxableAmount,
      taxAmount,
      totalAmount,
      amountPaid: 0,
      outstandingAmount: totalAmount,
      currency: currency || booking.currency || 'INR',
      status,
      issuedAt: new Date(),
      dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      paymentTerms: paymentTerms || 'Due within 14 days of issue',
      notes,
      providerSnapshot: {
        name: company?.name,
        logoUrl: company?.logoUrl,
        address: company?.headquarters || '',
        email: company?.contactEmail,
        phone: company?.contactPhone,
        gstin: parsed.data.providerGstin,
      },
      customerSnapshot: {
        name: customerDetails.fullName || customer?.fullName,
        companyName: customerDetails.companyName,
        billingAddress: parsed.data.customerBillingAddress || customerDetails.city,
        email: customerDetails.email || customer?.email,
        phone: customerDetails.phone,
        gstin: parsed.data.customerGstin,
      },
    });

    if (status === 'ISSUED') {
      await NotificationModel.create({
        userId: booking.customerId,
        type: 'INVOICE_ISSUED',
        title: `Invoice Issued: ${invoiceNumber}`,
        message: `${company?.name || 'Provider'} issued invoice ${invoiceNumber} for ${invoice.currency} ${totalAmount.toLocaleString()} (${serviceTitle}).`,
        link: `/workspace?tab=invoices&invoiceId=${invoice._id}`,
        metadata: { invoiceId: invoice._id, bookingId: booking._id },
      });
    }

    res.status(201).json({ success: true, data: normalizeInvoiceForResponse(invoice.toObject()) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/invoices/:id/status - Issue a draft or void an unpaid invoice
invoicesRouter.patch('/:id/status', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid invoice ID', 400, 'INVALID_ID'));
    }

    const bodySchema = z.object({ status: z.enum(['ISSUED', 'VOID']) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid status update', 400, 'VALIDATION_ERROR'));
    }

    const invoice = await InvoiceModel.findById(req.params.id);
    if (!invoice) {
      return next(new AppError('Invoice not found', 404, 'NOT_FOUND'));
    }

    const providerCompanyId = await resolveProviderCompanyId(req);
    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    if (!isAdmin && (!providerCompanyId || String(invoice.companyId) !== providerCompanyId)) {
      return next(new AppError('Access denied to update this invoice', 403, 'FORBIDDEN'));
    }

    if (parsed.data.status === 'VOID' && invoice.status === 'PAID') {
      return next(new AppError('Cannot void an already paid invoice', 400, 'ALREADY_PAID'));
    }

    const wasDraft = invoice.status === 'DRAFT';
    invoice.status = parsed.data.status as InvoiceStatus;
    if (parsed.data.status === 'ISSUED' && wasDraft) {
      invoice.issuedAt = new Date();
    }
    if (parsed.data.status === 'VOID') {
      invoice.cancelledAt = new Date();
    }
    await invoice.save();

    if (parsed.data.status === 'ISSUED' && wasDraft) {
      await NotificationModel.create({
        userId: invoice.customerId,
        type: 'INVOICE_ISSUED',
        title: `Invoice Issued: ${invoice.invoiceNumber}`,
        message: `Invoice ${invoice.invoiceNumber} for ${invoice.currency} ${invoice.totalAmount.toLocaleString()} is now available.`,
        link: `/workspace?tab=invoices&invoiceId=${invoice._id}`,
        metadata: { invoiceId: invoice._id, bookingId: invoice.bookingId },
      });
    }

    res.json({ success: true, data: normalizeInvoiceForResponse(invoice.toObject()) });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/invoices/:id/payments - Record a payment (customer submits PENDING ref; provider/admin confirms PAID)
invoicesRouter.post('/:id/payments', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid invoice ID', 400, 'INVALID_ID'));
    }

    const parsed = recordPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid payment payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const invoice = await InvoiceModel.findById(req.params.id);
    if (!invoice) {
      return next(new AppError('Invoice not found', 404, 'NOT_FOUND'));
    }
    if (invoice.status === 'VOID' || invoice.status === 'DRAFT') {
      return next(new AppError('Payments cannot be recorded on draft or voided invoices', 400, 'INVALID_INVOICE_STATE'));
    }

    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    const isCustomer = String(invoice.customerId) === req.user!.id;
    const providerCompanyId = PROVIDER_ROLES.includes(req.user!.role) ? await resolveProviderCompanyId(req) : null;
    const isProvider = Boolean(providerCompanyId && providerCompanyId === String(invoice.companyId));

    if (!isAdmin && !isCustomer && !isProvider) {
      return next(new AppError('Access denied to record payment for this invoice', 403, 'FORBIDDEN'));
    }

    // Only provider/admin can mark a payment as confirmed PAID; customer submissions stay PENDING until verified
    const canConfirm = (isProvider || isAdmin) && parsed.data.confirmImmediately;
    const paymentStatus = canConfirm ? 'PAID' : 'PENDING';
    const receiptNumber = canConfirm ? `RCPT-${Date.now().toString(36).toUpperCase()}` : undefined;

    const payment = await PaymentModel.create({
      bookingId: invoice.bookingId,
      invoiceId: invoice._id,
      customerId: invoice.customerId,
      companyId: invoice.companyId,
      amount: parsed.data.amount,
      currency: invoice.currency,
      status: paymentStatus,
      paymentMethod: parsed.data.paymentMethod,
      gateway: 'MANUAL',
      externalReference: parsed.data.externalReference,
      receiptNumber,
      notes: parsed.data.notes,
      recordedBy: new mongoose.Types.ObjectId(req.user!.id),
      verifiedAt: canConfirm ? new Date() : undefined,
      paidAt: canConfirm ? new Date() : undefined,
    });

    if (canConfirm) {
      const paidAgg = await PaymentModel.aggregate([
        { $match: { invoiceId: invoice._id, status: 'PAID' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);
      const totalPaid = Math.round((paidAgg[0]?.total || 0) * 100) / 100;
      const outstanding = Math.max(0, Math.round((invoice.totalAmount - totalPaid) * 100) / 100);
      invoice.amountPaid = totalPaid;
      invoice.outstandingAmount = outstanding;
      invoice.paymentId = payment._id;
      if (outstanding === 0) {
        invoice.status = 'PAID';
        invoice.paidAt = new Date();
      } else if (totalPaid > 0) {
        invoice.status = 'PARTIALLY_PAID';
      }
      await invoice.save();

      await NotificationModel.create({
        userId: invoice.customerId,
        type: 'PAYMENT_CONFIRMED',
        title: `Payment Confirmed: ${invoice.invoiceNumber}`,
        message: `Payment of ${invoice.currency} ${parsed.data.amount.toLocaleString()} verified (Receipt ${receiptNumber}).`,
        link: `/workspace?tab=invoices&invoiceId=${invoice._id}`,
        metadata: { invoiceId: invoice._id, paymentId: payment._id },
      });
    } else {
      const company = await CompanyModel.findById(invoice.companyId).select('ownerId').lean();
      if (company?.ownerId) {
        await NotificationModel.create({
          userId: company.ownerId,
          type: 'PAYMENT_SUBMITTED',
          title: `Payment Reference Submitted: ${invoice.invoiceNumber}`,
          message: `Customer submitted a ${parsed.data.paymentMethod} payment reference (${parsed.data.amount} ${invoice.currency}) for verification.`,
          link: `/workspace?tab=invoices`,
          metadata: { invoiceId: invoice._id, paymentId: payment._id },
        });
      }
    }

    res.status(201).json({
      success: true,
      data: {
        payment,
        invoice: normalizeInvoiceForResponse(invoice.toObject()),
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/invoices/:id/payments/:paymentId/confirm - Provider/Admin confirms a PENDING payment
invoicesRouter.patch('/:id/payments/:paymentId/confirm', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(req.params.paymentId)) {
      return next(new AppError('Invalid ID', 400, 'INVALID_ID'));
    }

    const invoice = await InvoiceModel.findById(req.params.id);
    if (!invoice) return next(new AppError('Invoice not found', 404, 'NOT_FOUND'));

    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    const providerCompanyId = PROVIDER_ROLES.includes(req.user!.role) ? await resolveProviderCompanyId(req) : null;
    const isProvider = Boolean(providerCompanyId && providerCompanyId === String(invoice.companyId));
    if (!isAdmin && !isProvider) {
      return next(new AppError('Only the provider or admin can confirm payments', 403, 'FORBIDDEN'));
    }

    const payment = await PaymentModel.findOne({ _id: req.params.paymentId, invoiceId: invoice._id });
    if (!payment) return next(new AppError('Payment record not found', 404, 'NOT_FOUND'));

    payment.status = 'PAID';
    payment.verifiedAt = new Date();
    payment.paidAt = payment.paidAt || new Date();
    payment.receiptNumber = payment.receiptNumber || `RCPT-${Date.now().toString(36).toUpperCase()}`;
    await payment.save();

    const paidAgg = await PaymentModel.aggregate([
      { $match: { invoiceId: invoice._id, status: 'PAID' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalPaid = Math.round((paidAgg[0]?.total || 0) * 100) / 100;
    const outstanding = Math.max(0, Math.round((invoice.totalAmount - totalPaid) * 100) / 100);
    invoice.amountPaid = totalPaid;
    invoice.outstandingAmount = outstanding;
    invoice.paymentId = payment._id;
    if (outstanding === 0) {
      invoice.status = 'PAID';
      invoice.paidAt = new Date();
    } else if (totalPaid > 0) {
      invoice.status = 'PARTIALLY_PAID';
    }
    await invoice.save();

    await NotificationModel.create({
      userId: invoice.customerId,
      type: 'PAYMENT_CONFIRMED',
      title: `Payment Receipt: ${invoice.invoiceNumber}`,
      message: `Your payment of ${invoice.currency} ${payment.amount.toLocaleString()} has been confirmed (Receipt ${payment.receiptNumber}).`,
      link: `/workspace?tab=invoices&invoiceId=${invoice._id}`,
      metadata: { invoiceId: invoice._id, paymentId: payment._id },
    });

    res.json({
      success: true,
      data: {
        payment,
        invoice: normalizeInvoiceForResponse(invoice.toObject()),
      },
    });
  } catch (err) {
    next(err);
  }
});
