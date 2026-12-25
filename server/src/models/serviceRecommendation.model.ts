import mongoose, { Schema, Document } from 'mongoose';

export interface IServiceRecommendationItem {
  kind: 'SERVICE' | 'CONSULTANT' | 'ACTION';
  serviceId?: mongoose.Types.ObjectId;
  consultantId?: mongoose.Types.ObjectId;
  title: string;
  subtitle?: string;
  categorySlug?: string;
  suggestedAction: 'BOOK_SERVICE' | 'POST_REQUIREMENT' | 'BOOK_CONSULTATION' | 'OPEN_COMPLIANCE_CALENDAR';
  explanation: string;
  estimatedPrice?: number;
  currency?: string;
}

export interface IServiceRecommendationRun extends Document {
  userId?: mongoose.Types.ObjectId;
  sessionKey?: string;
  answers: {
    userType: string;
    needArea: string;
    urgency: string;
    budgetBand: string;
    city?: string;
    notes?: string;
  };
  recommendations: IServiceRecommendationItem[];
  savedByUser: boolean;
  convertedAction: 'NONE' | 'BOOKED' | 'REQUIREMENT_POSTED' | 'CONSULTATION_BOOKED';
  createdAt: Date;
  updatedAt: Date;
}

const ServiceRecommendationRunSchema = new Schema<IServiceRecommendationRun>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    sessionKey: { type: String, trim: true, maxlength: 128 },
    answers: {
      userType: { type: String, required: true, trim: true },
      needArea: { type: String, required: true, trim: true },
      urgency: { type: String, required: true, trim: true },
      budgetBand: { type: String, required: true, trim: true },
      city: { type: String, trim: true },
      notes: { type: String, trim: true, maxlength: 1000 },
    },
    recommendations: [
      {
        kind: { type: String, enum: ['SERVICE', 'CONSULTANT', 'ACTION'], required: true },
        serviceId: { type: Schema.Types.ObjectId, ref: 'ServiceListing' },
        consultantId: { type: Schema.Types.ObjectId, ref: 'ConsultantProfile' },
        title: { type: String, required: true, trim: true },
        subtitle: { type: String, trim: true },
        categorySlug: { type: String, trim: true },
        suggestedAction: {
          type: String,
          enum: ['BOOK_SERVICE', 'POST_REQUIREMENT', 'BOOK_CONSULTATION', 'OPEN_COMPLIANCE_CALENDAR'],
          required: true,
        },
        explanation: { type: String, required: true, trim: true },
        estimatedPrice: { type: Number },
        currency: { type: String, default: 'INR' },
      },
    ],
    savedByUser: { type: Boolean, default: false },
    convertedAction: {
      type: String,
      enum: ['NONE', 'BOOKED', 'REQUIREMENT_POSTED', 'CONSULTATION_BOOKED'],
      default: 'NONE',
    },
  },
  { timestamps: true }
);

ServiceRecommendationRunSchema.index({ userId: 1, createdAt: -1 });
ServiceRecommendationRunSchema.index({ sessionKey: 1, createdAt: -1 });

export const ServiceRecommendationRunModel = mongoose.model<IServiceRecommendationRun>(
  'ServiceRecommendationRun',
  ServiceRecommendationRunSchema
);
