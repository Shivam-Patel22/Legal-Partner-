import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth.middleware.js';
import { ConversationModel } from '../models/conversation.model.js';
import { MessageModel } from '../models/message.model.js';
import { UserModel } from '../models/user.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { encryptString, decryptString } from '../utils/crypto.js';
import { AppError } from '../middleware/errorHandler.js';

export const messageRouter = Router();

function safeObjectId(id?: string): mongoose.Types.ObjectId {
  if (id && mongoose.Types.ObjectId.isValid(id)) {
    return new mongoose.Types.ObjectId(id);
  }
  return new mongoose.Types.ObjectId();
}

const createConversationSchema = z.object({
  title: z.string().min(2, 'Conversation title must be at least 2 characters'),
  mandateId: z.string().optional(),
  participantUserIds: z.array(z.string()).optional(),
  initialMessage: z.string().optional(),
});

const sendMessageSchema = z.object({
  text: z.string().min(1, 'Message text cannot be empty').max(5000),
});

// GET /api/v1/messages/conversations
messageRouter.get('/conversations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      return res.status(200).json({ success: true, data: [] });
    }

    const userId = safeObjectId(req.user!.id);
    const isAdmin = ['PLATFORM_ADMIN', 'SUPER_ADMIN'].includes(req.user!.role);

    const filter = isAdmin
      ? {}
      : {
          $or: [
            { 'participants.userId': userId },
            { createdBy: userId },
          ],
        };

    const conversations = await ConversationModel.find(filter)
      .sort({ lastMessageAt: -1 })
      .lean();

    const data = await Promise.all(
      conversations.map(async (conv) => {
        // Count unread messages for this user
        const unreadCount = await MessageModel.countDocuments({
          conversationId: conv._id,
          senderId: { $ne: userId },
          'readBy.userId': { $ne: userId },
        });

        return {
          id: conv._id.toString(),
          title: conv.title,
          mandateId: conv.mandateId?.toString(),
          participants: conv.participants.map((p) => ({
            userId: p.userId.toString(),
            role: p.role,
            name: p.name,
            email: p.email,
          })),
          lastMessageAt: conv.lastMessageAt ? conv.lastMessageAt.toISOString() : conv.createdAt.toISOString(),
          lastMessagePreview: conv.lastMessagePreview || 'Encrypted lateral conversation',
          isEncrypted: conv.isEncrypted,
          unreadCount,
          createdAt: conv.createdAt,
        };
      })
    );

    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/messages/conversations
messageRouter.post('/conversations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createConversationSchema.parse(req.body);
    const currentUserId = safeObjectId(req.user!.id);

    const participants = [
      {
        userId: currentUserId,
        role: req.user!.role,
        name: req.user!.fullName || req.user!.email,
        email: req.user!.email,
      },
    ];

    if (parsed.participantUserIds && parsed.participantUserIds.length > 0) {
      const otherUsers = await UserModel.find({
        _id: { $in: parsed.participantUserIds.map((id) => new mongoose.Types.ObjectId(id)) },
      }).lean();

      for (const u of otherUsers) {
        if (u._id.toString() !== req.user!.id) {
          participants.push({
            userId: u._id,
            role: u.role,
            name: u.fullName,
            email: u.email,
          });
        }
      }
    }

    const conv = await ConversationModel.create({
      title: parsed.title.trim(),
      mandateId: parsed.mandateId && mongoose.Types.ObjectId.isValid(parsed.mandateId) ? new mongoose.Types.ObjectId(parsed.mandateId) : undefined,
      participants,
      isEncrypted: true,
      lastMessageAt: new Date(),
      lastMessagePreview: parsed.initialMessage ? parsed.initialMessage.slice(0, 60) : 'Channel initialized',
      createdBy: currentUserId,
    });

    if (parsed.initialMessage) {
      const encrypted = encryptString(parsed.initialMessage);
      await MessageModel.create({
        conversationId: conv._id,
        senderId: currentUserId,
        senderName: req.user!.fullName || req.user!.email,
        senderRole: req.user!.role,
        encryptedBody: encrypted,
        readBy: [{ userId: currentUserId, readAt: new Date() }],
      });
    }

    await AuditLogModel.createAuditEntry({
      userId: req.user!.id,
      userEmail: req.user!.email,
      userRole: req.user!.role,
      action: 'CONVERSATION_CREATED',
      resource: 'CONVERSATION',
      resourceId: conv._id.toString(),
      details: { title: conv.title, participantsCount: participants.length },
      status: 'SUCCESS',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(201).json({
      success: true,
      data: {
        id: conv._id.toString(),
        title: conv.title,
        mandateId: conv.mandateId?.toString(),
        participants: conv.participants.map((p) => ({
          userId: p.userId.toString(),
          role: p.role,
          name: p.name,
          email: p.email,
        })),
        lastMessageAt: conv.lastMessageAt?.toISOString(),
        lastMessagePreview: conv.lastMessagePreview,
        isEncrypted: conv.isEncrypted,
        unreadCount: 0,
        createdAt: conv.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/messages/conversations/:id/messages
messageRouter.get('/conversations/:id/messages', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Conversation not found', 404);
    }
    const userId = safeObjectId(req.user!.id);
    const isAdmin = ['PLATFORM_ADMIN', 'SUPER_ADMIN'].includes(req.user!.role);

    const conv = await ConversationModel.findById(id).lean();
    if (!conv) {
      throw new AppError('Conversation not found', 404);
    }

    const isMember = conv.participants.some((p) => p.userId.toString() === req.user!.id);
    if (!isAdmin && !isMember) {
      throw new AppError('Unauthorized: Not a participant in this encrypted channel', 403);
    }

    const rawMessages = await MessageModel.find({
      conversationId: new mongoose.Types.ObjectId(id),
    })
      .sort({ createdAt: 1 })
      .lean();

    // Mark unread messages as read
    await MessageModel.updateMany(
      {
        conversationId: new mongoose.Types.ObjectId(id),
        'readBy.userId': { $ne: userId },
      },
      {
        $push: {
          readBy: {
            userId,
            readAt: new Date(),
          },
        },
      }
    );

    const messages = rawMessages.map((msg) => {
      let plaintext = '[Encrypted Message]';
      try {
        plaintext = decryptString(msg.encryptedBody);
      } catch {
        plaintext = '[Decryption failed: key mismatch]';
      }

      return {
        id: msg._id.toString(),
        senderId: msg.senderId.toString(),
        senderName: msg.senderName,
        senderRole: msg.senderRole,
        text: plaintext,
        createdAt: msg.createdAt.toISOString(),
        isOwnMessage: msg.senderId.toString() === req.user!.id,
      };
    });

    return res.status(200).json({ success: true, data: messages });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/messages/conversations/:id/messages
messageRouter.post('/conversations/:id/messages', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Conversation not found', 404);
    }
    const parsed = sendMessageSchema.parse(req.body);
    const userId = safeObjectId(req.user!.id);
    const isAdmin = ['PLATFORM_ADMIN', 'SUPER_ADMIN'].includes(req.user!.role);

    const conv = await ConversationModel.findById(id);
    if (!conv) {
      throw new AppError('Conversation not found', 404);
    }

    const isMember = conv.participants.some((p) => p.userId.toString() === req.user!.id);
    if (!isAdmin && !isMember) {
      throw new AppError('Unauthorized: Not a participant in this channel', 403);
    }

    const encrypted = encryptString(parsed.text);

    const message = await MessageModel.create({
      conversationId: conv._id,
      senderId: userId,
      senderName: req.user!.fullName || req.user!.email,
      senderRole: req.user!.role,
      encryptedBody: encrypted,
      readBy: [{ userId, readAt: new Date() }],
    });

    conv.lastMessageAt = new Date();
    conv.lastMessagePreview = parsed.text.slice(0, 60);
    await conv.save();

    return res.status(201).json({
      success: true,
      data: {
        id: message._id.toString(),
        senderId: message.senderId.toString(),
        senderName: message.senderName,
        senderRole: message.senderRole,
        text: parsed.text,
        createdAt: message.createdAt.toISOString(),
        isOwnMessage: true,
      },
    });
  } catch (err) {
    next(err);
  }
});
