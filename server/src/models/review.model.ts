import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  bookingId: mongoose.Types.ObjectId;
  serviceId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  overallRating: number;
  serviceRating: number;
  comment: string;
  providerResponse?: {
    text: string;
    respondedBy: mongoose.Types.ObjectId;
    respondedAt: Date;
  };
  status: 'PUBLISHED' | 'FLAGGED' | 'HIDDEN';
  reportedReason?: string;
  moderatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'ServiceListing', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    serviceRating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    providerResponse: {
      text: { type: String, trim: true, maxlength: 1500 },
      respondedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      respondedAt: { type: Date },
    },
    status: {
      type: String,
      required: true,
      enum: ['PUBLISHED', 'FLAGGED', 'HIDDEN'],
      default: 'PUBLISHED',
    },
    reportedReason: { type: String, trim: true },
    moderatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

ReviewSchema.index({ serviceId: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ companyId: 1, status: 1, createdAt: -1 });

export const ReviewModel = mongoose.model<IReview>('Review', ReviewSchema);

export interface IListingReport extends Document {
  targetType: 'SERVICE' | 'COMPANY' | 'REVIEW';
  targetId: mongoose.Types.ObjectId;
  reportedBy: mongoose.Types.ObjectId;
  reason: string;
  details?: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolvedBy?: mongoose.Types.ObjectId;
  resolutionNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ListingReportSchema = new Schema<IListingReport>(
  {
    targetType: { type: String, required: true, enum: ['SERVICE', 'COMPANY', 'REVIEW'] },
    targetId: { type: Schema.Types.ObjectId, required: true },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true },
    details: { type: String, trim: true, maxlength: 1500 },
    status: {
      type: String,
      required: true,
      enum: ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'],
      default: 'OPEN',
    },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolutionNotes: { type: String, trim: true },
  },
  { timestamps: true }
);

ListingReportSchema.index({ status: 1, createdAt: -1 });

export const ListingReportModel = mongoose.model<IListingReport>(
  'ListingReport',
  ListingReportSchema
);
