import mongoose, { Schema, Document } from 'mongoose';

export type BookingStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'QUOTATION_SENT'
  | 'AWAITING_CUSTOMER_APPROVAL'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED';

export interface IBookingStatusHistory {
  status: BookingStatus;
  changedBy: mongoose.Types.ObjectId;
  changedByRole: string;
  note?: string;
  changedAt: Date;
}

export interface IBooking extends Document {
  bookingCode: string;
  customerId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  serviceId: mongoose.Types.ObjectId;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  agreedPrice?: number;
  currency: string;
  status: BookingStatus;
  requirementsSummary: string;
  customerDetails?: Record<string, unknown>;
  documentIds: mongoose.Types.ObjectId[];
  conversationId?: mongoose.Types.ObjectId;
  idempotencyKey?: string;
  statusHistory: IBookingStatusHistory[];
  completedAt?: Date;
  cancelledReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    bookingCode: { type: String, required: true, unique: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'ServiceListing', required: true },
    pricingModel: {
      type: String,
      required: true,
      enum: ['FIXED', 'STARTING_FROM', 'QUOTATION'],
    },
    agreedPrice: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    status: {
      type: String,
      required: true,
      enum: [
        'PENDING',
        'UNDER_REVIEW',
        'QUOTATION_SENT',
        'AWAITING_CUSTOMER_APPROVAL',
        'ACCEPTED',
        'IN_PROGRESS',
        'ADDITIONAL_INFO_REQUIRED',
        'COMPLETED',
        'CANCELLED',
        'REJECTED',
      ],
      default: 'PENDING',
    },
    requirementsSummary: { type: String, required: true, trim: true },
    customerDetails: { type: Schema.Types.Mixed },
    documentIds: [{ type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' }],
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    idempotencyKey: { type: String, trim: true, maxlength: 128 },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        changedByRole: { type: String, required: true },
        note: { type: String, trim: true },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    completedAt: { type: Date },
    cancelledReason: { type: String, trim: true },
  },
  { timestamps: true }
);

BookingSchema.index({ customerId: 1, status: 1, createdAt: -1 });
BookingSchema.index({ companyId: 1, status: 1, createdAt: -1 });
BookingSchema.index({ serviceId: 1 });
BookingSchema.index(
  { customerId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

export const BookingModel = mongoose.model<IBooking>('Booking', BookingSchema);

export type QuotationStatus = 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'REVISED';

export interface IQuotation extends Document {
  bookingId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  serviceId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  estimatedDeliveryDays?: number;
  scopeNotes: string;
  deliverables: string[];
  validUntil?: Date;
  status: QuotationStatus;
  respondedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuotationSchema = new Schema<IQuotation>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'ServiceListing', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    estimatedDeliveryDays: { type: Number, min: 1 },
    scopeNotes: { type: String, required: true, trim: true },
    deliverables: [{ type: String, trim: true }],
    validUntil: { type: Date },
    status: {
      type: String,
      required: true,
      enum: ['SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'REVISED'],
      default: 'SENT',
    },
    respondedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
  },
  { timestamps: true }
);

QuotationSchema.index({ bookingId: 1, createdAt: -1 });
QuotationSchema.index({ customerId: 1, status: 1 });
QuotationSchema.index({ companyId: 1, status: 1 });

export const QuotationModel = mongoose.model<IQuotation>('Quotation', QuotationSchema);
