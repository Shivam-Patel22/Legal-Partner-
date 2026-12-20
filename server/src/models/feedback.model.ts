import mongoose, { Schema, Document } from 'mongoose';

export type FeedbackCategory =
  | 'PLATFORM'
  | 'SERVICE_DISCOVERY'
  | 'PROVIDER_EXPERIENCE'
  | 'BOOKING_BILLING'
  | 'SUPPORT'
  | 'OTHER';

export type FeedbackStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED';

export interface ICustomerFeedback extends Document {
  rating: number;
  category: FeedbackCategory;
  comments: string;
  isAnonymous: boolean;
  userId?: mongoose.Types.ObjectId;
  status: FeedbackStatus;
  adminNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerFeedbackSchema = new Schema<ICustomerFeedback>(
  {
    rating: { type: Number, required: true, min: 1, max: 5 },
    category: {
      type: String,
      required: true,
      enum: [
        'PLATFORM',
        'SERVICE_DISCOVERY',
        'PROVIDER_EXPERIENCE',
        'BOOKING_BILLING',
        'SUPPORT',
        'OTHER',
      ],
      default: 'PLATFORM',
    },
    comments: { type: String, required: true, trim: true, maxlength: 2000 },
    isAnonymous: { type: Boolean, default: false },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['PENDING', 'REVIEWED', 'RESOLVED'],
      default: 'PENDING',
    },
    adminNotes: { type: String, trim: true, maxlength: 1000 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

CustomerFeedbackSchema.index({ status: 1, createdAt: -1 });
CustomerFeedbackSchema.index({ category: 1, createdAt: -1 });
CustomerFeedbackSchema.index({ createdAt: -1 });

export const CustomerFeedbackModel = mongoose.model<ICustomerFeedback>(
  'CustomerFeedback',
  CustomerFeedbackSchema
);
