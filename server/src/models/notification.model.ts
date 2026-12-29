import mongoose, { Schema, Document } from 'mongoose';
import { emitToUsers, emitToAdmins } from '../services/realtime.service.js';
import { dispatchPushToUser } from '../services/pushNotification.service.js';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  readAt?: Date;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    link: { type: String, trim: true },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

function mapNotificationTypeToEvent(type: string): string {
  const t = type.toUpperCase();
  if (t.includes('BOOKING')) return 'booking:updated';
  if (t.includes('QUOTATION') || t.includes('QUOTE')) return 'quotation:updated';
  if (t.includes('INVOICE')) return 'invoice:updated';
  if (t.includes('PAYMENT')) return 'payment:updated';
  if (t.includes('DOCUMENT')) return 'document:uploaded';
  if (t.includes('MESSAGE')) return 'message:new';
  if (t.includes('PROVIDER') || t.includes('COMPANY')) return 'provider:updated';
  if (t.includes('CATEGORY')) return 'category:updated';
  if (t.includes('SERVICE')) return 'service:updated';
  return 'notification:new';
}

// ponytail: central post-save hook ensures every persisted Notification fans out to authorized SSE rooms automatically
NotificationSchema.post('save', (doc) => {
  const event = mapNotificationTypeToEvent(doc.type || '');
  const payload = {
    notificationId: String(doc._id),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    link: doc.link,
  };
  emitToUsers([String(doc.userId)], event, payload);
  emitToAdmins(event, payload);
  // Fail-closed behind FEATURE_NATIVE_PUSH_NOTIFICATIONS (defaults OFF in production)
  void dispatchPushToUser(String(doc.userId), { id: String(doc._id), type: doc.type || '' }).catch(() => {});
});

export const NotificationModel = mongoose.model<INotification>(
  'Notification',
  NotificationSchema
);
