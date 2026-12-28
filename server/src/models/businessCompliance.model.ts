import mongoose, { Schema, Document } from 'mongoose';

export type ComplianceEntityType =
  | 'PRIVATE_LIMITED'
  | 'LLP'
  | 'OPC'
  | 'PARTNERSHIP'
  | 'PROPRIETORSHIP';

export interface IBusinessComplianceProfile extends Document {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  entityType: ComplianceEntityType;
  industry: string;
  state: string;
  gstRegistered: boolean;
  employeeCountBand: '1-10' | '11-50' | '51-200' | '200+';
  incorporationDate?: Date;
  financialYearEnd: 'MARCH_31' | 'DECEMBER_31';
  emailRemindersEnabled: boolean;
  reminderDaysBefore: number[];
  createdAt: Date;
  updatedAt: Date;
}

const BusinessComplianceProfileSchema = new Schema<IBusinessComplianceProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyName: { type: String, required: true, trim: true, maxlength: 180 },
    entityType: {
      type: String,
      required: true,
      enum: ['PRIVATE_LIMITED', 'LLP', 'OPC', 'PARTNERSHIP', 'PROPRIETORSHIP'],
    },
    industry: { type: String, required: true, trim: true, maxlength: 120 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    gstRegistered: { type: Boolean, default: false },
    employeeCountBand: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '200+'],
      default: '1-10',
    },
    incorporationDate: { type: Date },
    financialYearEnd: {
      type: String,
      enum: ['MARCH_31', 'DECEMBER_31'],
      default: 'MARCH_31',
    },
    emailRemindersEnabled: { type: Boolean, default: true },
    reminderDaysBefore: { type: [Number], default: [30, 14, 7, 1] },
  },
  { timestamps: true }
);

export const BusinessComplianceProfileModel = mongoose.model<IBusinessComplianceProfile>(
  'BusinessComplianceProfile',
  BusinessComplianceProfileSchema
);

export type ComplianceCategory = 'TAX_GST' | 'ROC_MCA' | 'LABOUR' | 'STATUTORY' | 'OTHER';
export type ComplianceFrequency = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL' | 'ONE_TIME';

export interface IComplianceRule extends Document {
  ruleCode: string;
  title: string;
  description?: string;
  category: ComplianceCategory;
  applicableEntityTypes: ComplianceEntityType[];
  applicableStates: string[];
  requiresGst: boolean;
  frequency: ComplianceFrequency;
  dueDay: number;
  dueMonth?: number;
  sourceTitle: string;
  sourceUrl: string;
  lastVerifiedAt?: Date;
  verificationStatus: 'DRAFT' | 'APPROVED' | 'ARCHIVED';
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  penaltySummary?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ComplianceRuleSchema = new Schema<IComplianceRule>(
  {
    ruleCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1500 },
    category: {
      type: String,
      required: true,
      enum: ['TAX_GST', 'ROC_MCA', 'LABOUR', 'STATUTORY', 'OTHER'],
    },
    applicableEntityTypes: {
      type: [String],
      enum: ['PRIVATE_LIMITED', 'LLP', 'OPC', 'PARTNERSHIP', 'PROPRIETORSHIP'],
      default: ['PRIVATE_LIMITED', 'LLP'],
    },
    applicableStates: { type: [String], default: ['ALL'] },
    requiresGst: { type: Boolean, default: false },
    frequency: {
      type: String,
      required: true,
      enum: ['MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_TIME'],
    },
    dueDay: { type: Number, required: true, min: 1, max: 31 },
    dueMonth: { type: Number, min: 1, max: 12 },
    sourceTitle: { type: String, required: true, trim: true, maxlength: 200 },
    sourceUrl: { type: String, required: true, trim: true, maxlength: 500 },
    lastVerifiedAt: { type: Date },
    verificationStatus: {
      type: String,
      enum: ['DRAFT', 'APPROVED', 'ARCHIVED'],
      default: 'DRAFT',
    },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    penaltySummary: { type: String, trim: true, maxlength: 500 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ComplianceRuleSchema.index({ verificationStatus: 1, isActive: 1 });

export const ComplianceRuleModel = mongoose.model<IComplianceRule>(
  'ComplianceRule',
  ComplianceRuleSchema
);

export type ComplianceEventStatus = 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'COMPLETED' | 'DISMISSED';

export interface IComplianceEvent extends Document {
  profileId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  ruleId: mongoose.Types.ObjectId;
  title: string;
  category: ComplianceCategory;
  sourceTitle: string;
  sourceUrl: string;
  dueDate: Date;
  status: ComplianceEventStatus;
  completedAt?: Date;
  notes?: string;
  remindersSent: number[];
  createdAt: Date;
  updatedAt: Date;
}

const ComplianceEventSchema = new Schema<IComplianceEvent>(
  {
    profileId: { type: Schema.Types.ObjectId, ref: 'BusinessComplianceProfile', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    ruleId: { type: Schema.Types.ObjectId, ref: 'ComplianceRule', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      required: true,
      enum: ['TAX_GST', 'ROC_MCA', 'LABOUR', 'STATUTORY', 'OTHER'],
    },
    sourceTitle: { type: String, required: true, trim: true, maxlength: 200 },
    sourceUrl: { type: String, required: true, trim: true, maxlength: 500 },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['UPCOMING', 'DUE_SOON', 'OVERDUE', 'COMPLETED', 'DISMISSED'],
      default: 'UPCOMING',
    },
    completedAt: { type: Date },
    notes: { type: String, trim: true, maxlength: 1000 },
    remindersSent: { type: [Number], default: [] },
  },
  { timestamps: true }
);

ComplianceEventSchema.index({ profileId: 1, ruleId: 1, dueDate: 1 }, { unique: true });
ComplianceEventSchema.index({ userId: 1, dueDate: 1, status: 1 });

export const ComplianceEventModel = mongoose.model<IComplianceEvent>(
  'ComplianceEvent',
  ComplianceEventSchema
);
