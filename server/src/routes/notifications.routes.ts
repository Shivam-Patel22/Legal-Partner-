import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { NotificationModel } from '../models/notification.model.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitToUsers } from '../services/realtime.service.js';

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
