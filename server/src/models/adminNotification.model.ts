import mongoose, { Schema, Document } from 'mongoose';
import { emitToAdmins } from '../services/realtime.service.js';

export type AdminNotificationCategory =
  | 'PROVIDER'
  | 'CATEGORY'
  | 'SERVICE'
  | 'USER'
  | 'REQUEST'
  | 'PAYMENT'
  | 'PLATFORM';

export type AdminNotificationPriority = 'CRITICAL' | 'HIGH' | 'NORMAL' | 'INFO';

export interface IAdminNotification extends Document {
  category: AdminNotificationCategory;
  priority: AdminNotificationPriority;
  title: string;
  description: string;
  entityType?: string;
  entityId?: string;
  destinationTab?: string;
  destinationFilter?: string;
  isRead: boolean;
  readAt?: Date;
  readBy?: mongoose.Types.ObjectId;
  isArchived: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const AdminNotificationSchema = new Schema<IAdminNotification>(
  {
    category: {
      type: String,
      required: true,
      enum: ['PROVIDER', 'CATEGORY', 'SERVICE', 'USER', 'REQUEST', 'PAYMENT', 'PLATFORM'],
    },
    priority: {
      type: String,
      required: true,
      enum: ['CRITICAL', 'HIGH', 'NORMAL', 'INFO'],
      default: 'NORMAL',
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    entityType: { type: String, trim: true, maxlength: 80 },
    entityId: { type: String, trim: true, maxlength: 120 },
    destinationTab: { type: String, trim: true, maxlength: 80 },
    destinationFilter: { type: String, trim: true, maxlength: 80 },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    readBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isArchived: { type: Boolean, default: false },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

AdminNotificationSchema.index({ isArchived: 1, isRead: 1, createdAt: -1 });
AdminNotificationSchema.index({ category: 1, isArchived: 1, createdAt: -1 });

AdminNotificationSchema.post('save', (doc) => {
  emitToAdmins('admin:notification', {
    id: String(doc._id),
    category: doc.category,
    priority: doc.priority,
    title: doc.title,
    description: doc.description,
    destinationTab: doc.destinationTab,
    destinationFilter: doc.destinationFilter,
    entityId: doc.entityId,
    createdAt: doc.createdAt,
  });
});

export const AdminNotificationModel = mongoose.model<IAdminNotification>(
  'AdminNotification',
  AdminNotificationSchema
);

export interface IAdminNotificationPreference extends Document {
  adminId: mongoose.Types.ObjectId;
  enabledCategories: AdminNotificationCategory[];
  highPriorityCategories: AdminNotificationCategory[];
  emailAlertsEnabled: boolean;
  inAppAlertsEnabled: boolean;
  updatedAt: Date;
}

const ALL_CATEGORIES: AdminNotificationCategory[] = [
  'PROVIDER',
  'CATEGORY',
  'SERVICE',
  'USER',
  'REQUEST',
  'PAYMENT',
  'PLATFORM',
];

const AdminNotificationPreferenceSchema = new Schema<IAdminNotificationPreference>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    enabledCategories: {
      type: [String],
      enum: ALL_CATEGORIES,
      default: ALL_CATEGORIES,
    },
    highPriorityCategories: {
      type: [String],
      enum: ALL_CATEGORIES,
      default: ['PROVIDER', 'PAYMENT', 'PLATFORM'],
    },
    emailAlertsEnabled: { type: Boolean, default: false },
    inAppAlertsEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const AdminNotificationPreferenceModel = mongoose.model<IAdminNotificationPreference>(
  'AdminNotificationPreference',
  AdminNotificationPreferenceSchema
);
