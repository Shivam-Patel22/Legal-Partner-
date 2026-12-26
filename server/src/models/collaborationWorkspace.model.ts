import mongoose, { Schema, Document } from 'mongoose';

export interface ICollaborationWorkspace extends Document {
  workspaceCode: string;
  ownerId: mongoose.Types.ObjectId;
  name: string;
  businessName: string;
  description: string;
  objective: string;
  categories: string[];
  startDate?: Date;
  targetDate?: Date;
  status: 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  createdAt: Date;
  updatedAt: Date;
}

const CollaborationWorkspaceSchema = new Schema<ICollaborationWorkspace>(
  {
    workspaceCode: { type: String, required: true, unique: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    businessName: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    objective: { type: String, required: true, trim: true, maxlength: 1000 },
    categories: [{ type: String, trim: true, maxlength: 100 }],
    startDate: { type: Date },
    targetDate: { type: Date },
    status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'ARCHIVED'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

CollaborationWorkspaceSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const CollaborationWorkspaceModel = mongoose.model<ICollaborationWorkspace>(
  'CollaborationWorkspace',
  CollaborationWorkspaceSchema
);

export interface IWorkspaceMember extends Document {
  workspaceId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  consultantId?: mongoose.Types.ObjectId;
  professionalName: string;
  professionalClassification: string;
  responsibility: string;
  invitationStatus: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'REVOKED';
  engagementId?: mongoose.Types.ObjectId;
  invitedAt: Date;
  respondedAt?: Date;
  lastActivityAt?: Date;
}

const WorkspaceMemberSchema = new Schema<IWorkspaceMember>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'CollaborationWorkspace', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
    consultantId: { type: Schema.Types.ObjectId, ref: 'ConsultantProfile' },
    professionalName: { type: String, required: true, trim: true },
    professionalClassification: { type: String, required: true, trim: true },
    responsibility: { type: String, required: true, trim: true, maxlength: 300 },
    invitationStatus: {
      type: String,
      enum: ['INVITED', 'ACCEPTED', 'DECLINED', 'REVOKED'],
      default: 'INVITED',
    },
    engagementId: { type: Schema.Types.ObjectId, ref: 'Engagement' },
    invitedAt: { type: Date, default: Date.now },
    respondedAt: { type: Date },
    lastActivityAt: { type: Date },
  },
  { timestamps: true }
);

WorkspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });
WorkspaceMemberSchema.index({ userId: 1, invitationStatus: 1 });

export const WorkspaceMemberModel = mongoose.model<IWorkspaceMember>(
  'WorkspaceMember',
  WorkspaceMemberSchema
);

export type WorkspaceTaskStatus =
  | 'NOT_STARTED'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'AWAITING_INFO'
  | 'UNDER_REVIEW'
  | 'COMPLETED'
  | 'CANCELLED';

export interface IWorkspaceTask extends Document {
  workspaceId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  assignedUserId?: mongoose.Types.ObjectId;
  assignedName?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  startDate?: Date;
  dueDate?: Date;
  status: WorkspaceTaskStatus;
  completionNotes?: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceTaskSchema = new Schema<IWorkspaceTask>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'CollaborationWorkspace', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    assignedUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    assignedName: { type: String, trim: true },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
    startDate: { type: Date },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ['NOT_STARTED', 'PENDING', 'IN_PROGRESS', 'AWAITING_INFO', 'UNDER_REVIEW', 'COMPLETED', 'CANCELLED'],
      default: 'NOT_STARTED',
    },
    completionNotes: { type: String, trim: true, maxlength: 1500 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

WorkspaceTaskSchema.index({ workspaceId: 1, status: 1, dueDate: 1 });
WorkspaceTaskSchema.index({ assignedUserId: 1, status: 1 });

export const WorkspaceTaskModel = mongoose.model<IWorkspaceTask>('WorkspaceTask', WorkspaceTaskSchema);

export interface IWorkspaceDocumentEntry extends Document {
  workspaceId: mongoose.Types.ObjectId;
  documentId: mongoose.Types.ObjectId;
  title: string;
  uploadedBy: mongoose.Types.ObjectId;
  allowedMemberUserIds: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const WorkspaceDocumentSchema = new Schema<IWorkspaceDocumentEntry>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'CollaborationWorkspace', required: true },
    documentId: { type: Schema.Types.ObjectId, ref: 'MarketplaceDocument', required: true },
    title: { type: String, required: true, trim: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    allowedMemberUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

WorkspaceDocumentSchema.index({ workspaceId: 1, createdAt: -1 });

export const WorkspaceDocumentModel = mongoose.model<IWorkspaceDocumentEntry>(
  'WorkspaceDocument',
  WorkspaceDocumentSchema
);

export interface IWorkspaceActivity extends Document {
  workspaceId: mongoose.Types.ObjectId;
  actorId: mongoose.Types.ObjectId;
  actorName: string;
  action: string;
  summary: string;
  createdAt: Date;
}

const WorkspaceActivitySchema = new Schema<IWorkspaceActivity>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'CollaborationWorkspace', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorName: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

WorkspaceActivitySchema.index({ workspaceId: 1, createdAt: -1 });

export const WorkspaceActivityModel = mongoose.model<IWorkspaceActivity>(
  'WorkspaceActivity',
  WorkspaceActivitySchema
);
