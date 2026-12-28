import mongoose, { Schema, Document } from 'mongoose';

// ── 1. India Legal & Regulatory Compliance Gates (Bar Council Rule 36) ────────
export type RegulatoryFeatureKey =
  | 'ADVOCATE_OPEN_BIDDING'
  | 'ADVOCATE_COMMISSION'
  | 'ADVOCATE_LEAD_SELLING'
  | 'ADVOCATE_AUTOMATED_ALLOCATION';

export interface IRegulatoryApproval extends Document {
  featureKey: RegulatoryFeatureKey;
  isEnabled: boolean;
  reviewingAuthority?: string;
  approvalDate?: Date;
  referenceDocument?: string;
  notes?: string;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RegulatoryApprovalSchema = new Schema<IRegulatoryApproval>(
  {
    featureKey: {
      type: String,
      required: true,
      unique: true,
      enum: [
        'ADVOCATE_OPEN_BIDDING',
        'ADVOCATE_COMMISSION',
        'ADVOCATE_LEAD_SELLING',
        'ADVOCATE_AUTOMATED_ALLOCATION',
      ],
    },
    isEnabled: { type: Boolean, default: false, required: true },
    reviewingAuthority: { type: String, trim: true },
    approvalDate: { type: Date },
    referenceDocument: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const RegulatoryApprovalModel = mongoose.model<IRegulatoryApproval>(
  'RegulatoryApproval',
  RegulatoryApprovalSchema
);

// ── 2. Customer Requirement & Eligible Provider Proposals ─────────────────────
export type RequirementStatus =
  | 'OPEN'
  | 'INVITED'
  | 'IN_REVIEW'
  | 'ENGAGED'
  | 'CLOSED'
  | 'CANCELLED';

export type RequirementUrgency = 'STANDARD' | 'PRIORITY' | 'URGENT';

export interface IRequirement extends Document {
  requirementCode: string;
  customerId: mongoose.Types.ObjectId;
  title: string;
  categoryId?: mongoose.Types.ObjectId;
  serviceType: string;
  description: string;
  jurisdiction: string;
  city?: string;
  urgency: RequirementUrgency;
  budgetMin?: number;
  budgetMax?: number;
  currency: string;
  preferredProviderType: 'ANY' | 'LAW_FIRM' | 'CS_CA_FIRM' | 'LEGAL_CONSULTANT';
  invitedCompanyIds: mongoose.Types.ObjectId[];
  documentIds: mongoose.Types.ObjectId[];
  status: RequirementStatus;
  engagedId?: mongoose.Types.ObjectId;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RequirementSchema = new Schema<IRequirement>(
  {
    requirementCode: { type: String, required: true, unique: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ServiceCategory' },
    serviceType: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    jurisdiction: { type: String, required: true, trim: true, default: 'India' },
    city: { type: String, trim: true, maxlength: 100 },
    urgency: {
      type: String,
      enum: ['STANDARD', 'PRIORITY', 'URGENT'],
      default: 'STANDARD',
    },
    budgetMin: { type: Number, min: 0 },
    budgetMax: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', trim: true, maxlength: 8 },
    preferredProviderType: {
      type: String,
      enum: ['ANY', 'LAW_FIRM', 'CS_CA_FIRM', 'LEGAL_CONSULTANT'],
      default: 'ANY',
    },
    invitedCompanyIds: [{ type: Schema.Types.ObjectId, ref: 'Company' }],
    documentIds: [{ type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' }],
    status: {
      type: String,
      enum: ['OPEN', 'INVITED', 'IN_REVIEW', 'ENGAGED', 'CLOSED', 'CANCELLED'],
      default: 'OPEN',
    },
    engagedId: { type: Schema.Types.ObjectId, ref: 'Engagement' },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

RequirementSchema.index({ customerId: 1, status: 1, createdAt: -1 });
RequirementSchema.index({ status: 1, categoryId: 1, createdAt: -1 });
RequirementSchema.index({ invitedCompanyIds: 1, status: 1 });

export const RequirementModel = mongoose.model<IRequirement>('Requirement', RequirementSchema);

export type ProposalStatus = 'SUBMITTED' | 'SHORTLISTED' | 'SELECTED' | 'DECLINED' | 'WITHDRAWN';

export interface IRequirementProposal extends Document {
  requirementId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  consultantId?: mongoose.Types.ObjectId;
  submittedBy: mongoose.Types.ObjectId;
  proposalType: 'INTEREST_EXPRESSION' | 'QUOTATION';
  proposedFee: number;
  currency: string;
  estimatedTimelineDays: number;
  scopeSummary: string;
  deliverables: string[];
  suggestedMilestones: Array<{ title: string; amount: number; description?: string }>;
  validUntil?: Date;
  status: ProposalStatus;
  respondedAt?: Date;
  declineReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RequirementProposalSchema = new Schema<IRequirementProposal>(
  {
    requirementId: { type: Schema.Types.ObjectId, ref: 'Requirement', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    consultantId: { type: Schema.Types.ObjectId, ref: 'ConsultantProfile' },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    proposalType: {
      type: String,
      enum: ['INTEREST_EXPRESSION', 'QUOTATION'],
      default: 'QUOTATION',
    },
    proposedFee: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true, maxlength: 8 },
    estimatedTimelineDays: { type: Number, required: true, min: 1, max: 730 },
    scopeSummary: { type: String, required: true, trim: true, maxlength: 3000 },
    deliverables: [{ type: String, trim: true, maxlength: 300 }],
    suggestedMilestones: [
      {
        title: { type: String, required: true, trim: true, maxlength: 160 },
        amount: { type: Number, required: true, min: 0 },
        description: { type: String, trim: true, maxlength: 500 },
      },
    ],
    validUntil: { type: Date },
    status: {
      type: String,
      enum: ['SUBMITTED', 'SHORTLISTED', 'SELECTED', 'DECLINED', 'WITHDRAWN'],
      default: 'SUBMITTED',
    },
    respondedAt: { type: Date },
    declineReason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

RequirementProposalSchema.index({ requirementId: 1, status: 1, createdAt: -1 });
RequirementProposalSchema.index({ companyId: 1, createdAt: -1 });
RequirementProposalSchema.index({ submittedBy: 1, createdAt: -1 });

export const RequirementProposalModel = mongoose.model<IRequirementProposal>(
  'RequirementProposal',
  RequirementProposalSchema
);

// ── 3. Digital Engagements, Conflict Checks & Versioned Engagement Letters ────
export type ConflictCheckStatus = 'PENDING' | 'CLEARED' | 'FLAGGED';
export type EngagementStatus =
  | 'DRAFT'
  | 'AWAITING_ACCEPTANCE'
  | 'ACTIVE'
  | 'ON_HOLD'
  | 'CANCELLATION_REQUESTED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'DISPUTED';

export interface IEngagement extends Document {
  engagementCode: string;
  sourceType: 'BOOKING' | 'REQUIREMENT' | 'CONSULTATION';
  bookingId?: mongoose.Types.ObjectId;
  requirementId?: mongoose.Types.ObjectId;
  proposalId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  providerUserId: mongoose.Types.ObjectId;
  consultantId?: mongoose.Types.ObjectId;
  conversationId?: mongoose.Types.ObjectId;
  title: string;
  scopeSummary: string;
  totalFee: number;
  currency: string;
  conflictCheckStatus: ConflictCheckStatus;
  conflictCheckNotes?: string;
  conflictCheckedBy?: mongoose.Types.ObjectId;
  conflictCheckedAt?: Date;
  status: EngagementStatus;
  activeLetterVersion: number;
  customerAcceptedAt?: Date;
  providerAcceptedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  cancellationRequestedBy?: mongoose.Types.ObjectId;
  cancellationReason?: string;
  cancelledAt?: Date;
  documentIds: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const EngagementSchema = new Schema<IEngagement>(
  {
    engagementCode: { type: String, required: true, unique: true, trim: true },
    sourceType: {
      type: String,
      enum: ['BOOKING', 'REQUIREMENT', 'CONSULTATION'],
      required: true,
    },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking' },
    requirementId: { type: Schema.Types.ObjectId, ref: 'Requirement' },
    proposalId: { type: Schema.Types.ObjectId, ref: 'RequirementProposal' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    providerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    consultantId: { type: Schema.Types.ObjectId, ref: 'ConsultantProfile' },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    scopeSummary: { type: String, required: true, trim: true, maxlength: 4000 },
    totalFee: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true, maxlength: 8 },
    conflictCheckStatus: {
      type: String,
      enum: ['PENDING', 'CLEARED', 'FLAGGED'],
      default: 'PENDING',
    },
    conflictCheckNotes: { type: String, trim: true, maxlength: 1500 },
    conflictCheckedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    conflictCheckedAt: { type: Date },
    status: {
      type: String,
      enum: [
        'DRAFT',
        'AWAITING_ACCEPTANCE',
        'ACTIVE',
        'ON_HOLD',
        'CANCELLATION_REQUESTED',
        'CANCELLED',
        'COMPLETED',
        'DISPUTED',
      ],
      default: 'DRAFT',
    },
    activeLetterVersion: { type: Number, default: 0, min: 0 },
    customerAcceptedAt: { type: Date },
    providerAcceptedAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    cancellationRequestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    cancellationReason: { type: String, trim: true, maxlength: 1500 },
    cancelledAt: { type: Date },
    documentIds: [{ type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' }],
  },
  { timestamps: true }
);

EngagementSchema.index({ customerId: 1, status: 1, createdAt: -1 });
EngagementSchema.index({ companyId: 1, status: 1, createdAt: -1 });
EngagementSchema.index({ providerUserId: 1, status: 1, createdAt: -1 });
EngagementSchema.index({ bookingId: 1 });
EngagementSchema.index({ requirementId: 1 });

export const EngagementModel = mongoose.model<IEngagement>('Engagement', EngagementSchema);

export interface IEngagementLetter extends Document {
  engagementId: mongoose.Types.ObjectId;
  version: number;
  title: string;
  scopeOfWork: string;
  deliverables: string[];
  feeStructure: string;
  totalFee: number;
  currency: string;
  paymentTerms: string;
  cancellationTerms: string;
  confidentialityTerms: string;
  createdBy: mongoose.Types.ObjectId;
  customerAcceptedAt?: Date;
  customerAcceptedBy?: mongoose.Types.ObjectId;
  providerAcceptedAt?: Date;
  providerAcceptedBy?: mongoose.Types.ObjectId;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'SUPERSEDED';
  createdAt: Date;
  updatedAt: Date;
}

const EngagementLetterSchema = new Schema<IEngagementLetter>(
  {
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement', required: true },
    version: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    scopeOfWork: { type: String, required: true, trim: true, maxlength: 8000 },
    deliverables: [{ type: String, trim: true, maxlength: 400 }],
    feeStructure: { type: String, required: true, trim: true, maxlength: 2000 },
    totalFee: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true, maxlength: 8 },
    paymentTerms: { type: String, required: true, trim: true, maxlength: 2000 },
    cancellationTerms: { type: String, required: true, trim: true, maxlength: 2000 },
    confidentialityTerms: { type: String, required: true, trim: true, maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    customerAcceptedAt: { type: Date },
    customerAcceptedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    providerAcceptedAt: { type: Date },
    providerAcceptedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['DRAFT', 'SENT', 'ACCEPTED', 'SUPERSEDED'],
      default: 'SENT',
    },
  },
  { timestamps: true }
);

EngagementLetterSchema.index({ engagementId: 1, version: -1 }, { unique: true });

export const EngagementLetterModel = mongoose.model<IEngagementLetter>(
  'EngagementLetter',
  EngagementLetterSchema
);

// ── 4. Milestone Payment Schedule, Change Requests & Disputes ─────────────────
export type MilestoneStatus =
  | 'PENDING'
  | 'DUE'
  | 'PAYMENT_INITIATED'
  | 'PAID'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'REFUNDED'
  | 'CANCELLED';

export interface IMilestone extends Document {
  engagementId: mongoose.Types.ObjectId;
  sequence: number;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  dueDate?: Date;
  status: MilestoneStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  invoiceId?: mongoose.Types.ObjectId;
  paymentId?: mongoose.Types.ObjectId;
  paidAt?: Date;
  submittedAt?: Date;
  approvedAt?: Date;
  deliverableNotes?: string;
  deliverableDocIds: mongoose.Types.ObjectId[];
  refundedAmount?: number;
  refundId?: string;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MilestoneSchema = new Schema<IMilestone>(
  {
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement', required: true },
    sequence: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1500 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true, maxlength: 8 },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: [
        'PENDING',
        'DUE',
        'PAYMENT_INITIATED',
        'PAID',
        'IN_PROGRESS',
        'SUBMITTED',
        'APPROVED',
        'REFUNDED',
        'CANCELLED',
      ],
      default: 'PENDING',
    },
    razorpayOrderId: { type: String, trim: true },
    razorpayPaymentId: { type: String, trim: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    paidAt: { type: Date },
    submittedAt: { type: Date },
    approvedAt: { type: Date },
    deliverableNotes: { type: String, trim: true, maxlength: 2000 },
    deliverableDocIds: [{ type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' }],
    refundedAmount: { type: Number, min: 0 },
    refundId: { type: String, trim: true },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

MilestoneSchema.index({ engagementId: 1, sequence: 1 });
MilestoneSchema.index({ razorpayOrderId: 1 });

export const MilestoneModel = mongoose.model<IMilestone>('Milestone', MilestoneSchema);

export interface IEngagementChangeRequest extends Document {
  engagementId: mongoose.Types.ObjectId;
  requestedBy: mongoose.Types.ObjectId;
  requestedByRole: string;
  title: string;
  description: string;
  feeDelta: number;
  timelineDeltaDays: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  respondedBy?: mongoose.Types.ObjectId;
  respondedAt?: Date;
  responseNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const EngagementChangeRequestSchema = new Schema<IEngagementChangeRequest>(
  {
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement', required: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    requestedByRole: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    feeDelta: { type: Number, default: 0 },
    timelineDeltaDays: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    respondedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    respondedAt: { type: Date },
    responseNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

EngagementChangeRequestSchema.index({ engagementId: 1, createdAt: -1 });

export const EngagementChangeRequestModel = mongoose.model<IEngagementChangeRequest>(
  'EngagementChangeRequest',
  EngagementChangeRequestSchema
);

export interface IEngagementDispute extends Document {
  disputeCode: string;
  engagementId: mongoose.Types.ObjectId;
  raisedBy: mongoose.Types.ObjectId;
  raisedByRole: string;
  reasonCategory: 'SCOPE' | 'QUALITY' | 'DELAY' | 'BILLING' | 'OTHER';
  description: string;
  evidenceDocIds: mongoose.Types.ObjectId[];
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'CLOSED';
  resolutionSummary?: string;
  refundAmount?: number;
  resolvedBy?: mongoose.Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EngagementDisputeSchema = new Schema<IEngagementDispute>(
  {
    disputeCode: { type: String, required: true, unique: true, trim: true },
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement', required: true },
    raisedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    raisedByRole: { type: String, required: true, trim: true },
    reasonCategory: {
      type: String,
      enum: ['SCOPE', 'QUALITY', 'DELAY', 'BILLING', 'OTHER'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    evidenceDocIds: [{ type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' }],
    status: {
      type: String,
      enum: ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED'],
      default: 'OPEN',
    },
    resolutionSummary: { type: String, trim: true, maxlength: 2000 },
    refundAmount: { type: Number, min: 0 },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

EngagementDisputeSchema.index({ engagementId: 1, status: 1, createdAt: -1 });
EngagementDisputeSchema.index({ status: 1, createdAt: -1 });

export const EngagementDisputeModel = mongoose.model<IEngagementDispute>(
  'EngagementDispute',
  EngagementDisputeSchema
);
