import mongoose, { Schema, Document } from 'mongoose';

export type ConsultantStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface IWeeklyAvailabilitySlot {
  dayOfWeek: number; // 0 (Sunday) - 6 (Saturday)
  startTime: string; // HH:mm (24h)
  endTime: string;   // HH:mm (24h)
  enabled: boolean;
}

export interface IConsultantProfile extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  expertise: string[];
  yearsOfExperience: number;
  bio: string;
  hourlyRate: number;
  currency: string;
  documentId: mongoose.Types.ObjectId;
  status: ConsultantStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  weeklyAvailability: IWeeklyAvailabilitySlot[];
  blockedDates: string[];
  createdAt: Date;
  updatedAt: Date;
}

const WeeklyAvailabilitySchema = new Schema<IWeeklyAvailabilitySlot>(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const DEFAULT_WEEKLY_AVAILABILITY: IWeeklyAvailabilitySlot[] = [
  { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', enabled: true },
  { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', enabled: true },
  { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', enabled: true },
  { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', enabled: true },
  { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', enabled: true },
  { dayOfWeek: 6, startTime: '10:00', endTime: '14:00', enabled: false },
  { dayOfWeek: 0, startTime: '10:00', endTime: '14:00', enabled: false },
];

const ConsultantProfileSchema = new Schema<IConsultantProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    expertise: { type: [String], required: true, default: [] },
    yearsOfExperience: { type: Number, required: true, min: 0, max: 80 },
    bio: { type: String, required: true, trim: true, maxlength: 3000 },
    hourlyRate: { type: Number, required: true, min: 100, max: 500000 },
    currency: { type: String, required: true, default: 'INR', uppercase: true, trim: true },
    documentId: { type: Schema.Types.ObjectId, ref: 'MarketplaceDocument', required: true },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    rejectionReason: { type: String, trim: true, maxlength: 1000 },
    reviewedBy: { type: String, trim: true },
    reviewedAt: { type: Date },
    weeklyAvailability: {
      type: [WeeklyAvailabilitySchema],
      default: () => DEFAULT_WEEKLY_AVAILABILITY.map((s) => ({ ...s })),
    },
    blockedDates: { type: [String], default: [] },
  },
  { timestamps: true }
);

ConsultantProfileSchema.index({ status: 1, createdAt: -1 });
ConsultantProfileSchema.index({ status: 1, expertise: 1 });

export const ConsultantProfileModel = mongoose.model<IConsultantProfile>(
  'ConsultantProfile',
  ConsultantProfileSchema
);

export type ConsultantBookingStatus =
  | 'held'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'expired';

export type ConsultantPayoutStatus = 'pending' | 'paid';

export interface IConsultantBooking extends Document {
  bookingCode: string;
  consultantId: mongoose.Types.ObjectId;
  consultantUserId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  startAt: Date;
  endAt: Date;
  workDetails: string;
  hourlyRate: number;
  totalAmount: number;
  commissionRate: number;
  commissionAmount: number;
  consultantAmount: number;
  currency: string;
  status: ConsultantBookingStatus;
  holdExpiresAt?: Date;
  meetingLink?: string;
  cancellationReason?: string;
  cancelledBy?: 'customer' | 'consultant' | 'admin';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  refundId?: string;
  payoutStatus: ConsultantPayoutStatus;
  payoutPaidAt?: Date;
  payoutReference?: string;
  processedWebhookEventIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ConsultantBookingSchema = new Schema<IConsultantBooking>(
  {
    bookingCode: { type: String, required: true, unique: true, trim: true },
    consultantId: { type: Schema.Types.ObjectId, ref: 'ConsultantProfile', required: true },
    consultantUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, required: true, min: 30, max: 480 },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    workDetails: { type: String, required: true, trim: true, maxlength: 4000 },
    hourlyRate: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    commissionRate: { type: Number, required: true, min: 0, max: 1, default: 0.2 },
    commissionAmount: { type: Number, required: true, min: 0 },
    consultantAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'INR', uppercase: true },
    status: {
      type: String,
      required: true,
      enum: ['held', 'confirmed', 'completed', 'cancelled', 'refunded', 'expired'],
      default: 'held',
    },
    holdExpiresAt: { type: Date },
    meetingLink: { type: String, trim: true, maxlength: 500 },
    cancellationReason: { type: String, trim: true, maxlength: 500 },
    cancelledBy: { type: String, enum: ['customer', 'consultant', 'admin'] },
    razorpayOrderId: { type: String, trim: true },
    razorpayPaymentId: { type: String, trim: true },
    refundId: { type: String, trim: true },
    payoutStatus: { type: String, required: true, enum: ['pending', 'paid'], default: 'pending' },
    payoutPaidAt: { type: Date },
    payoutReference: { type: String, trim: true, maxlength: 120 },
    processedWebhookEventIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

ConsultantBookingSchema.index({ consultantId: 1, startAt: 1, endAt: 1, status: 1 });
ConsultantBookingSchema.index(
  { consultantId: 1, startAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['held', 'confirmed', 'completed'] } },
  }
);
ConsultantBookingSchema.index({ customerId: 1, createdAt: -1 });
ConsultantBookingSchema.index({ consultantUserId: 1, startAt: 1 });
ConsultantBookingSchema.index({ status: 1, holdExpiresAt: 1 });
ConsultantBookingSchema.index({ razorpayOrderId: 1 }, { sparse: true });

export const ConsultantBookingModel = mongoose.model<IConsultantBooking>(
  'ConsultantBooking',
  ConsultantBookingSchema
);
