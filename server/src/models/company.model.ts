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
  experienceYears?: number;
  bio?: string;
  avatarUrl?: string;
  credentials?: string;
}

export interface ICompanyVerificationDoc {
  title: string;
  documentId?: mongoose.Types.ObjectId;
  fileName?: string;
  uploadedAt: Date;
}

export type ProfessionalClassification =
  | 'LAWYER_OR_LAW_FIRM'
  | 'CS_OR_CA_FIRM'
  | 'LEGAL_CONSULTANT'
  | 'OTHER_NON_ADVOCATE';

export interface ICompany extends Document {
  name: string;
  slug: string;
  legalEntityType: string;
  professionalClassification?: ProfessionalClassification;
  barCouncilRegistration?: string;
  registrationNumber?: string;
  yearEstablished?: number;
  registrationCountry?: string;
  registeredAddress?: string;
  introduction?: string;
  description?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  headquarters: string;
  primaryOfficeAddress?: string;
  city?: string;
  stateProvince?: string;
  country?: string;
  postalCode?: string;
  locations: string[];
  contactEmail: string;
  contactPhone?: string;
  preferredContactMethod?: string;
  website?: string;
  authorizedRepresentative: {
    name: string;
    title: string;
    email: string;
  };
  practiceAreas: string[];
  industriesServed?: string[];
  yearsExperience?: number;
  specializations?: string[];
  languagesSupported?: string[];
  teamSize?: string;
  categoryIds: mongoose.Types.ObjectId[];
  teamMembers: ICompanyTeamMember[];
  operatingHours?: string;
  onboardingStep?: number;
  profileCompletion?: number;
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
    professionalClassification: {
      type: String,
      enum: ['LAWYER_OR_LAW_FIRM', 'CS_OR_CA_FIRM', 'LEGAL_CONSULTANT', 'OTHER_NON_ADVOCATE'],
      default: 'OTHER_NON_ADVOCATE',
    },
    barCouncilRegistration: { type: String, trim: true },
    registrationNumber: { type: String, trim: true },
    yearEstablished: { type: Number, min: 1800, max: 2100 },
    registrationCountry: { type: String, trim: true },
    registeredAddress: { type: String, trim: true },
    introduction: { type: String, trim: true, maxlength: 320 },
    description: { type: String, trim: true },
    logoUrl: { type: String, trim: true },
    coverImageUrl: { type: String, trim: true },
    headquarters: { type: String, required: true, trim: true, default: 'Pending' },
    primaryOfficeAddress: { type: String, trim: true },
    city: { type: String, trim: true },
    stateProvince: { type: String, trim: true },
    country: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    locations: [{ type: String, trim: true }],
    contactEmail: { type: String, required: true, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    preferredContactMethod: { type: String, trim: true },
    website: { type: String, trim: true },
    authorizedRepresentative: {
      name: { type: String, required: true, trim: true },
      title: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
    },
    practiceAreas: [{ type: String, trim: true }],
    industriesServed: [{ type: String, trim: true }],
    yearsExperience: { type: Number, min: 0 },
    specializations: [{ type: String, trim: true }],
    languagesSupported: [{ type: String, trim: true }],
    teamSize: { type: String, trim: true },
    categoryIds: [{ type: Schema.Types.ObjectId, ref: 'ServiceCategory' }],
    teamMembers: [
      {
        name: { type: String, required: true, trim: true },
        title: { type: String, required: true, trim: true },
        practiceArea: { type: String, trim: true },
        experienceYears: { type: Number, min: 0 },
        bio: { type: String, trim: true },
        avatarUrl: { type: String, trim: true },
        credentials: { type: String, trim: true },
      },
    ],
    operatingHours: { type: String, trim: true },
    onboardingStep: { type: Number, default: 0, min: 0, max: 4 },
    profileCompletion: { type: Number, default: 0, min: 0, max: 100 },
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

CompanySchema.index({ ownerId: 1 });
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
