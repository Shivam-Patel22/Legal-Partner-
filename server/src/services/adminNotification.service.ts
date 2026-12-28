import {
  AdminNotificationModel,
  AdminNotificationPreferenceModel,
  type AdminNotificationCategory,
  type AdminNotificationPriority,
} from '../models/adminNotification.model.js';
import { UserModel } from '../models/user.model.js';
import { sendBrevoEmail } from './brevoEmail.service.js';

export async function notifyAdmins(params: {
  category: AdminNotificationCategory;
  priority?: AdminNotificationPriority;
  title: string;
  description: string;
  entityType?: string;
  entityId?: string;
  destinationTab?: string;
  destinationFilter?: string;
  metadata?: Record<string, unknown>;
}) {
  const priority = params.priority ?? 'NORMAL';
  const notification = await AdminNotificationModel.create({
    category: params.category,
    priority,
    title: params.title,
    description: params.description,
    entityType: params.entityType,
    entityId: params.entityId,
    destinationTab: params.destinationTab,
    destinationFilter: params.destinationFilter,
    metadata: params.metadata,
  });

  // Best-effort email alert only for CRITICAL/HIGH events to admins who explicitly enabled emailAlertsEnabled
  if (priority === 'CRITICAL' || priority === 'HIGH') {
    try {
      const prefs = await AdminNotificationPreferenceModel.find({
        emailAlertsEnabled: true,
        enabledCategories: params.category,
      })
        .select('adminId')
        .lean();

      if (prefs.length > 0) {
        const adminUsers = await UserModel.find({
          _id: { $in: prefs.map((p) => p.adminId) },
          role: { $in: ['SUPER_ADMIN', 'PLATFORM_ADMIN'] },
          isActive: true,
        })
          .select('email fullName')
          .lean();

        for (const admin of adminUsers) {
          if (!admin.email) continue;
          await sendBrevoEmail({
            to: admin.email,
            subject: `[My Legal Team Admin · ${priority}] ${params.title}`,
            htmlContent: `<p>Hello ${admin.fullName},</p><p><strong>${params.title}</strong></p><p>${params.description}</p>`,
          });
        }
      }
    } catch {
      // Never fail primary workflow on best-effort email alert
    }
  }

  return notification;
}
