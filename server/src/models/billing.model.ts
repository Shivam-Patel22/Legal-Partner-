import mongoose, { Schema, Document } from 'mongoose';

export type PaymentStatus = 'PENDING_INTEGRATION' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface IPayment extends Document {
  bookingId: mongoose.Types.ObjectId;
  quotationId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  status: PaymentStatus;
  gateway: string;
  externalReference?: string;
  paidAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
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
    gateway: { type: String, default: 'NONE', trim: true },
    externalReference: { type: String, trim: true },
    paidAt: { type: Date },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

PaymentSchema.index({ bookingId: 1 });
PaymentSchema.index({ customerId: 1, createdAt: -1 });
PaymentSchema.index({ companyId: 1, createdAt: -1 });

export const PaymentModel = mongoose.model<IPayment>('Payment', PaymentSchema);

export interface IInvoice extends Document {
  invoiceNumber: string;
  bookingId: mongoose.Types.ObjectId;
  paymentId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  lineItems: Array<{ description: string; amount: number }>;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  status: 'DRAFT' | 'ISSUED' | 'PAID' | 'VOID';
  issuedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    lineItems: [
      {
        description: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'ISSUED', 'PAID', 'VOID'],
      default: 'ISSUED',
    },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

InvoiceSchema.index({ customerId: 1, createdAt: -1 });
InvoiceSchema.index({ companyId: 1, createdAt: -1 });
InvoiceSchema.index({ bookingId: 1 });

export const InvoiceModel = mongoose.model<IInvoice>('Invoice', InvoiceSchema);
