import mongoose, { Schema, Document } from 'mongoose';

export type PricingModel = 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
export type ServiceStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'PAUSED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface IServiceFaq {
  question: string;
  answer: string;
}

export interface IServiceListing extends Document {
  companyId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  catalogueServiceId?: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  categoryId?: mongoose.Types.ObjectId;
  subcategoryId?: mongoose.Types.ObjectId;
  isCustom?: boolean;
  suggestedCategoryName?: string;
  suggestedCategoryStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  shortDescription: string;
  detailedDescription: string;
  scopeOfWork: string[];
  deliverables: string[];
  customerRequirements: string[];
  requiredDocuments: string[];
  pricingModel: PricingModel;
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  faqs: IServiceFaq[];
  listingImageUrl?: string;
  locations: string[];
  status: ServiceStatus;
  isFeatured: boolean;
  rejectionReason?: string;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  viewCount: number;
  bookingCount: number;
  ratingAverage: number;
  ratingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceListingSchema = new Schema<IServiceListing>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    catalogueServiceId: { type: Schema.Types.ObjectId, ref: 'ServiceCatalogue' },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ServiceCategory' },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'ServiceSubcategory' },
    isCustom: { type: Boolean, default: false },
    suggestedCategoryName: { type: String, trim: true },
    suggestedCategoryStatus: {
      type: String,
      enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NONE',
    },
    shortDescription: { type: String, required: true, trim: true, maxlength: 320 },
    detailedDescription: { type: String, required: true, trim: true },
    scopeOfWork: [{ type: String, trim: true }],
    deliverables: [{ type: String, trim: true }],
    customerRequirements: [{ type: String, trim: true }],
    requiredDocuments: [{ type: String, trim: true }],
    pricingModel: {
      type: String,
      required: true,
      enum: ['FIXED', 'STARTING_FROM', 'QUOTATION'],
      default: 'FIXED',
    },
    price: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    estimatedDeliveryDays: { type: Number, min: 1 },
    estimatedDeliveryText: { type: String, trim: true },
    faqs: [
      {
        question: { type: String, required: true, trim: true },
        answer: { type: String, required: true, trim: true },
      },
    ],
    listingImageUrl: { type: String, trim: true },
    locations: [{ type: String, trim: true }],
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'PAUSED', 'REJECTED', 'ARCHIVED'],
      default: 'DRAFT',
    },
    isFeatured: { type: Boolean, default: false },
    rejectionReason: { type: String, trim: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    viewCount: { type: Number, default: 0, min: 0 },
    bookingCount: { type: Number, default: 0, min: 0 },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

ServiceListingSchema.index({ status: 1, categoryId: 1, subcategoryId: 1 });
ServiceListingSchema.index({ catalogueServiceId: 1, status: 1 });
ServiceListingSchema.index({ companyId: 1, status: 1 });
ServiceListingSchema.index({ pricingModel: 1, price: 1 });
ServiceListingSchema.index({ isFeatured: 1, status: 1, createdAt: -1 });
ServiceListingSchema.index({ title: 'text', shortDescription: 'text', detailedDescription: 'text' });

export const ServiceListingModel = mongoose.model<IServiceListing>(
  'ServiceListing',
  ServiceListingSchema
);
