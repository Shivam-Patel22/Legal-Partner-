import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { NotificationModel } from '../models/notification.model.js';
import { DevicePushTokenModel } from '../models/devicePushToken.model.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitToUsers } from '../services/realtime.service.js';
import {
  isValidExpoPushToken,
  revokeAllDevicePushTokens,
  revokeDevicePushToken,
} from '../services/pushNotification.service.js';
import { accountUpdateRateLimiter } from '../utils/rateLimiter.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

// GET /api/v1/notifications - Current user's notifications & unread count
notificationsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return res.json({ success: true, data: { items: [], unreadCount: 0 } });
    }
    const [items, unreadCount] = await Promise.all([
      NotificationModel.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(30).lean(),
      NotificationModel.countDocuments({ userId: req.user!.id, isRead: false }),
    ]);

    res.json({ success: true, data: { items, unreadCount } });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/notifications/device-token - Register/rotate an Expo push token for the authenticated user
notificationsRouter.post('/device-token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rate = accountUpdateRateLimiter.check(`push-reg:${req.user!.id}`, 20, 15 * 60 * 1000);
    if (!rate.allowed) {
      return next(new AppError('Too many push registration attempts. Please try again later.', 429, 'RATE_LIMITED'));
    }

    const parsed = z
      .object({
        token: z.string().trim().min(10).max(256),
        platform: z.enum(['ANDROID', 'IOS']),
        deviceRegistrationId: z.string().trim().max(160).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success || !isValidExpoPushToken(parsed.data.token)) {
      return next(new AppError('Valid Expo push token and platform are required.', 400, 'VALIDATION_ERROR'));
    }
    if (!mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Push registration requires an active persisted account.', 400, 'ACCOUNT_NOT_PERSISTED'));
    }

    const now = new Date();
    const record = await DevicePushTokenModel.findOneAndUpdate(
      { token: parsed.data.token },
      {
        $set: {
          userId: new mongoose.Types.ObjectId(req.user!.id),
          platform: parsed.data.platform,
          deviceRegistrationId: parsed.data.deviceRegistrationId,
          isActive: true,
          lastRegisteredAt: now,
        },
        $unset: { revokedAt: 1 },
      },
      { upsert: true, new: true }
    )
      .select('_id platform isActive lastRegisteredAt')
      .lean();

    res.status(200).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/notifications/device-token - Unregister current device push token (or all user tokens)
notificationsRouter.delete('/device-token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        token: z.string().trim().optional(),
        all: z.boolean().optional(),
      })
      .safeParse(req.body || {});
    if (!parsed.success) {
      return next(new AppError('Invalid device token unregistration request.', 400, 'VALIDATION_ERROR'));
    }

    if (parsed.data.all) {
      await revokeAllDevicePushTokens(req.user!.id);
      return res.json({ success: true, data: { revokedAll: true } });
    }
    if (!parsed.data.token) {
      return next(new AppError('Provide a device push token or set all=true.', 400, 'VALIDATION_ERROR'));
    }
    const count = await revokeDevicePushToken(req.user!.id, parsed.data.token);
    res.json({ success: true, data: { revoked: count > 0 } });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/notifications/:id/read
notificationsRouter.patch('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid notification ID', 400, 'INVALID_ID'));
    }
    const updated = await NotificationModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!updated) return next(new AppError('Notification not found', 404, 'NOT_FOUND'));
    emitToUsers([req.user!.id], 'notification:read', { notificationId: req.params.id });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/notifications/read-all
notificationsRouter.post('/read-all', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cutoff = new Date();
    let unreadCount = 0;
    if (mongoose.Types.ObjectId.isValid(req.user!.id)) {
      await NotificationModel.updateMany(
        { userId: req.user!.id, isRead: false, createdAt: { $lte: cutoff } },
        { isRead: true, readAt: cutoff }
      );
      unreadCount = await NotificationModel.countDocuments({ userId: req.user!.id, isRead: false });
    }
    emitToUsers([req.user!.id], 'notification:read', { all: true, unreadCount });
    res.json({ success: true, data: { updated: true, unreadCount } });
  } catch (err) {
    next(err);
  }
});
