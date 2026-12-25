import mongoose, { Schema, Document } from 'mongoose';

export type SubscriptionPaymentStatus = 'CREATED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
export type SubscriptionBillingCycle = 'monthly' | 'yearly';

/**
 * Valid forward-only status transitions.
 * Once a transaction is verified SUCCESS, delayed or out-of-order webhooks
 * must NEVER revert it to FAILED, CANCELLED, or PENDING.
 */
export const ALLOWED_PAYMENT_TRANSITIONS: Record<
  SubscriptionPaymentStatus,
  readonly SubscriptionPaymentStatus[]
> = {
  CREATED: ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'],
  PENDING: ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'],
  SUCCESS: ['SUCCESS'],
  FAILED: ['FAILED'],
  CANCELLED: ['CANCELLED'],
};

export function canTransitionPaymentStatus(
  from: SubscriptionPaymentStatus,
  to: SubscriptionPaymentStatus
): boolean {
  return ALLOWED_PAYMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface ISubscriptionTransaction extends Document {
  transactionId: string;
  userId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  planId: string;
  planKey: string;
  planName: string;
  billingCycle: SubscriptionBillingCycle;
  amount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  gateway: string;
  gatewayMode?: 'test' | 'live';
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  invoiceId?: mongoose.Types.ObjectId;
  invoiceNumber?: string;
  status: SubscriptionPaymentStatus;
  paymentMethod?: string;
  failureReason?: string;
  idempotencyKey?: string;
  webhookEventIds: string[];
  emailSentAt?: Date;
  subscriptionStartDate?: Date;
  subscriptionEndDate?: Date;
  verifiedAt?: Date;
  paidAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionTransactionSchema = new Schema<ISubscriptionTransaction>(
  {
    transactionId: { type: String, required: true, unique: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    planId: { type: String, required: true, trim: true },
    planKey: { type: String, required: true, trim: true, lowercase: true },
    planName: { type: String, required: true, trim: true },
    billingCycle: {
      type: String,
      required: true,
      enum: ['monthly', 'yearly'],
      default: 'monthly',
    },
    amount: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'INR', uppercase: true, trim: true },
    gateway: { type: String, required: true, default: 'UNCONFIGURED', trim: true },
    gatewayMode: { type: String, enum: ['test', 'live'] },
    gatewayOrderId: { type: String, trim: true, sparse: true, unique: true },
    gatewayPaymentId: { type: String, trim: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'SubscriptionInvoice' },
    invoiceNumber: { type: String, trim: true },
    status: {
      type: String,
      required: true,
      enum: ['CREATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'],
      default: 'CREATED',
    },
    paymentMethod: { type: String, trim: true },
    failureReason: { type: String, trim: true, maxlength: 300 },
    idempotencyKey: { type: String, trim: true, sparse: true, unique: true },
    webhookEventIds: { type: [String], default: [] },
    emailSentAt: { type: Date },
    subscriptionStartDate: { type: Date },
    subscriptionEndDate: { type: Date },
    verifiedAt: { type: Date },
    paidAt: { type: Date },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

SubscriptionTransactionSchema.index({ userId: 1, createdAt: -1 });
SubscriptionTransactionSchema.index({ status: 1, createdAt: -1 });
SubscriptionTransactionSchema.index({ planKey: 1, status: 1 });

export const SubscriptionTransactionModel = mongoose.model<ISubscriptionTransaction>(
  'SubscriptionTransaction',
  SubscriptionTransactionSchema
);

export interface IUserSubscription extends Document {
  userId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  planKey: string;
  planName: string;
  billingCycle: SubscriptionBillingCycle;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED';
  source?: 'PAYMENT' | 'ADMIN_GRANT';
  grantedBy?: mongoose.Types.ObjectId;
  grantedAt?: Date;
  grantNotes?: string;
  startDate: Date;
  endDate: Date;
  lastTransactionId: string;
  entitlements: string[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSubscriptionSchema = new Schema<IUserSubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    planKey: { type: String, required: true, trim: true, lowercase: true },
    planName: { type: String, required: true, trim: true },
    billingCycle: {
      type: String,
      required: true,
      enum: ['monthly', 'yearly'],
      default: 'monthly',
    },
    status: {
      type: String,
      required: true,
      enum: ['ACTIVE', 'EXPIRED', 'CANCELLED', 'SUSPENDED'],
      default: 'ACTIVE',
    },
    source: {
      type: String,
      enum: ['PAYMENT', 'ADMIN_GRANT'],
      default: 'PAYMENT',
    },
    grantedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    grantedAt: { type: Date },
    grantNotes: { type: String, trim: true, maxlength: 500 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    lastTransactionId: { type: String, required: true, trim: true },
    entitlements: { type: [String], default: [] },
  },
  { timestamps: true }
);

UserSubscriptionSchema.index({ status: 1, endDate: 1 });

export const UserSubscriptionModel = mongoose.model<IUserSubscription>(
  'UserSubscription',
  UserSubscriptionSchema
);

export interface ISubscriptionInvoice extends Document {
  invoiceNumber: string;
  transactionId: string;
  userId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  planName: string;
  planKey: string;
  billingCycle: SubscriptionBillingCycle;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  status: 'PAID';
  paymentMethod?: string;
  issuedAt: Date;
  paidAt: Date;
  subscriptionStartDate?: Date;
  subscriptionEndDate?: Date;
  customerSnapshot: {
    fullName: string;
    email: string;
    phone?: string;
    companyName?: string;
  };
  companySnapshot: {
    name: string;
    email?: string;
    address?: string;
    gstin?: string;
    website?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionInvoiceSchema = new Schema<ISubscriptionInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    transactionId: { type: String, required: true, unique: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    planName: { type: String, required: true, trim: true },
    planKey: { type: String, required: true, trim: true },
    billingCycle: { type: String, required: true, enum: ['monthly', 'yearly'] },
    subtotal: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'INR', uppercase: true },
    status: { type: String, required: true, enum: ['PAID'], default: 'PAID' },
    paymentMethod: { type: String, trim: true },
    issuedAt: { type: Date, required: true, default: Date.now },
    paidAt: { type: Date, required: true },
    subscriptionStartDate: { type: Date },
    subscriptionEndDate: { type: Date },
    customerSnapshot: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
      phone: { type: String, trim: true },
      companyName: { type: String, trim: true },
    },
    companySnapshot: {
      name: { type: String, required: true, trim: true },
      email: { type: String, trim: true },
      address: { type: String, trim: true },
      gstin: { type: String, trim: true },
      website: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

SubscriptionInvoiceSchema.index({ userId: 1, issuedAt: -1 });

export const SubscriptionInvoiceModel = mongoose.model<ISubscriptionInvoice>(
  'SubscriptionInvoice',
  SubscriptionInvoiceSchema
);
