import mongoose, { Schema, Document } from 'mongoose';

export type PaymentStatus = 'PENDING_INTEGRATION' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PaymentMethod = 'BANK_TRANSFER' | 'UPI' | 'CARD' | 'CHEQUE' | 'MANUAL' | 'GATEWAY';
export type InvoiceStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'UNPAID'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'VOID'
  | 'REFUNDED';

export interface IPayment extends Document {
  bookingId?: mongoose.Types.ObjectId;
  engagementId?: mongoose.Types.ObjectId;
  milestoneId?: mongoose.Types.ObjectId;
  invoiceId?: mongoose.Types.ObjectId;
  quotationId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: PaymentMethod;
  gateway: string;
  externalReference?: string;
  receiptNumber?: string;
  notes?: string;
  recordedBy?: mongoose.Types.ObjectId;
  verifiedAt?: Date;
  paidAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking' },
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement' },
    milestoneId: { type: Schema.Types.ObjectId, ref: 'Milestone' },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
    quotationId: { type: Schema.Types.ObjectId, ref: 'Quotation' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    status: {
      type: String,
      required: true,
      enum: ['PENDING_INTEGRATION', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING_INTEGRATION',
    },
    paymentMethod: {
      type: String,
      enum: ['BANK_TRANSFER', 'UPI', 'CARD', 'CHEQUE', 'MANUAL', 'GATEWAY'],
      default: 'MANUAL',
    },
    gateway: { type: String, default: 'NONE', trim: true },
    externalReference: { type: String, trim: true },
    receiptNumber: { type: String, trim: true },
    notes: { type: String, trim: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    paidAt: { type: Date },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

PaymentSchema.index({ bookingId: 1 });
PaymentSchema.index({ invoiceId: 1, createdAt: -1 });
PaymentSchema.index({ customerId: 1, createdAt: -1 });
PaymentSchema.index({ companyId: 1, createdAt: -1 });

export const PaymentModel = mongoose.model<IPayment>('Payment', PaymentSchema);

export interface IInvoice extends Document {
  invoiceNumber: string;
  bookingId?: mongoose.Types.ObjectId;
  engagementId?: mongoose.Types.ObjectId;
  milestoneId?: mongoose.Types.ObjectId;
  serviceId?: mongoose.Types.ObjectId;
  serviceName?: string;
  paymentId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  lineItems: Array<{ description: string; quantity?: number; unitPrice?: number; amount: number }>;
  subtotal: number;
  discountAmount?: number;
  taxRate?: number;
  taxableAmount?: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid?: number;
  outstandingAmount?: number;
  currency: string;
  status: InvoiceStatus;
  issuedAt: Date;
  dueDate?: Date;
  paidAt?: Date;
  cancelledAt?: Date;
  paymentTerms?: string;
  notes?: string;
  providerSnapshot?: {
    name?: string;
    logoUrl?: string;
    address?: string;
    email?: string;
    phone?: string;
    gstin?: string;
    taxId?: string;
  };
  customerSnapshot?: {
    name?: string;
    companyName?: string;
    billingAddress?: string;
    email?: string;
    phone?: string;
    gstin?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking' },
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement' },
    milestoneId: { type: Schema.Types.ObjectId, ref: 'Milestone' },
    serviceId: { type: Schema.Types.ObjectId, ref: 'ServiceListing' },
    serviceName: { type: String, trim: true },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    lineItems: [
      {
        description: { type: String, required: true, trim: true },
        quantity: { type: Number, default: 1, min: 1 },
        unitPrice: { type: Number, min: 0 },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    taxableAmount: { type: Number, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    outstandingAmount: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'ISSUED', 'UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'VOID', 'REFUNDED'],
      default: 'ISSUED',
    },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date },
    paidAt: { type: Date },
    cancelledAt: { type: Date },
    paymentTerms: { type: String, trim: true, default: 'Due within 14 days of issue' },
    notes: { type: String, trim: true },
    providerSnapshot: {
      name: { type: String, trim: true },
      logoUrl: { type: String, trim: true },
      address: { type: String, trim: true },
      email: { type: String, trim: true },
      phone: { type: String, trim: true },
      gstin: { type: String, trim: true },
      taxId: { type: String, trim: true },
    },
    customerSnapshot: {
      name: { type: String, trim: true },
      companyName: { type: String, trim: true },
      billingAddress: { type: String, trim: true },
      email: { type: String, trim: true },
      phone: { type: String, trim: true },
      gstin: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

InvoiceSchema.index({ customerId: 1, status: 1, createdAt: -1 });
InvoiceSchema.index({ customerId: 1, issuedAt: -1 });
InvoiceSchema.index({ companyId: 1, status: 1, createdAt: -1 });
InvoiceSchema.index({ companyId: 1, issuedAt: -1 });
InvoiceSchema.index({ bookingId: 1 });

export const InvoiceModel = mongoose.model<IInvoice>('Invoice', InvoiceSchema);
