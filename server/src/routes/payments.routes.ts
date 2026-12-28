import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import mongoose, { type HydratedDocument } from 'mongoose';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { CmsPricingPlanModel } from '../models/cms.model.js';
import { NotificationModel } from '../models/notification.model.js';
import {
  SubscriptionInvoiceModel,
  SubscriptionTransactionModel,
  UserSubscriptionModel,
  canTransitionPaymentStatus,
  type ISubscriptionInvoice,
  type ISubscriptionTransaction,
  type SubscriptionBillingCycle,
  type SubscriptionPaymentStatus,
} from '../models/subscriptionPayment.model.js';
import { UserModel } from '../models/user.model.js';
import { sendBrevoEmail } from '../services/brevoEmail.service.js';
import { ensureDefaultPricingPlansSeeded } from '../services/cmsDemoSeed.service.js';
import {
  getActivePaymentGatewayAdapter,
  sanitizeFailureReason,
} from '../services/paymentGateway.adapter.js';
import { logger } from '../utils/logger.js';
import { buildSubscriptionInvoicePdf } from '../utils/pdfInvoice.js';

export const paymentsRouter = Router();

const ADMIN_ROLES = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

const createOrderSchema = z.object({
  planId: z.string().trim().min(1).max(120),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
});

const verifySchema = z.object({
  transactionId: z.string().trim().min(1).max(120),
  gatewayOrderId: z.string().trim().max(200).optional(),
  gatewayPaymentId: z.string().trim().max(200).optional(),
  signature: z.string().trim().max(400).optional(),
  payload: z.record(z.unknown()).optional(),
});

function generateTransactionId(): string {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TXN-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

function generateInvoiceNumber(): string {
  const year = new Date().getUTCFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SUB-INV-${year}-${rand}`;
}

function parseNumericPrice(priceLabel: string | undefined): number | null {
  if (!priceLabel) return null;
  const normalized = priceLabel.trim();
  if (/^free$/i.test(normalized)) return 0;
  if (/^custom$/i.test(normalized)) return null;
  const cleaned = normalized.replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
}

function getConfiguredTaxRate(): number {
  const raw = Number.parseFloat(process.env.PAYMENT_TAX_RATE || '0');
  if (!Number.isFinite(raw) || raw < 0 || raw > 100) return 0;
  return raw;
}

function getConfiguredCompanySnapshot() {
  return {
    name: (process.env.COMPANY_LEGAL_NAME || 'My Legal Team').trim(),
    email: (process.env.COMPANY_SUPPORT_EMAIL || '').trim() || undefined,
    address: (process.env.COMPANY_REGISTERED_ADDRESS || '').trim() || undefined,
    gstin: (process.env.COMPANY_GSTIN || '').trim() || undefined,
    website: (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.mylegalteam.cv').trim(),
  };
}

function getSiteOrigin(): string {
  const configured = (process.env.CLIENT_ORIGIN || '').split(',')[0]?.trim();
  return (configured || 'https://www.mylegalteam.cv').replace(/\/+$/, '');
}

function computeSubscriptionDates(billingCycle: SubscriptionBillingCycle, fromDate = new Date()) {
  const startDate = new Date(fromDate);
  const endDate = new Date(fromDate);
  if (billingCycle === 'yearly') {
    endDate.setUTCFullYear(endDate.getUTCFullYear() + 1);
  } else {
    endDate.setUTCMonth(endDate.getUTCMonth() + 1);
  }
  return { startDate, endDate };
}

interface SafeTransactionInput {
  transactionId?: string;
  planId?: string;
  planKey?: string;
  planName?: string;
  billingCycle?: SubscriptionBillingCycle;
  amount?: number;
  taxRate?: number;
  taxAmount?: number;
  totalAmount?: number;
  currency?: string;
  gateway?: string;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  invoiceNumber?: string | null;
  status?: SubscriptionPaymentStatus;
  paymentMethod?: string | null;
  failureReason?: string | null;
  subscriptionStartDate?: Date | string | null;
  subscriptionEndDate?: Date | string | null;
  verifiedAt?: Date | string | null;
  paidAt?: Date | string | null;
  cancelledAt?: Date | string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

function toSafeTransactionView(tx: SafeTransactionInput) {
  return {
    transactionId: tx.transactionId,
    planId: tx.planId,
    planKey: tx.planKey,
    planName: tx.planName,
    billingCycle: tx.billingCycle,
    amount: tx.amount,
    taxRate: tx.taxRate ?? 0,
    taxAmount: tx.taxAmount ?? 0,
    totalAmount: tx.totalAmount,
    currency: tx.currency,
    gateway: tx.gateway,
    gatewayOrderId: tx.gatewayOrderId || null,
    gatewayPaymentId: tx.gatewayPaymentId || null,
    invoiceNumber: tx.invoiceNumber || null,
    status: tx.status as SubscriptionPaymentStatus,
    paymentMethod: tx.paymentMethod || null,
    failureReason: tx.failureReason || null,
    subscriptionStartDate: tx.subscriptionStartDate || null,
    subscriptionEndDate: tx.subscriptionEndDate || null,
    verifiedAt: tx.verifiedAt || null,
    paidAt: tx.paidAt || null,
    cancelledAt: tx.cancelledAt || null,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  };
}

async function sendConfirmationEmailOnce(
  tx: ISubscriptionTransaction,
  invoice: ISubscriptionInvoice
): Promise<void> {
  if (tx.emailSentAt) return;
  try {
    const startStr = tx.subscriptionStartDate
      ? tx.subscriptionStartDate.toISOString().slice(0, 10)
      : 'Immediate';
    const endStr = tx.subscriptionEndDate
      ? tx.subscriptionEndDate.toISOString().slice(0, 10)
      : 'N/A';
    const invoiceUrl = `${getSiteOrigin()}/payment/success?transactionId=${encodeURIComponent(
      tx.transactionId
    )}`;

    await sendBrevoEmail({
      to: invoice.customerSnapshot.email,
      subject: `Payment Confirmed — ${tx.planName} Plan (${tx.transactionId})`,
      htmlContent: `
        <div style="font-family: sans-serif; color: #080808; line-height: 1.6;">
          <h2>Payment Successful!</h2>
          <p>Hi ${invoice.customerSnapshot.fullName},</p>
          <p>Your payment for the <strong>${tx.planName}</strong> plan (${tx.billingCycle}) has been verified.</p>
          <ul>
            <li><strong>Transaction ID:</strong> ${tx.transactionId}</li>
            <li><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</li>
            <li><strong>Amount Paid:</strong> ${tx.currency} ${tx.totalAmount.toFixed(2)}</li>
            <li><strong>Subscription Active From:</strong> ${startStr}</li>
            <li><strong>Subscription Valid Until:</strong> ${endStr}</li>
          </ul>
          <p>View your receipt and download your PDF invoice: <a href="${invoiceUrl}">${invoiceUrl}</a></p>
        </div>
      `,
    });

    await SubscriptionTransactionModel.updateOne(
      { _id: tx._id, emailSentAt: { $exists: false } },
      { $set: { emailSentAt: new Date() } }
    );
  } catch (err) {
    // Email failure must NEVER reverse a verified payment.
    logger.warn('Payment confirmation email failed', {
      context: {
        transactionId: tx.transactionId,
        error: err instanceof Error ? err.message : String(err),
      },
    });
  }
}

/**
 * Atomically finalizes a verified successful payment:
 * - transitions transaction status to SUCCESS exactly once
 * - activates/updates UserSubscription
 * - creates SubscriptionInvoice (deduplicated by unique transactionId)
 * - sends confirmation notification & email (non-blocking)
 */
async function finalizeVerifiedSuccess(
  tx: HydratedDocument<ISubscriptionTransaction>,
  verification: {
    gatewayPaymentId?: string;
    paymentMethod?: string;
  }
): Promise<{
  transaction: HydratedDocument<ISubscriptionTransaction>;
  invoice: HydratedDocument<ISubscriptionInvoice> | null;
}> {
  const now = new Date();
  const { startDate, endDate } = computeSubscriptionDates(tx.billingCycle, now);

  // Atomic guard: only transition non-SUCCESS records once
  const updated = await SubscriptionTransactionModel.findOneAndUpdate(
    { _id: tx._id, status: { $in: ['CREATED', 'PENDING'] } },
    {
      $set: {
        status: 'SUCCESS',
        verifiedAt: now,
        paidAt: now,
        subscriptionStartDate: startDate,
        subscriptionEndDate: endDate,
        ...(verification.gatewayPaymentId ? { gatewayPaymentId: verification.gatewayPaymentId } : {}),
        ...(verification.paymentMethod ? { paymentMethod: verification.paymentMethod } : {}),
      },
      $unset: { failureReason: 1 },
    },
    { new: true }
  );

  const activeTx = updated || (await SubscriptionTransactionModel.findById(tx._id));
  if (!activeTx) {
    throw new AppError('Transaction record not found.', 404, 'TRANSACTION_NOT_FOUND');
  }

  // Idempotently fetch or create invoice (unique index on transactionId prevents duplicates)
  let invoice = await SubscriptionInvoiceModel.findOne({ transactionId: activeTx.transactionId });
  if (!invoice && activeTx.status === 'SUCCESS') {
    const user = await UserModel.findById(activeTx.userId)
      .select('fullName email phone companyName')
      .lean();
    try {
      invoice = await SubscriptionInvoiceModel.create({
        invoiceNumber: activeTx.invoiceNumber || generateInvoiceNumber(),
        transactionId: activeTx.transactionId,
        userId: activeTx.userId,
        companyId: activeTx.companyId,
        planName: activeTx.planName,
        planKey: activeTx.planKey,
        billingCycle: activeTx.billingCycle,
        subtotal: activeTx.amount,
        taxRate: activeTx.taxRate,
        taxAmount: activeTx.taxAmount,
        totalAmount: activeTx.totalAmount,
        currency: activeTx.currency,
        status: 'PAID',
        paymentMethod: activeTx.paymentMethod,
        issuedAt: now,
        paidAt: activeTx.paidAt || now,
        subscriptionStartDate: activeTx.subscriptionStartDate || startDate,
        subscriptionEndDate: activeTx.subscriptionEndDate || endDate,
        customerSnapshot: {
          fullName: user?.fullName || 'Customer',
          email: user?.email || '',
          phone: user?.phone || undefined,
          companyName: user?.companyName || undefined,
        },
        companySnapshot: getConfiguredCompanySnapshot(),
      });
      await SubscriptionTransactionModel.updateOne(
        { _id: activeTx._id },
        { $set: { invoiceId: invoice._id, invoiceNumber: invoice.invoiceNumber } }
      );
      activeTx.invoiceId = invoice._id as mongoose.Types.ObjectId;
      activeTx.invoiceNumber = invoice.invoiceNumber;
    } catch (err) {
      // Handle race condition where another webhook created the invoice simultaneously
      invoice = await SubscriptionInvoiceModel.findOne({ transactionId: activeTx.transactionId });
      if (!invoice) {
        logger.error('Failed to generate subscription invoice after verified payment', {
          context: { transactionId: activeTx.transactionId },
          err,
        });
      }
    }
  }

  // Activate subscription only when this call performed the transition to SUCCESS
  if (updated) {
    const planDoc = await CmsPricingPlanModel.findOne({ planKey: activeTx.planKey })
      .select('features')
      .lean();
    await UserSubscriptionModel.findOneAndUpdate(
      { userId: activeTx.userId },
      {
        $set: {
          companyId: activeTx.companyId,
          planKey: activeTx.planKey,
          planName: activeTx.planName,
          billingCycle: activeTx.billingCycle,
          status: 'ACTIVE',
          source: 'PAYMENT',
          startDate,
          endDate,
          lastTransactionId: activeTx.transactionId,
          entitlements: Array.isArray(planDoc?.features) ? planDoc.features : [],
        },
      },
      { upsert: true, new: true }
    );

    void NotificationModel.create({
      userId: activeTx.userId,
      type: 'PAYMENT_CONFIRMED',
      title: `Subscription Activated: ${activeTx.planName}`,
      message: `Payment of ${activeTx.currency} ${activeTx.totalAmount.toFixed(
        2
      )} verified (${activeTx.transactionId}).`,
      link: `/payment/success?transactionId=${encodeURIComponent(activeTx.transactionId)}`,
      metadata: { transactionId: activeTx.transactionId },
    }).catch(() => {});

    void AuditLogModel.createAuditEntry({
      userId: String(activeTx.userId),
      userEmail: invoice?.customerSnapshot.email || '',
      userRole: 'SUBSCRIBER',
      action: 'SUBSCRIPTION_PAYMENT_VERIFIED',
      resource: 'PAYMENT',
      resourceId: activeTx.transactionId,
      details: {
        planKey: activeTx.planKey,
        billingCycle: activeTx.billingCycle,
        totalAmount: activeTx.totalAmount,
        currency: activeTx.currency,
        gateway: activeTx.gateway,
      },
      status: 'SUCCESS',
    }).catch(() => {});

    if (invoice && invoice.customerSnapshot.email) {
      void sendConfirmationEmailOnce(activeTx, invoice);
    }
  }

  return { transaction: activeTx, invoice };
}

// GET /api/v1/payments/config - Safe public gateway readiness check (no secrets)
paymentsRouter.get('/config', async (_req: Request, res: Response) => {
  const adapter = await getActivePaymentGatewayAdapter();
  res.status(200).json({
    success: true,
    data: {
      gatewayConfigured: adapter.isConfigured,
      gateway: adapter.name,
      currency: 'INR',
      taxRate: getConfiguredTaxRate(),
      supportEmail: (process.env.COMPANY_SUPPORT_EMAIL || '').trim() || null,
    },
  });
});

// POST /api/v1/payments/create-order - Server-priced payment initiation
paymentsRouter.post(
  '/create-order',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            'Valid planId and billingCycle are required.',
            400,
            'VALIDATION_ERROR',
            parsed.error.flatten()
          )
        );
      }

      if (!mongoose.Types.ObjectId.isValid(req.user!.id)) {
        return next(new AppError('Authenticated user account is required for checkout.', 401, 'AUTH_REQUIRED'));
      }

      const idempotencyKey = (req.get('Idempotency-Key') || '').trim().slice(0, 120) || undefined;
      if (idempotencyKey) {
        const existingTx = await SubscriptionTransactionModel.findOne({
          idempotencyKey,
          userId: req.user!.id,
        }).lean();
        if (existingTx) {
          return res.status(200).json({
            success: true,
            data: { transaction: toSafeTransactionView(existingTx), idempotentReplay: true },
          });
        }
      }

      await ensureDefaultPricingPlansSeeded();
      const planKey = parsed.data.planId.toLowerCase();
      const plan = await CmsPricingPlanModel.findOne({
        $or: [
          { planKey },
          ...(mongoose.Types.ObjectId.isValid(parsed.data.planId)
            ? [{ _id: parsed.data.planId }]
            : []),
        ],
        isEnabled: true,
      }).lean();

      if (!plan) {
        return next(new AppError('Selected subscription plan was not found.', 404, 'PLAN_NOT_FOUND'));
      }

      const rawPrice =
        parsed.data.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
      const baseAmount = parseNumericPrice(rawPrice);
      if (baseAmount === null || baseAmount <= 0) {
        return next(
          new AppError(
            'This plan does not support online checkout. Please contact sales or sign up free.',
            400,
            'PLAN_NOT_PURCHASABLE'
          )
        );
      }

      const adapter = await getActivePaymentGatewayAdapter();
      if (!adapter.isConfigured) {
        return next(
          new AppError(
            'Online payment gateway is awaiting official provider configuration. Your selected plan has been saved for when payments go live.',
            503,
            'PAYMENT_GATEWAY_NOT_CONFIGURED',
            {
              planKey: plan.planKey,
              planName: plan.name,
              billingCycle: parsed.data.billingCycle,
              amount: baseAmount,
              currency: 'INR',
            }
          )
        );
      }

      const taxRate = getConfiguredTaxRate();
      const taxAmount = Math.round(baseAmount * (taxRate / 100) * 100) / 100;
      const totalAmount = Math.round((baseAmount + taxAmount) * 100) / 100;
      const currency = 'INR';
      const transactionId = generateTransactionId();
      const origin = getSiteOrigin();

      const tx = await SubscriptionTransactionModel.create({
        transactionId,
        userId: new mongoose.Types.ObjectId(req.user!.id),
        ...(req.user?.companyId && mongoose.Types.ObjectId.isValid(req.user.companyId)
          ? { companyId: new mongoose.Types.ObjectId(req.user.companyId) }
          : {}),
        planId: String(plan._id),
        planKey: plan.planKey,
        planName: plan.name,
        billingCycle: parsed.data.billingCycle,
        amount: baseAmount,
        taxRate,
        taxAmount,
        totalAmount,
        currency,
        gateway: adapter.name,
        status: 'CREATED',
        ...(idempotencyKey ? { idempotencyKey } : {}),
      });

      let order;
      try {
        order = await adapter.createOrder({
          transactionId,
          amount: totalAmount,
          currency,
          planKey: plan.planKey,
          planName: plan.name,
          customerEmail: req.user!.email,
          customerName: req.user!.fullName || req.user!.email,
          returnUrls: {
            success: `${origin}/payment/success?transactionId=${encodeURIComponent(transactionId)}`,
            failed: `${origin}/payment/failed?transactionId=${encodeURIComponent(transactionId)}`,
            pending: `${origin}/payment/pending?transactionId=${encodeURIComponent(transactionId)}`,
            cancelled: `${origin}/payment/cancelled?transactionId=${encodeURIComponent(transactionId)}`,
          },
        });
      } catch (orderErr) {
        tx.status = 'FAILED';
        tx.failureReason = sanitizeFailureReason(
          orderErr instanceof Error ? orderErr.message : String(orderErr)
        );
        await tx.save().catch(() => {});
        throw orderErr;
      }

      tx.gatewayOrderId = order.gatewayOrderId;
      tx.gatewayMode = order.mode;
      tx.status = 'PENDING';
      await tx.save();

      res.status(201).json({
        success: true,
        data: {
          transaction: toSafeTransactionView(tx),
          order,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/payments/verify - Server-side verification & subscription activation
paymentsRouter.post(
  '/verify',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = verifySchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid verification payload.', 400, 'VALIDATION_ERROR'));
      }

      const tx = await SubscriptionTransactionModel.findOne({
        transactionId: parsed.data.transactionId,
      });
      if (!tx) {
        return next(new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      const isAdmin = ADMIN_ROLES.includes(req.user!.role);
      if (!isAdmin && String(tx.userId) !== req.user!.id) {
        return next(new AppError('Access denied to this transaction.', 403, 'FORBIDDEN'));
      }

      if (tx.status === 'SUCCESS') {
        return res.status(200).json({
          success: true,
          data: { transaction: toSafeTransactionView(tx) },
        });
      }

      const adapter = await getActivePaymentGatewayAdapter();
      const result = await adapter.verifyPayment({
        transactionId: tx.transactionId,
        gatewayOrderId: parsed.data.gatewayOrderId || tx.gatewayOrderId,
        gatewayPaymentId: parsed.data.gatewayPaymentId,
        signature: parsed.data.signature,
        gatewayMode: tx.gatewayMode,
        payload: parsed.data.payload,
      });

      // Strict amount & currency validation when gateway returns them
      if (
        result.amount !== undefined &&
        Math.abs(result.amount - tx.totalAmount) > 0.01
      ) {
        return next(new AppError('Verified payment amount does not match order amount.', 400, 'AMOUNT_MISMATCH'));
      }
      if (
        result.currency &&
        result.currency.toUpperCase() !== tx.currency.toUpperCase()
      ) {
        return next(new AppError('Verified payment currency does not match order currency.', 400, 'CURRENCY_MISMATCH'));
      }

      if (result.verified && result.status === 'SUCCESS') {
        const finalized = await finalizeVerifiedSuccess(tx, {
          gatewayPaymentId: result.gatewayPaymentId,
          paymentMethod: result.paymentMethod,
        });
        return res.status(200).json({
          success: true,
          data: { transaction: toSafeTransactionView(finalized.transaction) },
        });
      }

      if (
        result.status !== 'PENDING' &&
        canTransitionPaymentStatus(tx.status, result.status)
      ) {
        tx.status = result.status;
        tx.failureReason = sanitizeFailureReason(result.failureReason);
        if (result.status === 'CANCELLED') tx.cancelledAt = new Date();
        await tx.save();
      }

      if (!tx) {
        return next(new AppError('Transaction not found after payment verification.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      res.status(200).json({
        success: true,
        data: { transaction: toSafeTransactionView(tx) },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/payments/status/:transactionId - Authoritative status check
paymentsRouter.get(
  '/status/:transactionId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const transactionId = req.params.transactionId?.trim();
      if (!transactionId) {
        return next(new AppError('Transaction ID is required.', 400, 'VALIDATION_ERROR'));
      }

      let tx = await SubscriptionTransactionModel.findOne({ transactionId });
      if (!tx) {
        return next(new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      const isAdmin = ADMIN_ROLES.includes(req.user!.role);
      if (!isAdmin && String(tx.userId) !== req.user!.id) {
        return next(new AppError('Access denied to this transaction.', 403, 'FORBIDDEN'));
      }

      // If still PENDING/CREATED and gateway is configured, query gateway server-side
      if (['CREATED', 'PENDING'].includes(tx.status)) {
        const adapter = await getActivePaymentGatewayAdapter();
        if (adapter.isConfigured) {
          const remote = await adapter.fetchTransactionStatus({
            transactionId: tx.transactionId,
            gatewayOrderId: tx.gatewayOrderId,
            gatewayPaymentId: tx.gatewayPaymentId,
            gatewayMode: tx.gatewayMode,
          });
          if (remote) {
            if (remote.verified && remote.status === 'SUCCESS') {
              const amountOk =
                remote.amount === undefined || Math.abs(remote.amount - tx.totalAmount) <= 0.01;
              const currencyOk =
                !remote.currency || remote.currency.toUpperCase() === tx.currency.toUpperCase();
              if (amountOk && currencyOk) {
                const finalized = await finalizeVerifiedSuccess(tx, {
                  gatewayPaymentId: remote.gatewayPaymentId,
                  paymentMethod: remote.paymentMethod,
                });
                tx = finalized.transaction;
              }
            } else if (
              remote.status !== 'PENDING' &&
              canTransitionPaymentStatus(tx.status, remote.status)
            ) {
              tx.status = remote.status;
              tx.failureReason = sanitizeFailureReason(remote.failureReason);
              if (remote.status === 'CANCELLED') tx.cancelledAt = new Date();
              await tx.save();
            }
          }
        }
      }

      if (!tx) {
        return next(new AppError('Transaction not found after payment verification.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      res.status(200).json({
        success: true,
        data: { transaction: toSafeTransactionView(tx) },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/payments/cancel/:transactionId - Confirm before cancelling
paymentsRouter.post(
  '/cancel/:transactionId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tx = await SubscriptionTransactionModel.findOne({
        transactionId: req.params.transactionId?.trim(),
      });
      if (!tx) {
        return next(new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      if (String(tx.userId) !== req.user!.id && !ADMIN_ROLES.includes(req.user!.role)) {
        return next(new AppError('Access denied to this transaction.', 403, 'FORBIDDEN'));
      }

      if (tx.status === 'SUCCESS') {
        return res.status(200).json({
          success: true,
          data: { transaction: toSafeTransactionView(tx) },
        });
      }

      // Check gateway status first so a browser close does not falsely cancel a captured payment
      const adapter = await getActivePaymentGatewayAdapter();
      if (adapter.isConfigured && tx.gatewayOrderId) {
        const remote = await adapter.fetchTransactionStatus({
          transactionId: tx.transactionId,
          gatewayOrderId: tx.gatewayOrderId,
          gatewayMode: tx.gatewayMode,
        });
        if (remote?.verified && remote.status === 'SUCCESS') {
          const finalized = await finalizeVerifiedSuccess(tx, {
            gatewayPaymentId: remote.gatewayPaymentId,
            paymentMethod: remote.paymentMethod,
          });
          return res.status(200).json({
            success: true,
            data: { transaction: toSafeTransactionView(finalized.transaction) },
          });
        }
        if (remote?.status === 'PENDING') {
          return res.status(200).json({
            success: true,
            data: { transaction: toSafeTransactionView(tx) },
          });
        }
      }

      if (canTransitionPaymentStatus(tx.status, 'CANCELLED')) {
        tx.status = 'CANCELLED';
        tx.failureReason = 'Payment was cancelled before completion.';
        tx.cancelledAt = new Date();
        await tx.save();
      }

      if (!tx) {
        return next(new AppError('Transaction not found after payment verification.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      res.status(200).json({
        success: true,
        data: { transaction: toSafeTransactionView(tx) },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/payments/history - Authenticated user's own payment history
paymentsRouter.get(
  '/history',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
      const filter: Record<string, unknown> = { userId: req.user!.id };
      if (['CREATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'].includes(status)) {
        filter.status = status;
      }

      const transactions = await SubscriptionTransactionModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      res.status(200).json({
        success: true,
        data: transactions.map((t) => toSafeTransactionView(t)),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/payments/subscription/me - Active subscription for dashboard display
paymentsRouter.get(
  '/subscription/me',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const subscription = await UserSubscriptionModel.findOne({ userId: req.user!.id }).lean();
      if (!subscription) {
        return res.status(200).json({ success: true, data: null });
      }
      const isExpired = subscription.endDate && new Date(subscription.endDate).getTime() < Date.now();
      res.status(200).json({
        success: true,
        data: {
          ...subscription,
          effectiveStatus: isExpired ? 'EXPIRED' : subscription.status,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/payments/invoice/:transactionId - Download PDF invoice (verified SUCCESS only)
paymentsRouter.get(
  '/invoice/:transactionId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const transactionId = req.params.transactionId?.trim();
      const tx = await SubscriptionTransactionModel.findOne({ transactionId }).lean();
      if (!tx) {
        return next(new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND'));
      }

      const isAdmin = ADMIN_ROLES.includes(req.user!.role);
      if (!isAdmin && String(tx.userId) !== req.user!.id) {
        return next(new AppError('Access denied to this invoice.', 403, 'FORBIDDEN'));
      }

      if (tx.status !== 'SUCCESS') {
        return next(
          new AppError(
            'Invoices are only available for verified successful payments.',
            400,
            'INVOICE_NOT_AVAILABLE'
          )
        );
      }

      const invoice = await SubscriptionInvoiceModel.findOne({ transactionId: tx.transactionId });
      if (!invoice) {
        return next(new AppError('Invoice is being prepared. Please try again shortly.', 404, 'INVOICE_PENDING'));
      }

      const pdfBuffer = buildSubscriptionInvoicePdf(invoice);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf"`
      );
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(pdfBuffer);
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/payments/webhook - Server-to-server webhook (raw body HMAC verified)
paymentsRouter.post('/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const adapter = await getActivePaymentGatewayAdapter();
    if (!adapter.isConfigured) {
      return next(new AppError('Payment gateway is not configured.', 503, 'PAYMENT_GATEWAY_NOT_CONFIGURED'));
    }

    const rawBody = (req as Request & { rawBody?: string }).rawBody || JSON.stringify(req.body || {});
    const valid = await adapter.verifyWebhookSignature(rawBody, req.headers);
    if (!valid) {
      logger.warn('Rejected subscription payment webhook due to invalid signature');
      return next(new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE'));
    }

    const event = adapter.parseWebhookEvent(req.body);
    if (!event) {
      return res.status(200).json({ success: true, ignored: true });
    }

    const lookup: Record<string, unknown> = event.transactionId
      ? { transactionId: event.transactionId }
      : event.gatewayOrderId
        ? { gatewayOrderId: event.gatewayOrderId }
        : {};
    if (Object.keys(lookup).length === 0) {
      return res.status(200).json({ success: true, ignored: true });
    }

    const tx = await SubscriptionTransactionModel.findOne(lookup);
    if (!tx) {
      return res.status(200).json({ success: true, ignored: true });
    }

    // Deduplicate repeated webhook events
    if (tx.webhookEventIds.includes(event.eventId)) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    // Push eventId atomically
    await SubscriptionTransactionModel.updateOne(
      { _id: tx._id },
      { $addToSet: { webhookEventIds: event.eventId } }
    );

    if (event.status === 'SUCCESS') {
      const amountOk =
        event.amount === undefined || Math.abs(event.amount - tx.totalAmount) <= 0.01;
      const currencyOk =
        !event.currency || event.currency.toUpperCase() === tx.currency.toUpperCase();
      if (!amountOk || !currencyOk) {
        logger.warn('Webhook amount/currency mismatch', {
          context: {
            transactionId: tx.transactionId,
            expected: `${tx.currency} ${tx.totalAmount}`,
            received: `${event.currency} ${event.amount}`,
          },
        });
        return next(new AppError('Webhook amount or currency mismatch.', 400, 'AMOUNT_MISMATCH'));
      }
      await finalizeVerifiedSuccess(tx, {
        gatewayPaymentId: event.gatewayPaymentId,
        paymentMethod: event.paymentMethod,
      });
    } else if (canTransitionPaymentStatus(tx.status, event.status)) {
      // Never downgrade a verified SUCCESS transaction
      await SubscriptionTransactionModel.updateOne(
        { _id: tx._id, status: { $in: ['CREATED', 'PENDING'] } },
        {
          $set: {
            status: event.status,
            failureReason: sanitizeFailureReason(event.failureReason),
            ...(event.status === 'CANCELLED' ? { cancelledAt: new Date() } : {}),
          },
        }
      );
    }

    res.status(200).json({ success: true, received: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/payments/admin/transactions - Read-only admin visibility
paymentsRouter.get(
  '/admin/transactions',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      const from = typeof req.query.from === 'string' ? req.query.from : '';
      const to = typeof req.query.to === 'string' ? req.query.to : '';

      const filter: Record<string, unknown> = {};
      if (['CREATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'].includes(status)) {
        filter.status = status;
      }
      if (from || to) {
        const createdAt: Record<string, Date> = {};
        if (from && !Number.isNaN(Date.parse(from))) createdAt.$gte = new Date(from);
        if (to && !Number.isNaN(Date.parse(to))) {
          const end = new Date(to);
          end.setUTCHours(23, 59, 59, 999);
          createdAt.$lte = end;
        }
        if (Object.keys(createdAt).length > 0) filter.createdAt = createdAt;
      }
      if (search) {
        const re = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { transactionId: re },
          { planName: re },
          { gatewayOrderId: re },
          { gatewayPaymentId: re },
        ];
      }

      const items = await SubscriptionTransactionModel.find(filter)
        .populate('userId', 'fullName email')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      res.status(200).json({
        success: true,
        data: items.map((item) => {
          const user = item.userId as unknown as { fullName?: string; email?: string } | null;
          return {
            ...toSafeTransactionView(item),
            customerName: user?.fullName || 'Customer',
            customerEmail: user?.email || '',
          };
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);
