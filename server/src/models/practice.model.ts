import mongoose, { Schema, Document } from 'mongoose';

/* 1. PRACTICE TASKS (Starter + Professional + Firm) */
export interface IPracticeTaskComment {
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  body: string;
  createdAt: Date;
}

export interface IPracticeTask extends Document {
  title: string;
  description?: string;
  ownerId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  assignedBy?: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId;
  departmentId?: mongoose.Types.ObjectId;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  dueDate?: Date;
  completedAt?: Date;
  reminderSentAt?: Date;
  comments: IPracticeTaskComment[];
  createdAt: Date;
  updatedAt: Date;
}

const PracticeTaskSchema = new Schema<IPracticeTask>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    departmentId: { type: Schema.Types.ObjectId, ref: 'PracticeDepartment' },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: ['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'TODO',
    },
    dueDate: { type: Date },
    completedAt: { type: Date },
    reminderSentAt: { type: Date },
    comments: [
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

PracticeTaskSchema.index({ ownerId: 1, status: 1, dueDate: 1 });
PracticeTaskSchema.index({ organizationId: 1, assignedTo: 1, status: 1 });

export const PracticeTaskModel = mongoose.model<IPracticeTask>('PracticeTask', PracticeTaskSchema);

/* 2. FOLLOW-UPS (Professional+) */
export interface IPracticeFollowUp extends Document {
  userId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  clientName?: string;
  enquiryRef?: string;
  description: string;
  followUpDate: Date;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'COMPLETED' | 'RESCHEDULED';
  reminderSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeFollowUpSchema = new Schema<IPracticeFollowUp>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    clientName: { type: String, trim: true, maxlength: 150 },
    enquiryRef: { type: String, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    followUpDate: { type: Date, required: true },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
    status: { type: String, enum: ['PENDING', 'COMPLETED', 'RESCHEDULED'], default: 'PENDING' },
    reminderSentAt: { type: Date },
  },
  { timestamps: true }
);

PracticeFollowUpSchema.index({ userId: 1, status: 1, followUpDate: 1 });

export const PracticeFollowUpModel = mongoose.model<IPracticeFollowUp>(
  'PracticeFollowUp',
  PracticeFollowUpSchema
);

/* 3. APPOINTMENTS (Starter+) */
export interface IPracticeAppointment extends Document {
  userId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId;
  title: string;
  clientName?: string;
  startsAt: Date;
  endsAt?: Date;
  location?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeAppointmentSchema = new Schema<IPracticeAppointment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    clientName: { type: String, trim: true, maxlength: 150 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date },
    location: { type: String, trim: true, maxlength: 200 },
    status: { type: String, enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED'], default: 'SCHEDULED' },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

PracticeAppointmentSchema.index({ userId: 1, startsAt: 1 });
PracticeAppointmentSchema.index({ organizationId: 1, startsAt: 1 });

export const PracticeAppointmentModel = mongoose.model<IPracticeAppointment>(
  'PracticeAppointment',
  PracticeAppointmentSchema
);

/* 4. PROFESSIONAL SERVICE INVOICE & QUOTATION GENERATOR (Separate from platform billing!) */
export interface IPracticeBillingDoc extends Document {
  docType: 'INVOICE' | 'QUOTATION';
  docNumber: string;
  userId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail?: string;
  customerAddress?: string;
  lineItems: Array<{ description: string; quantity: number; rate: number; amount: number }>;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  notes?: string;
  issuedAt: Date;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeBillingDocSchema = new Schema<IPracticeBillingDoc>(
  {
    docType: { type: String, enum: ['INVOICE', 'QUOTATION'], required: true },
    docNumber: { type: String, required: true, unique: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    customerName: { type: String, required: true, trim: true, maxlength: 180 },
    customerEmail: { type: String, trim: true, maxlength: 180 },
    customerAddress: { type: String, trim: true, maxlength: 400 },
    lineItems: [
      {
        description: { type: String, required: true, trim: true },
        quantity: { type: Number, required: true, min: 1 },
        rate: { type: Number, required: true, min: 0 },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true, trim: true },
    notes: { type: String, trim: true, maxlength: 800 },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date },
  },
  { timestamps: true }
);

PracticeBillingDocSchema.index({ userId: 1, docType: 1, createdAt: -1 });

export const PracticeBillingDocModel = mongoose.model<IPracticeBillingDoc>(
  'PracticeBillingDoc',
  PracticeBillingDocSchema
);

/* 5. ENTERPRISE DEPARTMENTS */
export interface IPracticeDepartment extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  memberIds: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeDepartmentSchema = new Schema<IPracticeDepartment>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 400 },
    memberIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

PracticeDepartmentSchema.index({ organizationId: 1, name: 1 }, { unique: true });

export const PracticeDepartmentModel = mongoose.model<IPracticeDepartment>(
  'PracticeDepartment',
  PracticeDepartmentSchema
);

/* 6. ENTERPRISE CUSTOM ROLES */
export interface IPracticeCustomRole extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  permissions: string[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeCustomRoleSchema = new Schema<IPracticeCustomRole>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 400 },
    permissions: [{ type: String, trim: true }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

PracticeCustomRoleSchema.index({ organizationId: 1, name: 1 }, { unique: true });

export const PracticeCustomRoleModel = mongoose.model<IPracticeCustomRole>(
  'PracticeCustomRole',
  PracticeCustomRoleSchema
);

/* 7. ENTERPRISE CUSTOM DASHBOARD CONFIG */
export interface IPracticeDashboardConfig extends Document {
  userId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  visibleWidgets: string[];
  widgetOrder: string[];
  updatedAt: Date;
}

const PracticeDashboardConfigSchema = new Schema<IPracticeDashboardConfig>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    visibleWidgets: {
      type: [String],
      default: ['overview', 'tasks', 'appointments', 'followUps', 'analytics', 'teamWorkload'],
    },
    widgetOrder: {
      type: [String],
      default: ['overview', 'tasks', 'appointments', 'followUps', 'analytics', 'teamWorkload'],
    },
  },
  { timestamps: true }
);

export const PracticeDashboardConfigModel = mongoose.model<IPracticeDashboardConfig>(
  'PracticeDashboardConfig',
  PracticeDashboardConfigSchema
);

/* 8. PRACTICE CLIENTS (Starter+) */
export interface IPracticeClient extends Document {
  organizationId?: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  name: string;
  clientType: 'INDIVIDUAL' | 'BUSINESS';
  email?: string;
  phone?: string;
  address?: string;
  companyName?: string;
  notes?: string;
  status: 'ACTIVE' | 'ARCHIVED';
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeClientSchema = new Schema<IPracticeClient>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    clientType: { type: String, enum: ['INDIVIDUAL', 'BUSINESS'], default: 'INDIVIDUAL' },
    email: { type: String, trim: true, lowercase: true, maxlength: 180 },
    phone: { type: String, trim: true, maxlength: 40 },
    address: { type: String, trim: true, maxlength: 400 },
    companyName: { type: String, trim: true, maxlength: 180 },
    notes: { type: String, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['ACTIVE', 'ARCHIVED'], default: 'ACTIVE' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

PracticeClientSchema.index({ organizationId: 1, status: 1, name: 1 });
PracticeClientSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const PracticeClientModel = mongoose.model<IPracticeClient>(
  'PracticeClient',
  PracticeClientSchema
);

/* 9. PRACTICE ENQUIRIES (Starter+) */
export type PracticeEnquiryStatus = 'NEW' | 'IN_PROGRESS' | 'FOLLOW_UP' | 'CONVERTED' | 'CLOSED';

export interface IPracticeEnquiry extends Document {
  organizationId?: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  referenceCode: string;
  contactName: string;
  contactEmail?: string;
  contactPhone?: string;
  subject: string;
  description?: string;
  status: PracticeEnquiryStatus;
  assignedTo?: mongoose.Types.ObjectId;
  followUpDate?: Date;
  convertedClientId?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeEnquirySchema = new Schema<IPracticeEnquiry>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Company' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    referenceCode: { type: String, required: true, unique: true, trim: true },
    contactName: { type: String, required: true, trim: true, maxlength: 180 },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 180 },
    contactPhone: { type: String, trim: true, maxlength: 40 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['NEW', 'IN_PROGRESS', 'FOLLOW_UP', 'CONVERTED', 'CLOSED'],
      default: 'NEW',
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    followUpDate: { type: Date },
    convertedClientId: { type: Schema.Types.ObjectId, ref: 'PracticeClient' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

PracticeEnquirySchema.index({ organizationId: 1, status: 1, createdAt: -1 });
PracticeEnquirySchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const PracticeEnquiryModel = mongoose.model<IPracticeEnquiry>(
  'PracticeEnquiry',
  PracticeEnquirySchema
);

/* 10. TEAM INVITATIONS (Firm+) */
export interface ITeamInvitation extends Document {
  companyId: mongoose.Types.ObjectId;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  invitedBy: mongoose.Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  status: 'PENDING' | 'ACCEPTED' | 'CANCELLED';
  acceptedAt?: Date;
  acceptedBy?: mongoose.Types.ObjectId;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TeamInvitationSchema = new Schema<ITeamInvitation>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
    role: { type: String, enum: ['ADMIN', 'MEMBER'], default: 'MEMBER', required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'CANCELLED'], default: 'PENDING', required: true },
    acceptedAt: { type: Date },
    acceptedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

TeamInvitationSchema.index(
  { companyId: 1, email: 1 },
  { unique: true, partialFilterExpression: { status: 'PENDING' } }
);
TeamInvitationSchema.index({ expiresAt: 1 });

export const TeamInvitationModel = mongoose.model<ITeamInvitation>(
  'TeamInvitation',
  TeamInvitationSchema
);
