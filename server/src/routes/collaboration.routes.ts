import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import {
  CollaborationWorkspaceModel,
  WorkspaceMemberModel,
  WorkspaceTaskModel,
  WorkspaceDocumentModel,
  WorkspaceActivityModel,
} from '../models/collaborationWorkspace.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ConsultantProfileModel } from '../models/consultant.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const collaborationRouter = Router();

async function assertWorkspaceAccess(workspaceId: string, userId: string, requireAccepted = true) {
  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    throw new AppError('Invalid workspace ID', 400, 'INVALID_ID');
  }
  const workspace = await CollaborationWorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new AppError('Workspace not found', 404, 'NOT_FOUND');
  }
  const isOwner = String(workspace.ownerId) === userId;
  if (isOwner) return { workspace, isOwner: true, member: null };

  const member = await WorkspaceMemberModel.findOne({
    workspaceId: workspace._id,
    userId,
    invitationStatus: requireAccepted ? 'ACCEPTED' : { $in: ['INVITED', 'ACCEPTED'] },
  });
  if (!member) {
    throw new AppError('You do not have access to this workspace', 403, 'FORBIDDEN');
  }
  return { workspace, isOwner: false, member };
}

// ── Workspaces CRUD ───────────────────────────────────────────────────────────
collaborationRouter.post('/workspaces', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(3).max(180),
      businessName: z.string().trim().min(2).max(180),
      description: z.string().trim().min(10).max(3000),
      objective: z.string().trim().min(5).max(1000),
      categories: z.array(z.string().trim().max(100)).max(15).default([]),
      startDate: z.string().optional(),
      targetDate: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid workspace details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const workspaceCode = `TEAM-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const ws = await CollaborationWorkspaceModel.create({
      workspaceCode,
      ownerId: req.user!.id,
      ...parsed.data,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
      targetDate: parsed.data.targetDate ? new Date(parsed.data.targetDate) : undefined,
    });

    await WorkspaceActivityModel.create({
      workspaceId: ws._id,
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      action: 'WORKSPACE_CREATED',
      summary: `Created legal team workspace "${ws.name}" (${workspaceCode}).`,
    });

    res.status(201).json({ success: true, data: ws });
  } catch (err) {
    next(err);
  }
});

collaborationRouter.get('/workspaces', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const memberships = await WorkspaceMemberModel.find({
      userId: req.user!.id,
      invitationStatus: { $in: ['INVITED', 'ACCEPTED'] },
    })
      .select('workspaceId invitationStatus responsibility')
      .lean();

    const memberWsIds = memberships.map((m) => m.workspaceId);
    const workspaces = await CollaborationWorkspaceModel.find({
      $or: [{ ownerId: req.user!.id }, { _id: { $in: memberWsIds } }],
    })
      .sort({ updatedAt: -1 })
      .lean();

    const membershipMap = new Map(memberships.map((m) => [String(m.workspaceId), m]));
    res.json({
      success: true,
      data: workspaces.map((ws) => ({
        ...ws,
        myMembership: membershipMap.get(String(ws._id)) || null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

collaborationRouter.get('/workspaces/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { workspace, isOwner } = await assertWorkspaceAccess(req.params.id, req.user!.id, false);

    const [members, tasks, allDocs, activities] = await Promise.all([
      WorkspaceMemberModel.find({ workspaceId: workspace._id }).sort({ invitedAt: 1 }).lean(),
      WorkspaceTaskModel.find({ workspaceId: workspace._id }).sort({ createdAt: -1 }).lean(),
      WorkspaceDocumentModel.find({ workspaceId: workspace._id })
        .populate('documentId', 'fileName mimeType sizeBytes createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      WorkspaceActivityModel.find({ workspaceId: workspace._id }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    // Strict per-document confidentiality: non-owners only see documents explicitly permitted for them
    const visibleDocs = isOwner
      ? allDocs
      : allDocs.filter(
          (d) =>
            String(d.uploadedBy) === req.user!.id ||
            d.allowedMemberUserIds.some((uid) => String(uid) === req.user!.id)
        );

    const now = Date.now();
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
    const pendingTasks = tasks.filter((t) => ['NOT_STARTED', 'PENDING', 'AWAITING_INFO'].includes(t.status)).length;
    const inProgressTasks = tasks.filter((t) => ['IN_PROGRESS', 'UNDER_REVIEW'].includes(t.status)).length;
    const overdueTasks = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate).getTime() < now && !['COMPLETED', 'CANCELLED'].includes(t.status)
    ).length;

    res.json({
      success: true,
      data: {
        workspace,
        isOwner,
        members,
        tasks,
        documents: visibleDocs,
        activities,
        progress: {
          totalTasks,
          completedTasks,
          pendingTasks,
          inProgressTasks,
          overdueTasks,
          completionPercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── Professional Invitations & Membership ─────────────────────────────────────
collaborationRouter.post('/workspaces/:id/invitations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { workspace, isOwner } = await assertWorkspaceAccess(req.params.id, req.user!.id);
    if (!isOwner) return next(new AppError('Only the workspace owner can invite professionals', 403, 'FORBIDDEN'));

    const schema = z.object({
      companyId: z.string().optional(),
      consultantId: z.string().optional(),
      responsibility: z.string().trim().min(3).max(300),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || (!parsed.data.companyId && !parsed.data.consultantId)) {
      return next(new AppError('Select a verified company or approved consultant to invite', 400, 'VALIDATION_ERROR'));
    }

    let targetUserId = '';
    let professionalName = '';
    let professionalClassification = '';
    let companyId: mongoose.Types.ObjectId | undefined;
    let consultantId: mongoose.Types.ObjectId | undefined;

    if (parsed.data.companyId && mongoose.Types.ObjectId.isValid(parsed.data.companyId)) {
      const comp = await CompanyModel.findById(parsed.data.companyId)
        .select('ownerId name verificationStatus isActive professionalClassification legalEntityType')
        .lean();
      if (!comp || comp.verificationStatus !== 'VERIFIED' || !comp.isActive) {
        return next(new AppError('Only verified active service providers can be invited', 400, 'PROVIDER_NOT_VERIFIED'));
      }
      targetUserId = String(comp.ownerId);
      professionalName = comp.name;
      professionalClassification = comp.professionalClassification || comp.legalEntityType;
      companyId = comp._id as mongoose.Types.ObjectId;
    } else if (parsed.data.consultantId && mongoose.Types.ObjectId.isValid(parsed.data.consultantId)) {
      const cons = await ConsultantProfileModel.findById(parsed.data.consultantId)
        .select('userId name status')
        .lean();
      if (!cons || cons.status !== 'approved') {
        return next(new AppError('Only approved legal consultants can be invited', 400, 'CONSULTANT_NOT_APPROVED'));
      }
      targetUserId = String(cons.userId);
      professionalName = cons.name;
      professionalClassification = 'LEGAL_CONSULTANT';
      consultantId = cons._id as mongoose.Types.ObjectId;
    }

    const member = await WorkspaceMemberModel.findOneAndUpdate(
      { workspaceId: workspace._id, userId: targetUserId },
      {
        $set: {
          companyId,
          consultantId,
          professionalName,
          professionalClassification,
          responsibility: parsed.data.responsibility,
          invitationStatus: 'INVITED',
          invitedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    await NotificationModel.create({
      userId: targetUserId,
      type: 'WORKSPACE_INVITATION',
      title: 'Collaboration Workspace Invitation',
      message: `${req.user!.fullName} invited you to "${workspace.name}" (${workspace.workspaceCode}) for: ${parsed.data.responsibility}.`,
      link: '/workspace',
    });

    await WorkspaceActivityModel.create({
      workspaceId: workspace._id,
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      action: 'MEMBER_INVITED',
      summary: `Invited ${professionalName} (${parsed.data.responsibility}).`,
    });

    res.status(201).json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
});

collaborationRouter.post('/workspaces/:id/invitations/:memberId/respond', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({ decision: z.enum(['ACCEPTED', 'DECLINED']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid decision', 400, 'VALIDATION_ERROR'));

    const member = await WorkspaceMemberModel.findOne({
      _id: req.params.memberId,
      workspaceId: req.params.id,
      userId: req.user!.id,
    });
    if (!member) return next(new AppError('Invitation not found', 404, 'NOT_FOUND'));

    member.invitationStatus = parsed.data.decision;
    member.respondedAt = new Date();
    member.lastActivityAt = new Date();
    await member.save();

    const ws = await CollaborationWorkspaceModel.findById(req.params.id).select('ownerId name').lean();
    if (ws) {
      await NotificationModel.create({
        userId: ws.ownerId,
        type: `WORKSPACE_INVITE_${parsed.data.decision}`,
        title: `Workspace Invitation ${parsed.data.decision}`,
        message: `${member.professionalName} ${parsed.data.decision.toLowerCase()} your invitation to "${ws.name}".`,
        link: '/workspace',
      });
      await WorkspaceActivityModel.create({
        workspaceId: ws._id,
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        action: `INVITATION_${parsed.data.decision}`,
        summary: `${member.professionalName} ${parsed.data.decision.toLowerCase()} the workspace invitation.`,
      });
    }

    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
});

collaborationRouter.delete('/workspaces/:id/members/:memberId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { workspace, isOwner } = await assertWorkspaceAccess(req.params.id, req.user!.id);
    if (!isOwner) return next(new AppError('Only the workspace owner can remove members', 403, 'FORBIDDEN'));

    const member = await WorkspaceMemberModel.findOneAndUpdate(
      { _id: req.params.memberId, workspaceId: workspace._id },
      { $set: { invitationStatus: 'REVOKED' } },
      { new: true }
    );
    if (!member) return next(new AppError('Member not found', 404, 'NOT_FOUND'));

    // Also strip revoked member from all document permissions
    await WorkspaceDocumentModel.updateMany(
      { workspaceId: workspace._id },
      { $pull: { allowedMemberUserIds: member.userId } }
    );

    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
});

// ── Task Management ───────────────────────────────────────────────────────────
collaborationRouter.post('/workspaces/:id/tasks', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { workspace } = await assertWorkspaceAccess(req.params.id, req.user!.id);
    const schema = z.object({
      title: z.string().trim().min(3).max(200),
      description: z.string().trim().max(2000).optional(),
      assignedUserId: z.string().optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
      dueDate: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid task details', 400, 'VALIDATION_ERROR'));

    let assignedName: string | undefined;
    if (parsed.data.assignedUserId && mongoose.Types.ObjectId.isValid(parsed.data.assignedUserId)) {
      const member = await WorkspaceMemberModel.findOne({
        workspaceId: workspace._id,
        userId: parsed.data.assignedUserId,
        invitationStatus: 'ACCEPTED',
      }).lean();
      if (!member) {
        return next(new AppError('Assigned user must be an accepted workspace member', 400, 'INVALID_ASSIGNEE'));
      }
      assignedName = member.professionalName;
    }

    const task = await WorkspaceTaskModel.create({
      workspaceId: workspace._id,
      title: parsed.data.title,
      description: parsed.data.description,
      assignedUserId: parsed.data.assignedUserId || undefined,
      assignedName,
      priority: parsed.data.priority,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined,
      createdBy: req.user!.id,
    });

    await WorkspaceActivityModel.create({
      workspaceId: workspace._id,
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      action: 'TASK_CREATED',
      summary: `Created task "${task.title}"${assignedName ? ` assigned to ${assignedName}` : ''}.`,
    });

    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

collaborationRouter.patch('/workspaces/:id/tasks/:taskId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { workspace, isOwner } = await assertWorkspaceAccess(req.params.id, req.user!.id);
    const task = await WorkspaceTaskModel.findOne({ _id: req.params.taskId, workspaceId: workspace._id });
    if (!task) return next(new AppError('Task not found', 404, 'NOT_FOUND'));

    if (!isOwner && String(task.assignedUserId) !== req.user!.id) {
      return next(new AppError('Only the owner or assigned professional can update this task', 403, 'FORBIDDEN'));
    }

    const schema = z.object({
      status: z.enum(['NOT_STARTED', 'PENDING', 'IN_PROGRESS', 'AWAITING_INFO', 'UNDER_REVIEW', 'COMPLETED', 'CANCELLED']).optional(),
      completionNotes: z.string().trim().max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid task update', 400, 'VALIDATION_ERROR'));

    if (parsed.data.status) task.status = parsed.data.status;
    if (parsed.data.completionNotes !== undefined) task.completionNotes = parsed.data.completionNotes;
    await task.save();

    await WorkspaceMemberModel.updateOne(
      { workspaceId: workspace._id, userId: req.user!.id },
      { $set: { lastActivityAt: new Date() } }
    );

    await WorkspaceActivityModel.create({
      workspaceId: workspace._id,
      actorId: req.user!.id,
      actorName: req.user!.fullName,
      action: 'TASK_UPDATED',
      summary: `Updated task "${task.title}" to ${task.status}.`,
    });

    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

// ── Per-Document Access Permissions ───────────────────────────────────────────
collaborationRouter.post('/workspaces/:id/documents', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { workspace } = await assertWorkspaceAccess(req.params.id, req.user!.id);
    const schema = z.object({
      documentId: z.string().min(1),
      title: z.string().trim().min(2).max(200),
      allowedMemberUserIds: z.array(z.string()).default([]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.documentId)) {
      return next(new AppError('Invalid document payload', 400, 'VALIDATION_ERROR'));
    }

    const doc = await MarketplaceDocumentModel.findById(parsed.data.documentId);
    if (!doc || String(doc.ownerId) !== req.user!.id) {
      return next(new AppError('Document not found or not owned by you', 404, 'NOT_FOUND'));
    }

    const validAllowed = parsed.data.allowedMemberUserIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const entry = await WorkspaceDocumentModel.create({
      workspaceId: workspace._id,
      documentId: doc._id,
      title: parsed.data.title,
      uploadedBy: req.user!.id,
      allowedMemberUserIds: validAllowed,
    });

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
});

collaborationRouter.get('/admin/overview', authenticate, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const workspaces = await CollaborationWorkspaceModel.find()
      .select('workspaceCode name businessName status createdAt')
      .populate('ownerId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: workspaces });
  } catch (err) {
    next(err);
  }
});
