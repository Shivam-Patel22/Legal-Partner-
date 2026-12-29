import mongoose, { Schema, Document } from 'mongoose';

export type JobStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'PUBLISHED'
  | 'PAUSED'
  | 'CLOSED'
  | 'FILLED'
  | 'EXPIRED'
  | 'REJECTED';

export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT' | 'FREELANCE';
export type WorkMode = 'ON_SITE' | 'REMOTE' | 'HYBRID';
export type SalaryPeriod = 'MONTHLY' | 'ANNUALLY' | 'HOURLY';

export type JobApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'INTERVIEW_SCHEDULED'
  | 'SELECTED'
  | 'REJECTED'
  | 'WITHDRAWN';

export const DEFAULT_JOB_CATEGORIES = [
  'Accounting & Finance',
  'Legal & Compliance',
  'Human Resources',
  'Administration',
  'Marketing & Sales',
  'Technology & IT',
  'Operations',
  'Business Management',
  'Customer Support',
  'Other',
] as const;

/* 1. JOB CATEGORIES (Admin Configurable) */
export interface IJobCategory extends Document {
  name: string;
  slug: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
}

const JobCategorySchema = new Schema<IJobCategory>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    isActive: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const JobCategoryModel = mongoose.model<IJobCategory>('JobCategory', JobCategorySchema);

export interface IScreeningQuestion {
  text: string;
  required: boolean;
}

export type ScreeningQuestionEntry = string | IScreeningQuestion;

export function normalizeScreeningQuestions(
  raw?: readonly ScreeningQuestionEntry[] | null
): IScreeningQuestion[] {
  if (!Array.isArray(raw)) return [];
  const result: IScreeningQuestion[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const text = item.trim();
      if (text) result.push({ text, required: false });
    } else if (item && typeof item === 'object' && typeof item.text === 'string') {
      const text = item.text.trim();
      if (text) result.push({ text, required: Boolean(item.required) });
    }
  }
  return result;
}

/* 2. JOB POSTINGS */
export interface IJobPosting extends Document {
  employerId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  jobTitle: string;
  jobCategory: string;
  companyName: string;
  companyLogoUrl?: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  minSalary?: number;
  maxSalary?: number;
  salaryPeriod: SalaryPeriod;
  showSalary: boolean;
  experienceMin: number;
  experienceMax?: number;
  qualification: string;
  requiredSkills: string[];
  numberOfOpenings: number;
  aboutCompany?: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  additionalInstructions?: string;
  applicationDeadline?: Date;
  screeningQuestions: ScreeningQuestionEntry[];
  status: JobStatus;
  rejectionReason?: string;
  publishedAt?: Date;
  viewsCount: number;
  applicationCount: number;
  reportsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const JobPostingSchema = new Schema<IJobPosting>(
  {
    employerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    jobTitle: { type: String, required: true, trim: true, maxlength: 180 },
    jobCategory: { type: String, required: true, trim: true, maxlength: 100 },
    companyName: { type: String, required: true, trim: true, maxlength: 180 },
    companyLogoUrl: { type: String, trim: true },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    employmentType: {
      type: String,
      required: true,
      enum: ['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE'],
      default: 'FULL_TIME',
    },
    workMode: {
      type: String,
      required: true,
      enum: ['ON_SITE', 'REMOTE', 'HYBRID'],
      default: 'ON_SITE',
    },
    minSalary: { type: Number, min: 0 },
    maxSalary: { type: Number, min: 0 },
    salaryPeriod: {
      type: String,
      enum: ['MONTHLY', 'ANNUALLY', 'HOURLY'],
      default: 'ANNUALLY',
    },
    showSalary: { type: Boolean, default: true },
    experienceMin: { type: Number, default: 0, min: 0, max: 50 },
    experienceMax: { type: Number, min: 0, max: 60 },
    qualification: { type: String, required: true, trim: true, maxlength: 160 },
    requiredSkills: { type: [String], default: [] },
    numberOfOpenings: { type: Number, default: 1, min: 1, max: 500 },
    aboutCompany: { type: String, trim: true, maxlength: 2000 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    responsibilities: { type: String, trim: true, maxlength: 3000 },
    requirements: { type: String, trim: true, maxlength: 3000 },
    additionalInstructions: { type: String, trim: true, maxlength: 1500 },
    applicationDeadline: { type: Date },
    screeningQuestions: { type: [Schema.Types.Mixed], default: [] },
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'PAUSED', 'CLOSED', 'FILLED', 'EXPIRED', 'REJECTED'],
      default: 'DRAFT',
    },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    publishedAt: { type: Date },
    viewsCount: { type: Number, default: 0, min: 0 },
    applicationCount: { type: Number, default: 0, min: 0 },
    reportsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

JobPostingSchema.index({ status: 1, publishedAt: -1 });
JobPostingSchema.index({ employerId: 1, status: 1 });
JobPostingSchema.index({ jobCategory: 1, employmentType: 1, workMode: 1 });
JobPostingSchema.index({ jobTitle: 'text', companyName: 'text', location: 'text', requiredSkills: 'text' });

export const JobPostingModel = mongoose.model<IJobPosting>('JobPosting', JobPostingSchema);

/* 3. JOB APPLICATIONS */
export interface IJobApplicationNote {
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  body: string;
  createdAt: Date;
}

export interface IJobApplication extends Document {
  referenceCode: string;
  jobId: mongoose.Types.ObjectId;
  employerId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  candidateName: string;
  email: string;
  phone: string;
  location: string;
  qualification: string;
  experience: string;
  skills: string[];
  coverLetter?: string;
  resumeUrl?: string;
  resumeDocumentId?: mongoose.Types.ObjectId;
  portfolioUrl?: string;
  screeningAnswers: Array<{ question: string; answer: string }>;
  applicationStatus: JobApplicationStatus;
  consent: boolean;
  internalNotes: IJobApplicationNote[];
  createdAt: Date;
  updatedAt: Date;
}

const JobApplicationSchema = new Schema<IJobApplication>(
  {
    referenceCode: { type: String, required: true, unique: true, trim: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'JobPosting', required: true },
    employerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    candidateName: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    qualification: { type: String, required: true, trim: true, maxlength: 200 },
    experience: { type: String, required: true, trim: true, maxlength: 120 },
    skills: { type: [String], default: [] },
    coverLetter: { type: String, trim: true, maxlength: 3000 },
    resumeUrl: { type: String, trim: true, maxlength: 500 },
    resumeDocumentId: { type: Schema.Types.ObjectId, ref: 'MarketplaceDocument' },
    portfolioUrl: { type: String, trim: true, maxlength: 500 },
    screeningAnswers: [
      {
        question: { type: String, trim: true },
        answer: { type: String, trim: true },
      },
    ],
    applicationStatus: {
      type: String,
      required: true,
      enum: [
        'APPLIED',
        'UNDER_REVIEW',
        'SHORTLISTED',
        'INTERVIEW_SCHEDULED',
        'SELECTED',
        'REJECTED',
        'WITHDRAWN',
      ],
      default: 'APPLIED',
    },
    consent: { type: Boolean, required: true },
    internalNotes: [
      {
        authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        authorName: { type: String, required: true, trim: true },
        body: { type: String, required: true, trim: true, maxlength: 1000 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Prevent duplicate applications for the same job by the same candidate
JobApplicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });
JobApplicationSchema.index({ employerId: 1, applicationStatus: 1, createdAt: -1 });
JobApplicationSchema.index({ candidateId: 1, createdAt: -1 });

export const JobApplicationModel = mongoose.model<IJobApplication>(
  'JobApplication',
  JobApplicationSchema
);

/* 4. INTERVIEWS (Separate from lateral partner InterviewModel) */
export interface IJobInterview extends Document {
  applicationId: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  employerId: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  interviewDate: string;
  interviewTime: string;
  interviewType: 'ONLINE' | 'OFFLINE';
  locationOrInstructions: string;
  internalNote?: string;
  status: 'SCHEDULED' | 'UPDATED' | 'CANCELLED' | 'COMPLETED';
  createdAt: Date;
  updatedAt: Date;
}

const JobInterviewSchema = new Schema<IJobInterview>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'JobApplication', required: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'JobPosting', required: true },
    employerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    interviewDate: { type: String, required: true, trim: true },
    interviewTime: { type: String, required: true, trim: true },
    interviewType: { type: String, required: true, enum: ['ONLINE', 'OFFLINE'], default: 'ONLINE' },
    locationOrInstructions: { type: String, required: true, trim: true, maxlength: 500 },
    internalNote: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      required: true,
      enum: ['SCHEDULED', 'UPDATED', 'CANCELLED', 'COMPLETED'],
      default: 'SCHEDULED',
    },
  },
  { timestamps: true }
);

JobInterviewSchema.index({ employerId: 1, interviewDate: 1 });
JobInterviewSchema.index({ candidateId: 1, interviewDate: 1 });

export const JobInterviewModel = mongoose.model<IJobInterview>('JobInterview', JobInterviewSchema);

/* 5. JOB REPORTS (Moderation) */
export interface IJobReport extends Document {
  jobId: mongoose.Types.ObjectId;
  reportedBy: mongoose.Types.ObjectId;
  reason: string;
  status: 'OPEN' | 'REVIEWED' | 'DISMISSED';
  createdAt: Date;
}

const JobReportSchema = new Schema<IJobReport>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'JobPosting', required: true },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 800 },
    status: { type: String, enum: ['OPEN', 'REVIEWED', 'DISMISSED'], default: 'OPEN' },
  },
  { timestamps: true }
);

JobReportSchema.index({ jobId: 1, reportedBy: 1 }, { unique: true });

export const JobReportModel = mongoose.model<IJobReport>('JobReport', JobReportSchema);

/* 6. RECRUITMENT ACTIVITY LOG */
export interface IRecruitmentActivityLog extends Document {
  actorId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  applicationId?: mongoose.Types.ObjectId;
  action: string;
  details?: Record<string, unknown>;
  createdAt: Date;
}

const RecruitmentActivityLogSchema = new Schema<IRecruitmentActivityLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    jobId: { type: Schema.Types.ObjectId, ref: 'JobPosting' },
    applicationId: { type: Schema.Types.ObjectId, ref: 'JobApplication' },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

RecruitmentActivityLogSchema.index({ actorId: 1, createdAt: -1 });
RecruitmentActivityLogSchema.index({ jobId: 1, createdAt: -1 });

export const RecruitmentActivityLogModel = mongoose.model<IRecruitmentActivityLog>(
  'RecruitmentActivityLog',
  RecruitmentActivityLogSchema
);
