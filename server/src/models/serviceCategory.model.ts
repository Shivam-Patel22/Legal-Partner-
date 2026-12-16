import mongoose, { Schema, Document } from 'mongoose';

export type CategoryApprovalStatus = 'APPROVED' | 'PENDING' | 'REJECTED';

export interface IServiceCategory extends Document {
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  isActive: boolean;
  approvalStatus: CategoryApprovalStatus;
  submittedBy?: mongoose.Types.ObjectId;
  submittedCompanyId?: mongoose.Types.ObjectId;
  rejectionReason?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceCategorySchema = new Schema<IServiceCategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    icon: { type: String, default: 'Scale', trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    approvalStatus: {
      type: String,
      enum: ['APPROVED', 'PENDING', 'REJECTED'],
      default: 'APPROVED',
    },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    submittedCompanyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    rejectionReason: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

ServiceCategorySchema.index({ isActive: 1, approvalStatus: 1, order: 1 });

export const ServiceCategoryModel = mongoose.model<IServiceCategory>(
  'ServiceCategory',
  ServiceCategorySchema
);

export interface IServiceSubcategory extends Document {
  categoryId: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSubcategorySchema = new Schema<IServiceSubcategory>(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'ServiceCategory', required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ServiceSubcategorySchema.index({ categoryId: 1, isActive: 1, order: 1 });

export const ServiceSubcategoryModel = mongoose.model<IServiceSubcategory>(
  'ServiceSubcategory',
  ServiceSubcategorySchema
);
