import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth.middleware.js';
import { ConversationModel } from '../models/conversation.model.js';
import { MessageModel } from '../models/message.model.js';
import { UserModel } from '../models/user.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { encryptString, decryptString } from '../utils/crypto.js';
import { AppError } from '../middleware/errorHandler.js';

export const messageRouter = Router();

function safeObjectId(id?: string): mongoose.Types.ObjectId {
  if (id && mongoose.Types.ObjectId.isValid(id)) {
    return new mongoose.Types.ObjectId(id);
  }
  return new mongoose.Types.ObjectId();
}

function isCommunicationAuthorized(
  senderRole: string,
  senderFirmId: unknown,
  target: { role: string; firmId?: unknown }
): boolean {
  const INTERNAL_ROLES = [
    'SUPER_ADMIN',
    'PLATFORM_ADMIN',
    'RECRUITER',
    'SENIOR_CONSULTANT',
    'CONSULTANT',
    'ACCOUNT_MANAGER',
    'RESEARCH_ANALYST',
    'COMPLIANCE_OFFICER',
  ];

  // Internal team can communicate with any other internal team member
  if (INTERNAL_ROLES.includes(senderRole) && INTERNAL_ROLES.includes(target.role)) {
    return true;
  }

  // Internal team can communicate with FIRM_USER or CANDIDATE
  if (INTERNAL_ROLES.includes(senderRole)) {
    return true;
  }

  // FIRM_USER can communicate with internal team or colleagues within their own firm
  if (senderRole === 'FIRM_USER') {
    if (INTERNAL_ROLES.includes(target.role)) return true;
    if (target.role === 'FIRM_USER' && senderFirmId && String(senderFirmId) === String(target.firmId)) {
      return true;
    }
    return false;
  }

  // CANDIDATE can communicate with internal advisory team
  if (senderRole === 'CANDIDATE') {
    if (INTERNAL_ROLES.includes(target.role)) return true;
    return false;
  }

  // Marketplace CUSTOMER and PROVIDER roles can communicate with each other and internal admins
  const MARKETPLACE_CUSTOMER_ROLES = ['CUSTOMER', 'CANDIDATE'];
  const MARKETPLACE_PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER'];
  if (MARKETPLACE_CUSTOMER_ROLES.includes(senderRole)) {
    return INTERNAL_ROLES.includes(target.role) || MARKETPLACE_PROVIDER_ROLES.includes(target.role);
  }
  if (MARKETPLACE_PROVIDER_ROLES.includes(senderRole)) {
    return INTERNAL_ROLES.includes(target.role) || MARKETPLACE_CUSTOMER_ROLES.includes(target.role) || MARKETPLACE_PROVIDER_ROLES.includes(target.role);
  }

  return false;
}

const createConversationSchema = z.object({
  title: z.string().optional(),
  mandateId: z.string().optional(),
  participantUserIds: z.array(z.string()).optional(),
  initialMessage: z.string().optional(),
});

const addParticipantsSchema = z.object({
  participantUserIds: z.array(z.string()).min(1, 'At least one participant ID is required'),
});

const sendMessageSchema = z.object({
  text: z.string().min(1, 'Message text cannot be empty').max(5000),
});

// GET /api/v1/messages/participants - Query eligible participants for cross-role messaging
messageRouter.get('/participants', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      return res.status(200).json({ success: true, data: [] });
    }

    const currentUserId = req.user!.id;
    const currentUserRole = req.user!.role;
    const { search, role } = req.query as { search?: string; role?: string };

    const filter: Record<string, unknown> = {
      _id: { $ne: new mongoose.Types.ObjectId(currentUserId) },
      isActive: { $ne: false },
      isSuspended: { $ne: true },
    };

    if (role && typeof role === 'string' && role.toUpperCase() !== 'ALL') {
      filter.role = role.toUpperCase();
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim();
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { fullName: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ];
    }

    // Role-based boundary enforcement:
    if (currentUserRole === 'FIRM_USER') {
      const allowedRoles = ['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER', 'SENIOR_CONSULTANT', 'CONSULTANT'];
      const firmFilter: Array<Record<string, unknown>> = [
        { role: { $in: allowedRoles } },
      ];
      if (req.user!.firmId) {
        firmFilter.push({ role: 'FIRM_USER', firmId: req.user!.firmId });
      }
      filter.$and = filter.$and ? [...(filter.$and as Array<unknown>), { $or: firmFilter }] : [{ $or: firmFilter }];
    } else if (currentUserRole === 'CANDIDATE') {
      const allowedRoles = ['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT', 'ACCOUNT_MANAGER'];
      filter.role = { $in: allowedRoles };
    }

    const users = await UserModel.find(filter)
      .select('_id fullName email role department firmId candidateRef')
      .sort({ createdAt: -1, fullName: 1 })
      .limit(200)
      .lean();

    const data = users.map((u) => ({
      id: u._id.toString(),
      name: u.fullName,
      email: u.email,
      role: u.role,
      department: u.department || '',
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/messages/conversations
messageRouter.get('/conversations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      return res.status(200).json({ success: true, data: [] });
    }

    const userId = safeObjectId(req.user!.id);
    const filter = {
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

    const participants: Array<{
      userId: mongoose.Types.ObjectId;
      role: string;
      name: string;
      email: string;
    }> = [
      {
        userId: currentUserId,
        role: req.user!.role,
        name: req.user!.fullName || req.user!.email,
        email: req.user!.email,
      },
    ];

    const targetUserIds: mongoose.Types.ObjectId[] = [];

    if (parsed.participantUserIds && parsed.participantUserIds.length > 0) {
      const uniqueIds = Array.from(new Set(parsed.participantUserIds)).filter((id) => id !== req.user!.id);

      const otherUsers = await UserModel.find({
        _id: { $in: uniqueIds.filter((id) => mongoose.Types.ObjectId.isValid(id)).map((id) => new mongoose.Types.ObjectId(id)) },
        isActive: { $ne: false },
        isSuspended: { $ne: true },
      }).lean();

      if (otherUsers.length !== uniqueIds.length) {
        throw new AppError('One or more selected participants were not found or are inactive', 400, 'INVALID_PARTICIPANT');
      }

      for (const u of otherUsers) {
        if (!isCommunicationAuthorized(req.user!.role, req.user!.firmId, u)) {
          throw new AppError(`Communication with ${u.fullName} (${u.role}) is not permitted under policy`, 403, 'FORBIDDEN_PARTICIPANT');
        }
        participants.push({
          userId: u._id,
          role: u.role,
          name: u.fullName,
          email: u.email,
        });
        targetUserIds.push(u._id);
      }
    }

    // Reuse existing 1-on-1 conversation if one already exists between these 2 users (without mandateId)
    if (targetUserIds.length === 1 && !parsed.mandateId) {
      const otherUserId = targetUserIds[0];
      const existingConv = await ConversationModel.findOne({
        mandateId: { $exists: false },
        participants: {
          $all: [
            { $elemMatch: { userId: currentUserId } },
            { $elemMatch: { userId: otherUserId } },
          ],
          $size: 2,
        },
      });

      if (existingConv) {
        if (parsed.initialMessage && parsed.initialMessage.trim()) {
          const encrypted = encryptString(parsed.initialMessage.trim());
          await MessageModel.create({
            conversationId: existingConv._id,
            senderId: currentUserId,
            senderName: req.user!.fullName || req.user!.email,
            senderRole: req.user!.role,
            encryptedBody: encrypted,
            readBy: [{ userId: currentUserId, readAt: new Date() }],
          });
          existingConv.lastMessageAt = new Date();
          existingConv.lastMessagePreview = parsed.initialMessage.trim().slice(0, 60);
          await existingConv.save();
        }

        return res.status(200).json({
          success: true,
          data: {
            id: existingConv._id.toString(),
            title: existingConv.title,
            mandateId: existingConv.mandateId?.toString(),
            participants: existingConv.participants.map((p) => ({
              userId: p.userId.toString(),
              role: p.role,
              name: p.name,
              email: p.email,
            })),
            lastMessageAt: existingConv.lastMessageAt?.toISOString() || existingConv.createdAt.toISOString(),
            lastMessagePreview: existingConv.lastMessagePreview,
            isEncrypted: existingConv.isEncrypted,
            unreadCount: 0,
            createdAt: existingConv.createdAt,
            isExisting: true,
          },
        });
      }
    }

    // Default title fallback
    let channelTitle = parsed.title?.trim();
    if (!channelTitle) {
      if (participants.length === 2) {
        channelTitle = `Direct: ${participants[1].name}`;
      } else if (participants.length > 2) {
        channelTitle = `Group: ${participants.slice(1, 3).map((p) => p.name.split(' ')[0]).join(', ')}${participants.length > 3 ? ` +${participants.length - 3}` : ''}`;
      } else {
        channelTitle = 'Encrypted Lateral Channel';
      }
    }

    const conv = await ConversationModel.create({
      title: channelTitle,
      mandateId: parsed.mandateId && mongoose.Types.ObjectId.isValid(parsed.mandateId) ? new mongoose.Types.ObjectId(parsed.mandateId) : undefined,
      participants,
      isEncrypted: true,
      lastMessageAt: new Date(),
      lastMessagePreview: parsed.initialMessage ? parsed.initialMessage.slice(0, 60) : 'Channel initialized',
      createdBy: currentUserId,
    });

    if (parsed.initialMessage && parsed.initialMessage.trim()) {
      const encrypted = encryptString(parsed.initialMessage.trim());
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

// POST /api/v1/messages/conversations/:id/participants - Add participants to conversation
messageRouter.post('/conversations/:id/participants', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Conversation not found', 404);
    }
    const parsed = addParticipantsSchema.parse(req.body);

    const conv = await ConversationModel.findById(id);
    if (!conv) {
      throw new AppError('Conversation not found', 404);
    }

    const currentUserId = req.user!.id;
    const isMember = conv.participants.some((p) => p.userId.toString() === currentUserId);
    if (!isMember) {
      throw new AppError('Unauthorized: Only current participants can add members', 403);
    }

    const existingUserIds = new Set(conv.participants.map((p) => p.userId.toString()));
    const newTargetIds = parsed.participantUserIds.filter((pid) => !existingUserIds.has(pid) && mongoose.Types.ObjectId.isValid(pid));

    if (newTargetIds.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'All specified participants are already in the conversation',
        data: {
          id: conv._id.toString(),
          title: conv.title,
          participants: conv.participants.map((p) => ({
            userId: p.userId.toString(),
            role: p.role,
            name: p.name,
            email: p.email,
          })),
        },
      });
    }

    const usersToAdd = await UserModel.find({
      _id: { $in: newTargetIds.map((tid) => new mongoose.Types.ObjectId(tid)) },
      isActive: { $ne: false },
      isSuspended: { $ne: true },
    }).lean();

    for (const u of usersToAdd) {
      if (!isCommunicationAuthorized(req.user!.role, req.user!.firmId, u)) {
        throw new AppError(`Cannot add ${u.fullName} (${u.role}): cross-role communication restricted`, 403);
      }
      conv.participants.push({
        userId: u._id,
        role: u.role,
        name: u.fullName,
        email: u.email,
      });
    }

    await conv.save();

    await AuditLogModel.createAuditEntry({
      userId: req.user!.id,
      userEmail: req.user!.email,
      userRole: req.user!.role,
      action: 'CONVERSATION_PARTICIPANTS_ADDED',
      resource: 'CONVERSATION',
      resourceId: conv._id.toString(),
      details: { addedCount: usersToAdd.length, totalParticipants: conv.participants.length },
      status: 'SUCCESS',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({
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

    const conv = await ConversationModel.findById(id).lean();
    if (!conv) {
      throw new AppError('Conversation not found', 404);
    }

    const isMember = conv.participants.some((p) => p.userId.toString() === req.user!.id);
    if (!isMember) {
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

    const conv = await ConversationModel.findById(id);
    if (!conv) {
      throw new AppError('Conversation not found', 404);
    }

    const isMember = conv.participants.some((p) => p.userId.toString() === req.user!.id);
    if (!isMember) {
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

    // Notify other conversation participants asynchronously
    const recipientNotifs = conv.participants
      .filter((p) => p.userId.toString() !== req.user!.id && mongoose.Types.ObjectId.isValid(p.userId))
      .map((p) => ({
        userId: p.userId,
        type: 'NEW_MESSAGE',
        title: `New Message: ${conv.title}`,
        message: `${req.user!.fullName || req.user!.email}: ${parsed.text.slice(0, 120)}`,
        link: '/workspace?tab=messages',
        metadata: { conversationId: conv._id, messageId: message._id },
      }));
    if (recipientNotifs.length > 0) {
      void NotificationModel.insertMany(recipientNotifs).catch(() => {});
    }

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
