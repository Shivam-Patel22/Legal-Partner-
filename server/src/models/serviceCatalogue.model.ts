import mongoose, { Schema, Document } from 'mongoose';

export type CatalogueStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING_SUGGESTION' | 'REJECTED';

export interface IServiceCatalogue extends Document {
  title: string;
  slug: string;
  categoryId?: mongoose.Types.ObjectId;
  categoryName: string;
  shortDescription: string;
  detailedDescription: string;
  subServices: string[];
  icon: string;
  defaultImageUrl?: string;
  typicalRequirements: string[];
  scopeOfWork: string[];
  deliverables: string[];
  features?: string[];
  solutions?: string[];
  pricingModel?: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency?: string;
  isCompanyOwned?: boolean;
  faqs: Array<{ question: string; answer: string }>;
  status: CatalogueStatus;
  order: number;
  seoTitle?: string;
  seoDescription?: string;
  suggestedByCompanyId?: mongoose.Types.ObjectId;
  suggestedByUserId?: mongoose.Types.ObjectId;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceCatalogueSchema = new Schema<IServiceCatalogue>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ServiceCategory' },
    categoryName: { type: String, required: true, trim: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 320 },
    detailedDescription: { type: String, required: true, trim: true },
    subServices: [{ type: String, trim: true }],
    icon: { type: String, default: 'Scale', trim: true },
    defaultImageUrl: { type: String, trim: true },
    typicalRequirements: [{ type: String, trim: true }],
    scopeOfWork: [{ type: String, trim: true }],
    deliverables: [{ type: String, trim: true }],
    features: [{ type: String, trim: true }],
    solutions: [{ type: String, trim: true }],
    pricingModel: { type: String, enum: ['FIXED', 'STARTING_FROM', 'QUOTATION'] },
    price: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    isCompanyOwned: { type: Boolean, default: true },
    faqs: [
      {
        question: { type: String, required: true, trim: true },
        answer: { type: String, required: true, trim: true },
      },
    ],
    status: {
      type: String,
      required: true,
      enum: ['ACTIVE', 'INACTIVE', 'PENDING_SUGGESTION', 'REJECTED'],
      default: 'ACTIVE',
    },
    order: { type: Number, default: 0 },
    seoTitle: { type: String, trim: true },
    seoDescription: { type: String, trim: true },
    suggestedByCompanyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    suggestedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

ServiceCatalogueSchema.index({ status: 1, order: 1 });

export const ServiceCatalogueModel = mongoose.model<IServiceCatalogue>(
  'ServiceCatalogue',
  ServiceCatalogueSchema
);

export interface IServiceEnquiry extends Document {
  catalogueServiceId: mongoose.Types.ObjectId;
  catalogueSlug: string;
  customerId?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  requirements: string;
  status: 'NEW' | 'REVIEWED' | 'CLOSED';
  createdAt: Date;
  updatedAt: Date;
}

const ServiceEnquirySchema = new Schema<IServiceEnquiry>(
  {
    catalogueServiceId: { type: Schema.Types.ObjectId, ref: 'ServiceCatalogue', required: true },
    catalogueSlug: { type: String, required: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    requirements: { type: String, required: true, trim: true, maxlength: 3000 },
    status: { type: String, enum: ['NEW', 'REVIEWED', 'CLOSED'], default: 'NEW' },
  },
  { timestamps: true }
);

ServiceEnquirySchema.index({ catalogueServiceId: 1, createdAt: -1 });

export const ServiceEnquiryModel = mongoose.model<IServiceEnquiry>(
  'ServiceEnquiry',
  ServiceEnquirySchema
);
