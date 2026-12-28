import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { InvoiceModel, PaymentModel } from '../models/billing.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ConsultantBookingModel } from '../models/consultant.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { UserModel } from '../models/user.model.js';
import { finalizeConsultantBookingPayment } from './consultants.routes.js';
import {
  createRazorpayOrder,
  getRazorpayConfigAsync,
  getRazorpayPublicStatusAsync,
  saveRazorpayConfig,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  type RazorpayMode,
} from '../services/razorpay.service.js';
import { logger } from '../utils/logger.js';

export const razorpayRouter = Router();

const ADMIN_ROLES = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

const createOrderSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().positive().optional(),
});

const verifyPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

const updateConfigSchema = z.object({
  mode: z.enum(['test', 'live']).optional(),
  testKeyId: z.string().trim().max(120).optional(),
  testKeySecret: z.string().trim().max(200).optional(),
  liveKeyId: z.string().trim().max(120).optional(),
  liveKeySecret: z.string().trim().max(200).optional(),
  webhookSecret: z.string().trim().max(200).optional(),
});

async function recomputeInvoiceTotals(invoiceId: mongoose.Types.ObjectId, lastPaymentId?: mongoose.Types.ObjectId) {
  const invoice = await InvoiceModel.findById(invoiceId);
  if (!invoice) return null;

  const paidAgg = await PaymentModel.aggregate([
    { $match: { invoiceId: invoice._id, status: 'PAID' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const totalPaid = Math.round((paidAgg[0]?.total || 0) * 100) / 100;
  const outstanding = Math.max(0, Math.round((invoice.totalAmount - totalPaid) * 100) / 100);

  invoice.amountPaid = totalPaid;
  invoice.outstandingAmount = outstanding;
  if (lastPaymentId) invoice.paymentId = lastPaymentId;

  if (outstanding === 0 && invoice.totalAmount > 0) {
    invoice.status = 'PAID';
    if (!invoice.paidAt) invoice.paidAt = new Date();
  } else if (totalPaid > 0) {
    invoice.status = 'PARTIALLY_PAID';
  }
  await invoice.save();
  return invoice;
}

// GET /api/v1/payments/razorpay/status - Safe status check (never exposes secrets)
razorpayRouter.get('/status', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    const data = await getRazorpayPublicStatusAsync(isAdmin);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/payments/razorpay/config - Admin-only encrypted key & mode configuration
razorpayRouter.put('/config', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid Razorpay configuration payload.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (parsed.data.testKeyId && !parsed.data.testKeyId.startsWith('rzp_test_')) {
      return next(new AppError('Test Key ID must start with "rzp_test_".', 400, 'INVALID_TEST_KEY'));
    }
    if (parsed.data.liveKeyId && !parsed.data.liveKeyId.startsWith('rzp_live_')) {
      return next(new AppError('Live Key ID must start with "rzp_live_".', 400, 'INVALID_LIVE_KEY'));
    }

    await saveRazorpayConfig(parsed.data, req.user!.email);
    const status = await getRazorpayPublicStatusAsync(true);

    void AuditLogModel.createAuditEntry({
      userId: req.user!.id,
      userEmail: req.user!.email,
      userRole: req.user!.role,
      action: 'RAZORPAY_CONFIG_UPDATED',
      resource: 'SETTINGS',
      resourceId: 'razorpay_config',
      details: {
        activeMode: status.activeMode,
        testConfigured: status.testConfigured,
        liveConfigured: status.liveConfigured,
        webhookConfigured: status.webhookConfigured,
      },
      status: 'SUCCESS',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    }).catch(() => {});

    res.status(200).json({ success: true, data: status });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/payments/razorpay/orders - Create Razorpay order for an invoice
razorpayRouter.post('/orders', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.invoiceId)) {
      return next(new AppError('Valid invoiceId is required.', 400, 'VALIDATION_ERROR'));
    }

    const invoice = await InvoiceModel.findById(parsed.data.invoiceId);
    if (!invoice) {
      return next(new AppError('Invoice not found.', 404, 'NOT_FOUND'));
    }
    if (['VOID', 'DRAFT', 'REFUNDED'].includes(invoice.status)) {
      return next(new AppError('Payments cannot be initiated for this invoice status.', 400, 'INVALID_INVOICE_STATE'));
    }

    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    const isCustomer = String(invoice.customerId) === req.user!.id;
    if (!isAdmin && !isCustomer) {
      return next(new AppError('Access denied to pay this invoice.', 403, 'FORBIDDEN'));
    }

    const alreadyPaid =
      typeof invoice.amountPaid === 'number'
        ? invoice.amountPaid
        : invoice.status === 'PAID'
          ? invoice.totalAmount
          : 0;
    const outstanding =
      typeof invoice.outstandingAmount === 'number'
        ? invoice.outstandingAmount
        : Math.max(0, Math.round((invoice.totalAmount - alreadyPaid) * 100) / 100);

    if (outstanding <= 0) {
      return next(new AppError('This invoice is already fully paid.', 400, 'ALREADY_PAID'));
    }

    const chargeAmount = parsed.data.amount ? Math.min(parsed.data.amount, outstanding) : outstanding;
    if (chargeAmount <= 0 || chargeAmount > outstanding) {
      return next(new AppError('Invalid payment amount.', 400, 'INVALID_AMOUNT'));
    }

    const currency = (invoice.currency || 'INR').toUpperCase();
    const amountPaise = Math.round(chargeAmount * 100);
    const receipt = `${invoice.invoiceNumber}-${Date.now().toString(36)}`.slice(0, 40);

    const cfg = await getRazorpayConfigAsync();
    const { order, keyId, mode } = await createRazorpayOrder({
      amountPaise,
      currency,
      receipt,
      mode: cfg.mode,
      notes: {
        invoiceId: String(invoice._id),
        invoiceNumber: invoice.invoiceNumber,
        bookingId: String(invoice.bookingId),
        customerId: String(invoice.customerId),
        mode: cfg.mode,
      },
    });

    await PaymentModel.create({
      bookingId: invoice.bookingId,
      invoiceId: invoice._id,
      customerId: invoice.customerId,
      companyId: invoice.companyId,
      amount: chargeAmount,
      currency,
      status: 'PENDING',
      paymentMethod: 'GATEWAY',
      gateway: 'RAZORPAY',
      externalReference: order.id,
      notes: `Razorpay ${mode.toUpperCase()} order created`,
      recordedBy: new mongoose.Types.ObjectId(req.user!.id),
    });

    const customerUser = await UserModel.findById(invoice.customerId)
      .select('fullName email phone')
      .lean();

    res.status(201).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        mode,
        receipt,
        invoiceId: String(invoice._id),
        invoiceNumber: invoice.invoiceNumber,
        prefill: {
          name: customerUser?.fullName || invoice.customerSnapshot?.name || '',
          email: customerUser?.email || invoice.customerSnapshot?.email || '',
          contact: customerUser?.phone || invoice.customerSnapshot?.phone || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/payments/razorpay/verify - Verify Checkout signature and mark payment PAID
razorpayRouter.post('/verify', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.invoiceId)) {
      return next(new AppError('Invalid payment verification payload.', 400, 'VALIDATION_ERROR'));
    }

    const { invoiceId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const invoice = await InvoiceModel.findById(invoiceId);
    if (!invoice) {
      return next(new AppError('Invoice not found.', 404, 'NOT_FOUND'));
    }

    const isAdmin = ADMIN_ROLES.includes(req.user!.role);
    const isCustomer = String(invoice.customerId) === req.user!.id;
    if (!isAdmin && !isCustomer) {
      return next(new AppError('Access denied to verify payment for this invoice.', 403, 'FORBIDDEN'));
    }

    const payment = await PaymentModel.findOne({
      invoiceId: invoice._id,
      gateway: 'RAZORPAY',
      externalReference: razorpay_order_id,
    });
    if (!payment) {
      return next(new AppError('Matching Razorpay order not found for this invoice.', 404, 'ORDER_NOT_FOUND'));
    }

    const mode: RazorpayMode = payment.notes?.includes('LIVE') ? 'live' : 'test';
    const isValid = await verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      mode,
    });

    if (!isValid) {
      return next(new AppError('Invalid Razorpay payment signature.', 400, 'INVALID_SIGNATURE'));
    }

    if (payment.status !== 'PAID') {
      const receiptNumber = payment.receiptNumber || `RZP-${Date.now().toString(36).toUpperCase()}`;
      payment.status = 'PAID';
      payment.receiptNumber = receiptNumber;
      payment.notes = `Razorpay ${mode.toUpperCase()} verified (${razorpay_payment_id})`;
      payment.verifiedAt = new Date();
      payment.paidAt = new Date();
      await payment.save();

      await recomputeInvoiceTotals(invoice._id, payment._id);

      await NotificationModel.create({
        userId: invoice.customerId,
        type: 'PAYMENT_CONFIRMED',
        title: `Payment Confirmed: ${invoice.invoiceNumber}`,
        message: `Online payment of ${payment.currency} ${payment.amount.toLocaleString()} confirmed via Razorpay (Receipt ${receiptNumber}).`,
        link: `/workspace?tab=invoices&invoiceId=${invoice._id}`,
        metadata: { invoiceId: invoice._id, paymentId: payment._id },
      }).catch(() => {});

      const company = await CompanyModel.findById(invoice.companyId).select('ownerId').lean();
      if (company?.ownerId) {
        await NotificationModel.create({
          userId: company.ownerId,
          type: 'PAYMENT_CONFIRMED',
          title: `Payment Received: ${invoice.invoiceNumber}`,
          message: `Received ${payment.currency} ${payment.amount.toLocaleString()} via Razorpay (Receipt ${receiptNumber}).`,
          link: `/workspace?tab=invoices`,
          metadata: { invoiceId: invoice._id, paymentId: payment._id },
        }).catch(() => {});
      }
    }

    const updatedInvoice = await InvoiceModel.findById(invoice._id).lean();
    res.status(200).json({
      success: true,
      data: {
        payment,
        invoice: updatedInvoice,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/payments/razorpay/webhook - Server-to-server webhook verification
razorpayRouter.post('/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.get('x-razorpay-signature') || '';
    const rawBody = (req as Request & { rawBody?: string }).rawBody || JSON.stringify(req.body || {});

    if (!(await verifyRazorpayWebhookSignature({ rawBody, signature }))) {
      logger.warn('Rejected Razorpay webhook due to invalid signature');
      return next(new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE'));
    }

    const event = (req.body?.event as string) || '';
    const entity = req.body?.payload?.payment?.entity as
      | { id?: string; order_id?: string; status?: string }
      | undefined;

    if (entity?.order_id) {
      const payment = await PaymentModel.findOne({
        gateway: 'RAZORPAY',
        externalReference: entity.order_id,
      });

      if (payment) {
        if (event === 'payment.captured' && payment.status !== 'PAID') {
          payment.status = 'PAID';
          payment.receiptNumber = payment.receiptNumber || `RZP-${Date.now().toString(36).toUpperCase()}`;
          payment.notes = `Razorpay webhook captured (${entity.id || 'unknown'})`;
          payment.verifiedAt = new Date();
          payment.paidAt = new Date();
          await payment.save();
          if (payment.invoiceId) {
            await recomputeInvoiceTotals(payment.invoiceId, payment._id);
          }
        } else if (event === 'payment.failed' && payment.status === 'PENDING') {
          payment.status = 'FAILED';
          payment.notes = `Razorpay webhook failed (${entity.id || 'unknown'})`;
          await payment.save();
        }
      } else {
        const consultantBooking = await ConsultantBookingModel.findOne({
          razorpayOrderId: entity.order_id,
        });
        if (consultantBooking) {
          const eventId =
            (req.get('x-razorpay-event-id') || '').trim() ||
            `${event}:${entity.id || entity.order_id}`;
          if (event === 'payment.captured' && entity.id) {
            await finalizeConsultantBookingPayment(consultantBooking, entity.id, eventId);
          } else if (event === 'payment.failed' && consultantBooking.status === 'held') {
            consultantBooking.status = 'expired';
            await consultantBooking.save();
          }
        }
      }
    }

    res.status(200).json({ success: true, received: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/payments/razorpay/test-order - Authenticated demo/test checkout order
razorpayRouter.post('/test-order', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        amount: z.number().min(1).max(100000).default(1),
        description: z.string().trim().max(120).optional(),
      })
      .safeParse(req.body || {});
    if (!parsed.success) {
      return next(new AppError('Amount must be between INR 1 and INR 100,000.', 400, 'VALIDATION_ERROR'));
    }

    const cfg = await getRazorpayConfigAsync();
    const receipt = `TEST-${Date.now().toString(36).toUpperCase()}`;
    const { order, keyId, mode } = await createRazorpayOrder({
      amountPaise: Math.round(parsed.data.amount * 100),
      currency: 'INR',
      receipt,
      mode: cfg.mode,
      notes: {
        purpose: 'payment_gateway_test',
        userId: req.user!.id,
        description: parsed.data.description || 'Gateway test payment',
      },
    });

    res.status(201).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        mode,
        receipt,
        prefill: {
          name: req.user!.fullName || '',
          email: req.user!.email || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/payments/razorpay/test-verify - Verify test/demo checkout signature
razorpayRouter.post('/test-verify', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        razorpay_order_id: z.string().min(1),
        razorpay_payment_id: z.string().min(1),
        razorpay_signature: z.string().min(1),
        mode: z.enum(['test', 'live']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid verification payload.', 400, 'VALIDATION_ERROR'));
    }

    const cfg = await getRazorpayConfigAsync();
    const mode: RazorpayMode = parsed.data.mode || cfg.mode;
    const valid = await verifyRazorpayPaymentSignature({
      orderId: parsed.data.razorpay_order_id,
      paymentId: parsed.data.razorpay_payment_id,
      signature: parsed.data.razorpay_signature,
      mode,
    });
    if (!valid) {
      return next(new AppError('Invalid Razorpay payment signature.', 400, 'INVALID_SIGNATURE'));
    }

    res.status(200).json({
      success: true,
      data: {
        verified: true,
        orderId: parsed.data.razorpay_order_id,
        paymentId: parsed.data.razorpay_payment_id,
        mode,
      },
    });
  } catch (err) {
    next(err);
  }
});
