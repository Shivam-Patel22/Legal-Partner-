import mongoose, { Schema, Document } from 'mongoose';

export type VerificationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED';

export interface ICompanyTeamMember {
  name: string;
  title: string;
  practiceArea?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface ICompanyVerificationDoc {
  title: string;
  documentId?: mongoose.Types.ObjectId;
  fileName?: string;
  uploadedAt: Date;
}

export interface ICompany extends Document {
  name: string;
  slug: string;
  legalEntityType: string;
  registrationNumber?: string;
  introduction?: string;
  description?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  headquarters: string;
  locations: string[];
  contactEmail: string;
  contactPhone?: string;
  website?: string;
  authorizedRepresentative: {
    name: string;
    title: string;
    email: string;
  };
  practiceAreas: string[];
  categoryIds: mongoose.Types.ObjectId[];
  teamMembers: ICompanyTeamMember[];
  operatingHours?: string;
  verificationStatus: VerificationStatus;
  verificationDocuments: ICompanyVerificationDoc[];
  verificationNotes?: string;
  verifiedBy?: mongoose.Types.ObjectId;
  verifiedAt?: Date;
  ownerId: mongoose.Types.ObjectId;
  isActive: boolean;
  ratingAverage: number;
  ratingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const CompanySchema = new Schema<ICompany>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    legalEntityType: { type: String, required: true, trim: true, default: 'Law Firm / LLP' },
    registrationNumber: { type: String, trim: true },
    introduction: { type: String, trim: true, maxlength: 320 },
    description: { type: String, trim: true },
    logoUrl: { type: String, trim: true },
    coverImageUrl: { type: String, trim: true },
    headquarters: { type: String, required: true, trim: true },
    locations: [{ type: String, trim: true }],
    contactEmail: { type: String, required: true, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    website: { type: String, trim: true },
    authorizedRepresentative: {
      name: { type: String, required: true, trim: true },
      title: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
    },
    practiceAreas: [{ type: String, trim: true }],
    categoryIds: [{ type: Schema.Types.ObjectId, ref: 'ServiceCategory' }],
    teamMembers: [
      {
        name: { type: String, required: true, trim: true },
        title: { type: String, required: true, trim: true },
        practiceArea: { type: String, trim: true },
        bio: { type: String, trim: true },
        avatarUrl: { type: String, trim: true },
      },
    ],
    operatingHours: { type: String, trim: true },
    verificationStatus: {
      type: String,
      required: true,
      enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED'],
      default: 'DRAFT',
    },
    verificationDocuments: [
      {
        title: { type: String, required: true, trim: true },
        documentId: { type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' },
        fileName: { type: String, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    verificationNotes: { type: String, trim: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

CompanySchema.index({ verificationStatus: 1, isActive: 1 });
CompanySchema.index({ practiceAreas: 1 });
CompanySchema.index({ locations: 1 });
CompanySchema.index({ name: 'text', introduction: 'text', description: 'text', practiceAreas: 'text' });

export const CompanyModel = mongoose.model<ICompany>('Company', CompanySchema);

export interface ICompanyMembership extends Document {
  companyId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  title?: string;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  invitedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CompanyMembershipSchema = new Schema<ICompanyMembership>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['OWNER', 'ADMIN', 'MEMBER'], default: 'MEMBER', required: true },
    title: { type: String, trim: true },
    status: { type: String, enum: ['ACTIVE', 'INVITED', 'SUSPENDED'], default: 'ACTIVE', required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CompanyMembershipSchema.index({ companyId: 1, userId: 1 }, { unique: true });
CompanyMembershipSchema.index({ userId: 1, status: 1 });

export const CompanyMembershipModel = mongoose.model<ICompanyMembership>(
  'CompanyMembership',
  CompanyMembershipSchema
);
