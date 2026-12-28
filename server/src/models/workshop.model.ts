import mongoose, { Schema, Document } from 'mongoose';

export type WorkshopCategory =
  | 'STARTUP_LAW'
  | 'GST_TAXATION'
  | 'INTELLECTUAL_PROPERTY'
  | 'EMPLOYMENT_LABOUR'
  | 'CONTRACTS'
  | 'DATA_PROTECTION'
  | 'CORPORATE_COMPLIANCE'
  | 'OTHER';

export type WorkshopStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'CHANGES_REQUESTED'
  | 'PUBLISHED'
  | 'LIVE'
  | 'COMPLETED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'CANCELLED';

export interface IWorkshop extends Document {
  workshopCode: string;
  slug: string;
  organizerUserId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  organizerName: string;
  title: string;
  description: string;
  topic: string;
  category: WorkshopCategory;
  objectives?: string;
  intendedAudience?: string;
  scheduledAt: Date;
  durationMinutes: number;
  language: string;
  maxCapacity: number;
  registeredCount: number;
  waitlistCount: number;
  isPaid: boolean;
  feeAmount: number;
  currency: string;
  paidApprovalGranted: boolean;
  status: WorkshopStatus;
  adminReviewNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  qaOpen: boolean;
  recordingEnabled: boolean;
  resourceDocs: Array<{
    documentId: mongoose.Types.ObjectId;
    title: string;
    uploadedAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const WorkshopSchema = new Schema<IWorkshop>(
  {
    workshopCode: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    organizerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    organizerName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    topic: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      required: true,
      enum: [
        'STARTUP_LAW',
        'GST_TAXATION',
        'INTELLECTUAL_PROPERTY',
        'EMPLOYMENT_LABOUR',
        'CONTRACTS',
        'DATA_PROTECTION',
        'CORPORATE_COMPLIANCE',
        'OTHER',
      ],
    },
    objectives: { type: String, trim: true, maxlength: 2000 },
    intendedAudience: { type: String, trim: true, maxlength: 500 },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 15, max: 300, default: 60 },
    language: { type: String, default: 'English', trim: true },
    maxCapacity: { type: Number, required: true, min: 2, max: 500, default: 50 },
    registeredCount: { type: Number, default: 0, min: 0 },
    waitlistCount: { type: Number, default: 0, min: 0 },
    isPaid: { type: Boolean, default: false },
    feeAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    paidApprovalGranted: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        'DRAFT',
        'PENDING_APPROVAL',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'LIVE',
        'COMPLETED',
        'REJECTED',
        'SUSPENDED',
        'CANCELLED',
      ],
      default: 'PENDING_APPROVAL',
    },
    adminReviewNotes: { type: String, trim: true, maxlength: 1000 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    qaOpen: { type: Boolean, default: true },
    recordingEnabled: { type: Boolean, default: false },
    resourceDocs: [
      {
        documentId: { type: Schema.Types.ObjectId, ref: 'MarketplaceDocument', required: true },
        title: { type: String, required: true, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

WorkshopSchema.index({ status: 1, scheduledAt: 1 });
WorkshopSchema.index({ category: 1, status: 1 });
WorkshopSchema.index({ organizerUserId: 1, createdAt: -1 });

export const WorkshopModel = mongoose.model<IWorkshop>('Workshop', WorkshopSchema);

export interface IWorkshopRegistration extends Document {
  workshopId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  status: 'REGISTERED' | 'WAITLISTED' | 'CANCELLED' | 'ATTENDED';
  joinedAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WorkshopRegistrationSchema = new Schema<IWorkshopRegistration>(
  {
    workshopId: { type: Schema.Types.ObjectId, ref: 'Workshop', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['REGISTERED', 'WAITLISTED', 'CANCELLED', 'ATTENDED'],
      default: 'REGISTERED',
    },
    joinedAt: { type: Date },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

WorkshopRegistrationSchema.index({ workshopId: 1, userId: 1 }, { unique: true });
WorkshopRegistrationSchema.index({ userId: 1, status: 1 });

export const WorkshopRegistrationModel = mongoose.model<IWorkshopRegistration>(
  'WorkshopRegistration',
  WorkshopRegistrationSchema
);

export interface IWorkshopQuestion extends Document {
  workshopId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  authorName: string;
  question: string;
  status: 'OPEN' | 'ANSWERED' | 'HIDDEN';
  isPrioritized: boolean;
  answerText?: string;
  answeredAt?: Date;
  createdAt: Date;
}

const WorkshopQuestionSchema = new Schema<IWorkshopQuestion>(
  {
    workshopId: { type: Schema.Types.ObjectId, ref: 'Workshop', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true, trim: true },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['OPEN', 'ANSWERED', 'HIDDEN'], default: 'OPEN' },
    isPrioritized: { type: Boolean, default: false },
    answerText: { type: String, trim: true, maxlength: 2000 },
    answeredAt: { type: Date },
  },
  { timestamps: true }
);

WorkshopQuestionSchema.index({ workshopId: 1, isPrioritized: -1, createdAt: 1 });

export const WorkshopQuestionModel = mongoose.model<IWorkshopQuestion>(
  'WorkshopQuestion',
  WorkshopQuestionSchema
);
