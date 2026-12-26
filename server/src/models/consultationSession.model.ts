import mongoose, { Schema, Document } from 'mongoose';

export type ConsultationSessionStatus =
  | 'SCHEDULED'
  | 'WAITING'
  | 'LIVE'
  | 'COMPLETED'
  | 'CANCELLED';

export interface IConsultationSession extends Document {
  sessionCode: string;
  roomToken: string;
  sourceType: 'COMPANY_PROVIDER' | 'LEGAL_CONSULTANT';
  companyId?: mongoose.Types.ObjectId;
  consultantBookingId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  providerUserId: mongoose.Types.ObjectId;
  scheduledAt: Date;
  durationMinutes: number;
  timezone: string;
  topic: string;
  status: ConsultationSessionStatus;
  waitingRoomEnabled: boolean;
  recordingEnabled: boolean;
  participantsJoined: Array<{
    userId: mongoose.Types.ObjectId;
    role: string;
    joinedAt: Date;
    leftAt?: Date;
  }>;
  documentIds: mongoose.Types.ObjectId[];
  summary?: {
    mainDiscussionPoints: string;
    customerRequirement: string;
    documentsRequested: string[];
    recommendedNextSteps: string;
    followUpRecommendations?: string;
    submittedBy: mongoose.Types.ObjectId;
    submittedAt: Date;
    isPublishedToCustomer: boolean;
  };
  cancellationReason?: string;
  rescheduleReason?: string;
  reportedBy?: mongoose.Types.ObjectId;
  reportReason?: string;
  startedAt?: Date;
  endedAt?: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConsultationSessionSchema = new Schema<IConsultationSession>(
  {
    sessionCode: { type: String, required: true, unique: true, trim: true },
    roomToken: { type: String, required: true, trim: true },
    sourceType: {
      type: String,
      enum: ['COMPANY_PROVIDER', 'LEGAL_CONSULTANT'],
      default: 'COMPANY_PROVIDER',
    },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    consultantBookingId: { type: Schema.Types.ObjectId, ref: 'ConsultantBooking' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    providerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 15, max: 180, default: 30 },
    timezone: { type: String, default: 'Asia/Kolkata', trim: true },
    topic: { type: String, required: true, trim: true, maxlength: 300 },
    status: {
      type: String,
      enum: ['SCHEDULED', 'WAITING', 'LIVE', 'COMPLETED', 'CANCELLED'],
      default: 'SCHEDULED',
    },
    waitingRoomEnabled: { type: Boolean, default: true },
    recordingEnabled: { type: Boolean, default: false },
    participantsJoined: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, required: true },
        joinedAt: { type: Date, default: Date.now },
        leftAt: { type: Date },
      },
    ],
    documentIds: [{ type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' }],
    summary: {
      mainDiscussionPoints: { type: String, trim: true, maxlength: 4000 },
      customerRequirement: { type: String, trim: true, maxlength: 2000 },
      documentsRequested: [{ type: String, trim: true, maxlength: 300 }],
      recommendedNextSteps: { type: String, trim: true, maxlength: 3000 },
      followUpRecommendations: { type: String, trim: true, maxlength: 2000 },
      submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      submittedAt: { type: Date },
      isPublishedToCustomer: { type: Boolean, default: false },
    },
    cancellationReason: { type: String, trim: true, maxlength: 1000 },
    rescheduleReason: { type: String, trim: true, maxlength: 1000 },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reportReason: { type: String, trim: true, maxlength: 1000 },
    startedAt: { type: Date },
    endedAt: { type: Date },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

ConsultationSessionSchema.index({ customerId: 1, scheduledAt: -1 });
ConsultationSessionSchema.index({ providerUserId: 1, scheduledAt: -1 });
ConsultationSessionSchema.index({ companyId: 1, scheduledAt: -1 });
ConsultationSessionSchema.index(
  { providerUserId: 1, scheduledAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['SCHEDULED', 'WAITING', 'LIVE'] } },
  }
);

export const ConsultationSessionModel = mongoose.model<IConsultationSession>(
  'ConsultationSession',
  ConsultationSessionSchema
);

export interface IProviderConsultationSchedule extends Document {
  userId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  meetingDurationMinutes: number;
  breakMinutes: number;
  timezone: string;
  weeklySlots: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    enabled: boolean;
  }>;
  blockedDates: string[];
  updatedAt: Date;
}

const ProviderConsultationScheduleSchema = new Schema<IProviderConsultationSchedule>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    meetingDurationMinutes: { type: Number, default: 30, min: 15, max: 120 },
    breakMinutes: { type: Number, default: 10, min: 0, max: 60 },
    timezone: { type: String, default: 'Asia/Kolkata', trim: true },
    weeklySlots: [
      {
        dayOfWeek: { type: Number, min: 0, max: 6, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        enabled: { type: Boolean, default: true },
      },
    ],
    blockedDates: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

export const ProviderConsultationScheduleModel = mongoose.model<IProviderConsultationSchedule>(
  'ProviderConsultationSchedule',
  ProviderConsultationScheduleSchema
);
