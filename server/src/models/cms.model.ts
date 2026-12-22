import mongoose, { Schema, Document } from 'mongoose';

export type CmsPublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/* -------------------------------------------------------------------------- */
/* 1. WEBSITE PAGE CONFIGS (HOME, ABOUT, CONTACT)                             */
/* -------------------------------------------------------------------------- */

export interface ICmsPageConfig extends Document {
  pageKey: 'home' | 'about' | 'contact' | 'footer' | 'settings';
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt?: Date;
  updatedBy?: mongoose.Types.ObjectId;
  // Home fields
  heroEyebrow?: string;
  heroHeading?: string;
  heroDescription?: string;
  companyIntro?: string;
  vision?: string;
  bannerImageUrl?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  serviceHighlights?: Array<{ title: string; description: string; order: number; visible: boolean }>;
  usps?: Array<{ title: string; description: string; order: number; visible: boolean }>;
  howItWorks?: Array<{ stepNumber: string; title: string; description: string; order: number; visible: boolean }>;
  whyLegalPartner?: Array<{ title: string; description: string; order: number; visible: boolean }>;
  // About fields
  eyebrow?: string;
  title?: string;
  intro?: string;
  history?: string;
  journey?: string;
  mission?: string;
  coreValues?: Array<{ title: string; description: string; order: number; visible: boolean }>;
  teamMembers?: Array<{
    name: string;
    designation: string;
    bio?: string;
    photoUrl?: string;
    order: number;
    visible: boolean;
  }>;
  achievements?: Array<{ title: string; description: string; year?: string; order: number; visible: boolean }>;
  milestones?: Array<{ year: string; title: string; description: string; order: number; visible: boolean }>;
  // Contact fields
  contactEmail?: string;
  contactPhone?: string;
  businessAddress?: string;
  businessHours?: string;
  supportInfo?: string;
  socialLinks?: Array<{ label: string; url: string }>;
  // Footer & Website Settings fields
  siteTitle?: string;
  siteDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
  logoUrl?: string;
  footerDescription?: string;
  footerCopyright?: string;
  footerTagline?: string;
  featureFlags?: {
    showTestimonials?: boolean;
    showBlog?: boolean;
    showCareers?: boolean;
    showPricing?: boolean;
    showAnnouncements?: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const CmsPageConfigSchema = new Schema<ICmsPageConfig>(
  {
    pageKey: {
      type: String,
      required: true,
      unique: true,
      enum: ['home', 'about', 'contact', 'footer', 'settings'],
    },
    status: { type: String, required: true, enum: ['DRAFT', 'PUBLISHED'], default: 'DRAFT' },
    publishedAt: { type: Date },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    heroEyebrow: { type: String, trim: true },
    heroHeading: { type: String, trim: true },
    heroDescription: { type: String, trim: true },
    companyIntro: { type: String, trim: true },
    vision: { type: String, trim: true },
    bannerImageUrl: { type: String, trim: true },
    primaryCtaLabel: { type: String, trim: true },
    primaryCtaHref: { type: String, trim: true },
    secondaryCtaLabel: { type: String, trim: true },
    secondaryCtaHref: { type: String, trim: true },
    serviceHighlights: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    usps: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    howItWorks: [
      {
        stepNumber: { type: String, trim: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    whyLegalPartner: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    eyebrow: { type: String, trim: true },
    title: { type: String, trim: true },
    intro: { type: String, trim: true },
    history: { type: String, trim: true },
    journey: { type: String, trim: true },
    mission: { type: String, trim: true },
    coreValues: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    teamMembers: [
      {
        name: { type: String, required: true, trim: true },
        designation: { type: String, required: true, trim: true },
        bio: { type: String, trim: true },
        photoUrl: { type: String, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    achievements: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        year: { type: String, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    milestones: [
      {
        year: { type: String, required: true, trim: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        visible: { type: Boolean, default: true },
      },
    ],
    contactEmail: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    businessAddress: { type: String, trim: true },
    businessHours: { type: String, trim: true },
    supportInfo: { type: String, trim: true },
    socialLinks: [
      {
        label: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
      },
    ],
    siteTitle: { type: String, trim: true },
    siteDescription: { type: String, trim: true },
    seoTitle: { type: String, trim: true },
    seoDescription: { type: String, trim: true },
    logoUrl: { type: String, trim: true },
    footerDescription: { type: String, trim: true },
    footerCopyright: { type: String, trim: true },
    footerTagline: { type: String, trim: true },
    featureFlags: {
      showTestimonials: { type: Boolean, default: true },
      showBlog: { type: Boolean, default: true },
      showCareers: { type: Boolean, default: true },
      showPricing: { type: Boolean, default: true },
      showAnnouncements: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const CmsPageConfigModel = mongoose.model<ICmsPageConfig>('CmsPageConfig', CmsPageConfigSchema);

/* -------------------------------------------------------------------------- */
/* 2. ADMIN MEDIA LIBRARY                                                     */
/* -------------------------------------------------------------------------- */

export interface ICmsMedia extends Document {
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'IMAGE' | 'VIDEO_REF';
  category: 'BANNER' | 'TEAM' | 'PARTNER' | 'BLOG' | 'TESTIMONIAL' | 'GENERAL';
  altText?: string;
  caption?: string;
  contentBase64?: string;
  externalUrl?: string;
  isArchived: boolean;
  uploadedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsMediaSchema = new Schema<ICmsMedia>(
  {
    title: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    kind: { type: String, required: true, enum: ['IMAGE', 'VIDEO_REF'], default: 'IMAGE' },
    category: {
      type: String,
      required: true,
      enum: ['BANNER', 'TEAM', 'PARTNER', 'BLOG', 'TESTIMONIAL', 'GENERAL'],
      default: 'GENERAL',
    },
    altText: { type: String, trim: true },
    caption: { type: String, trim: true },
    contentBase64: { type: String, select: false },
    externalUrl: { type: String, trim: true },
    isArchived: { type: Boolean, default: false },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsMediaSchema.index({ isArchived: 1, category: 1, createdAt: -1 });

export const CmsMediaModel = mongoose.model<ICmsMedia>('CmsMedia', CmsMediaSchema);

/* -------------------------------------------------------------------------- */
/* 3. BLOG / INSIGHTS & ANNOUNCEMENTS                                         */
/* -------------------------------------------------------------------------- */

export interface ICmsBlogPost extends Document {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  type: 'ARTICLE' | 'INSIGHT' | 'NEWS' | 'ANNOUNCEMENT';
  category: string;
  tags: string[];
  featuredImageUrl?: string;
  authorName: string;
  authorTitle?: string;
  status: CmsPublishStatus;
  publishedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsBlogPostSchema = new Schema<ICmsBlogPost>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, required: true, trim: true, maxlength: 500 },
    content: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['ARTICLE', 'INSIGHT', 'NEWS', 'ANNOUNCEMENT'],
      default: 'ARTICLE',
    },
    category: { type: String, required: true, trim: true, default: 'Legal Insights' },
    tags: [{ type: String, trim: true }],
    featuredImageUrl: { type: String, trim: true },
    authorName: { type: String, required: true, trim: true },
    authorTitle: { type: String, trim: true },
    status: { type: String, required: true, enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'], default: 'DRAFT' },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsBlogPostSchema.index({ status: 1, publishedAt: -1 });
CmsBlogPostSchema.index({ type: 1, category: 1 });

export const CmsBlogPostModel = mongoose.model<ICmsBlogPost>('CmsBlogPost', CmsBlogPostSchema);

/* -------------------------------------------------------------------------- */
/* 4. CAREERS & JOB APPLICATIONS                                              */
/* -------------------------------------------------------------------------- */

export interface ICmsJobOpening extends Document {
  title: string;
  slug: string;
  department: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT';
  location: string;
  description: string;
  responsibilities: string[];
  eligibility: string[];
  skills: string[];
  experienceRequired: string;
  deadline?: Date;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
  publishedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsJobOpeningSchema = new Schema<ICmsJobOpening>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, required: true, trim: true },
    employmentType: {
      type: String,
      required: true,
      enum: ['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT'],
      default: 'FULL_TIME',
    },
    location: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    responsibilities: [{ type: String, trim: true }],
    eligibility: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    experienceRequired: { type: String, required: true, trim: true },
    deadline: { type: Date },
    status: { type: String, required: true, enum: ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'], default: 'DRAFT' },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsJobOpeningSchema.index({ status: 1, employmentType: 1, createdAt: -1 });

export const CmsJobOpeningModel = mongoose.model<ICmsJobOpening>('CmsJobOpening', CmsJobOpeningSchema);

export interface ICmsJobApplication extends Document {
  openingId: mongoose.Types.ObjectId;
  openingTitle: string;
  applicantName: string;
  email: string;
  phone: string;
  qualifications: string;
  experience: string;
  coverLetter?: string;
  resumeFileName: string;
  resumeMimeType: string;
  resumeSizeBytes: number;
  resumeContentBase64: string;
  privacyAccepted: boolean;
  status: 'NEW' | 'SHORTLISTED' | 'INTERVIEW' | 'REJECTED' | 'ARCHIVED';
  internalNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CmsJobApplicationSchema = new Schema<ICmsJobApplication>(
  {
    openingId: { type: Schema.Types.ObjectId, ref: 'CmsJobOpening', required: true },
    openingTitle: { type: String, required: true, trim: true },
    applicantName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    qualifications: { type: String, required: true, trim: true },
    experience: { type: String, required: true, trim: true },
    coverLetter: { type: String, trim: true },
    resumeFileName: { type: String, required: true, trim: true },
    resumeMimeType: { type: String, required: true, trim: true },
    resumeSizeBytes: { type: Number, required: true, min: 1 },
    resumeContentBase64: { type: String, required: true, select: false },
    privacyAccepted: { type: Boolean, required: true },
    status: {
      type: String,
      required: true,
      enum: ['NEW', 'SHORTLISTED', 'INTERVIEW', 'REJECTED', 'ARCHIVED'],
      default: 'NEW',
    },
    internalNotes: { type: String, trim: true },
  },
  { timestamps: true }
);

CmsJobApplicationSchema.index({ openingId: 1, email: 1 });
CmsJobApplicationSchema.index({ status: 1, createdAt: -1 });

export const CmsJobApplicationModel = mongoose.model<ICmsJobApplication>(
  'CmsJobApplication',
  CmsJobApplicationSchema
);

/* -------------------------------------------------------------------------- */
/* 5. CLIENTS & PARTNERS                                                      */
/* -------------------------------------------------------------------------- */

export interface ICmsPartner extends Document {
  name: string;
  type: 'CLIENT' | 'PARTNER' | 'ALLIANCE' | 'COLLABORATION';
  description: string;
  logoUrl?: string;
  websiteUrl?: string;
  category?: string;
  order: number;
  status: CmsPublishStatus;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsPartnerSchema = new Schema<ICmsPartner>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['CLIENT', 'PARTNER', 'ALLIANCE', 'COLLABORATION'],
      default: 'PARTNER',
    },
    description: { type: String, required: true, trim: true },
    logoUrl: { type: String, trim: true },
    websiteUrl: { type: String, trim: true },
    category: { type: String, trim: true },
    order: { type: Number, default: 0 },
    status: { type: String, required: true, enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'], default: 'DRAFT' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsPartnerSchema.index({ status: 1, order: 1 });

export const CmsPartnerModel = mongoose.model<ICmsPartner>('CmsPartner', CmsPartnerSchema);

/* -------------------------------------------------------------------------- */
/* 6. COMPANY TESTIMONIALS & SUCCESS STORIES                                  */
/* -------------------------------------------------------------------------- */

export interface ICmsTestimonial extends Document {
  authorName: string;
  authorRole?: string;
  companyName?: string;
  storyTitle?: string;
  quote: string;
  rating?: number;
  imageUrl?: string;
  featured: boolean;
  order: number;
  status: CmsPublishStatus;
  publishedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsTestimonialSchema = new Schema<ICmsTestimonial>(
  {
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, trim: true },
    companyName: { type: String, trim: true },
    storyTitle: { type: String, trim: true },
    quote: { type: String, required: true, trim: true },
    rating: { type: Number, min: 1, max: 5 },
    imageUrl: { type: String, trim: true },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    status: { type: String, required: true, enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'], default: 'DRAFT' },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsTestimonialSchema.index({ status: 1, featured: -1, order: 1 });

export const CmsTestimonialModel = mongoose.model<ICmsTestimonial>('CmsTestimonial', CmsTestimonialSchema);

/* -------------------------------------------------------------------------- */
/* 7. FAQS                                                                    */
/* -------------------------------------------------------------------------- */

export interface ICmsFaq extends Document {
  question: string;
  answer: string;
  category: string;
  showOnHome: boolean;
  order: number;
  status: CmsPublishStatus;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsFaqSchema = new Schema<ICmsFaq>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, default: 'General' },
    showOnHome: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    status: { type: String, required: true, enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'], default: 'DRAFT' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsFaqSchema.index({ status: 1, showOnHome: 1, order: 1 });

export const CmsFaqModel = mongoose.model<ICmsFaq>('CmsFaq', CmsFaqSchema);

/* -------------------------------------------------------------------------- */
/* 8. CONTACT US ENQUIRIES                                                    */
/* -------------------------------------------------------------------------- */

export interface ICmsContactEnquiry extends Document {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  privacyAccepted: boolean;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED';
  internalNotes?: string;
  handledBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsContactEnquirySchema = new Schema<ICmsContactEnquiry>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    privacyAccepted: { type: Boolean, required: true, default: true },
    status: {
      type: String,
      required: true,
      enum: ['NEW', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'],
      default: 'NEW',
    },
    internalNotes: { type: String, trim: true },
    handledBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsContactEnquirySchema.index({ status: 1, createdAt: -1 });

export const CmsContactEnquiryModel = mongoose.model<ICmsContactEnquiry>(
  'CmsContactEnquiry',
  CmsContactEnquirySchema
);

/* -------------------------------------------------------------------------- */
/* 9. LEGAL POLICIES (PRIVACY & TERMS WITH VERSION HISTORY)                   */
/* -------------------------------------------------------------------------- */

export interface ILegalSection {
  heading: string;
  body: string;
}

export interface ICmsLegalPolicy extends Document {
  policyType: 'PRIVACY' | 'TERMS';
  title: string;
  effectiveDate?: Date;
  draftSections: ILegalSection[];
  publishedSections: ILegalSection[];
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'PUBLISHED';
  version: number;
  history: Array<{
    version: number;
    title: string;
    sections: ILegalSection[];
    effectiveDate?: Date;
    publishedAt: Date;
    publishedBy?: mongoose.Types.ObjectId;
  }>;
  updatedBy?: mongoose.Types.ObjectId;
  approvedBy?: mongoose.Types.ObjectId;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const LegalSectionSchema = new Schema<ILegalSection>(
  {
    heading: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const CmsLegalPolicySchema = new Schema<ICmsLegalPolicy>(
  {
    policyType: { type: String, required: true, unique: true, enum: ['PRIVACY', 'TERMS'] },
    title: { type: String, required: true, trim: true },
    effectiveDate: { type: Date },
    draftSections: [LegalSectionSchema],
    publishedSections: [LegalSectionSchema],
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'PENDING_APPROVAL', 'PUBLISHED'],
      default: 'DRAFT',
    },
    version: { type: Number, default: 0 },
    history: [
      {
        version: { type: Number, required: true },
        title: { type: String, required: true },
        sections: [LegalSectionSchema],
        effectiveDate: { type: Date },
        publishedAt: { type: Date, required: true },
        publishedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    publishedAt: { type: Date },
  },
  { timestamps: true }
);

export const CmsLegalPolicyModel = mongoose.model<ICmsLegalPolicy>('CmsLegalPolicy', CmsLegalPolicySchema);

/* -------------------------------------------------------------------------- */
/* 10. PROVIDER SUBSCRIPTION PRICING PLANS                                  */
/* -------------------------------------------------------------------------- */

export interface ICmsPricingPlan extends Document {
  planKey: string;
  name: string;
  description: string;
  monthlyPrice: string;
  yearlyPrice: string;
  monthlyPeriod?: string;
  yearlyPeriod?: string;
  billingOptions: 'BOTH' | 'MONTHLY_ONLY' | 'YEARLY_ONLY' | 'CUSTOM';
  features: string[];
  enabledFeatures?: string[];
  limits?: Record<string, number | null>;
  ctaLabel: string;
  ctaHref?: string;
  highlighted: boolean;
  isEnabled: boolean;
  displayOrder: number;
  disconnectedNote: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CmsPricingPlanSchema = new Schema<ICmsPricingPlan>(
  {
    planKey: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    monthlyPrice: { type: String, required: true, trim: true },
    yearlyPrice: { type: String, required: true, trim: true },
    monthlyPeriod: { type: String, trim: true },
    yearlyPeriod: { type: String, trim: true },
    billingOptions: {
      type: String,
      required: true,
      enum: ['BOTH', 'MONTHLY_ONLY', 'YEARLY_ONLY', 'CUSTOM'],
      default: 'BOTH',
    },
    features: [{ type: String, trim: true }],
    enabledFeatures: [{ type: String, trim: true }],
    limits: { type: Schema.Types.Mixed, default: {} },
    ctaLabel: { type: String, required: true, trim: true, default: 'Buy Now' },
    ctaHref: { type: String, trim: true },
    highlighted: { type: Boolean, default: false },
    isEnabled: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
    disconnectedNote: { type: Boolean, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

CmsPricingPlanSchema.index({ isEnabled: 1, displayOrder: 1 });

export const CmsPricingPlanModel = mongoose.model<ICmsPricingPlan>(
  'CmsPricingPlan',
  CmsPricingPlanSchema
);
