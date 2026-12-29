import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { BookingModel } from '../models/booking.model.js';
import { EngagementModel } from '../models/engagement.model.js';
import { ConsultationSessionModel } from '../models/consultationSession.model.js';
import { WorkshopModel, WorkshopRegistrationModel } from '../models/workshop.model.js';
import { CollaborationWorkspaceModel, WorkspaceDocumentModel } from '../models/collaborationWorkspace.model.js';
import { CompanyModel } from '../models/company.model.js';
import { InvoiceModel, PaymentModel } from '../models/billing.model.js';
import { JobApplicationModel } from '../models/recruitment.model.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const documentsRouter = Router();

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const MAX_BYTES = 2 * 1024 * 1024; // 2MB

/** Verify magic bytes for binary document formats to reject spoofed MIME types. */
function matchesFileSignature(mimeType: string, buffer: Buffer): boolean {
  if (mimeType === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/msword') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0 &&
      buffer[4] === 0xa1 &&
      buffer[5] === 0xb1 &&
      buffer[6] === 0x1a &&
      buffer[7] === 0xe1
    );
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  return true;
}

// POST /api/v1/documents - Authenticated secure upload
documentsRouter.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(2).max(160),
      fileName: z.string().trim().min(1).max(200),
      mimeType: z.string().trim(),
      contentBase64: z.string().min(4),
      bookingId: z.string().optional(),
      companyId: z.string().optional(),
      visibility: z
        .enum(['PRIVATE', 'BOOKING_PARTICIPANTS', 'ADMIN_VERIFICATION', 'JOB_RESUME'])
        .default('BOOKING_PARTICIPANTS'),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid document upload payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (!ALLOWED_MIME_TYPES.has(parsed.data.mimeType)) {
      return next(new AppError('Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, TXT, DOC, DOCX.', 400, 'UNSUPPORTED_FILE_TYPE'));
    }
    if (parsed.data.visibility === 'JOB_RESUME' && !ALLOWED_RESUME_MIME_TYPES.has(parsed.data.mimeType)) {
      return next(new AppError('Resumes must be PDF, DOC, or DOCX files.', 400, 'UNSUPPORTED_RESUME_TYPE'));
    }

    const base64Clean = parsed.data.contentBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_BYTES) {
      return next(new AppError('File size must be between 1 byte and 2 MB.', 400, 'FILE_TOO_LARGE'));
    }
    if (!matchesFileSignature(parsed.data.mimeType, buffer)) {
      return next(
        new AppError(
          'Uploaded file content does not match the declared file format.',
          400,
          'INVALID_FILE_CONTENT'
        )
      );
    }

    let bookingObjectId: mongoose.Types.ObjectId | undefined;
    let bookingCompanyId: mongoose.Types.ObjectId | undefined;
    if (parsed.data.bookingId && mongoose.Types.ObjectId.isValid(parsed.data.bookingId)) {
      const booking = await BookingModel.findById(parsed.data.bookingId);
      if (!booking) return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
      const isParticipant =
        String(booking.customerId) === req.user!.id ||
        (req.user!.companyId && String(booking.companyId) === req.user!.companyId);
      if (!isParticipant && req.user!.role !== 'SUPER_ADMIN' && req.user!.role !== 'PLATFORM_ADMIN') {
        return next(new AppError('Access denied to attach document to this booking', 403, 'FORBIDDEN'));
      }
      bookingObjectId = booking._id;
      bookingCompanyId = booking.companyId;
    }

    const isAdmin = req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'PLATFORM_ADMIN';
    const resolvedCompanyId =
      isAdmin && parsed.data.companyId && mongoose.Types.ObjectId.isValid(parsed.data.companyId)
        ? new mongoose.Types.ObjectId(parsed.data.companyId)
        : bookingCompanyId
        ? bookingCompanyId
        : req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)
        ? new mongoose.Types.ObjectId(req.user!.companyId)
        : undefined;

    const safeFileName = parsed.data.fileName.replace(/[\\/\r\n"]/g, '_').slice(0, 200);
    const storageKey = `doc_${crypto.randomUUID()}`;
    const doc = await MarketplaceDocumentModel.create({
      ownerId: new mongoose.Types.ObjectId(req.user!.id),
      companyId: resolvedCompanyId,
      bookingId: bookingObjectId,
      title: parsed.data.title,
      fileName: safeFileName,
      mimeType: parsed.data.mimeType,
      sizeBytes: buffer.length,
      storageKey,
      contentBase64: base64Clean,
      visibility: parsed.data.visibility,
    });

    if (bookingObjectId) {
      await BookingModel.updateOne({ _id: bookingObjectId }, { $addToSet: { documentIds: doc._id } });
    }

    res.status(201).json({
      success: true,
      data: {
        _id: doc._id,
        title: doc.title,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        visibility: doc.visibility,
        bookingId: doc.bookingId,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/documents/my - List authorized documents for current user
documentsRouter.get('/my', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    const bookingIds = await BookingModel.find({
      $or: [
        { customerId: userId },
        ...(req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)
          ? [{ companyId: new mongoose.Types.ObjectId(req.user!.companyId) }]
          : []),
      ],
    }).distinct('_id');

    const docs = await MarketplaceDocumentModel.find({
      $or: [{ ownerId: userId }, { bookingId: { $in: bookingIds } }],
    })
      .select('-contentBase64')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: docs });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/documents/billing/my - Invoices & payment records for current customer or provider
documentsRouter.get('/billing/my', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isProvider = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER'].includes(req.user!.role);
    let companyId = req.user!.companyId;
    if (isProvider && !companyId && mongoose.Types.ObjectId.isValid(req.user!.id)) {
      const comp = await CompanyModel.findOne({ ownerId: req.user!.id }).select('_id').lean();
      if (comp) companyId = String(comp._id);
    }

    const filter =
      isProvider && companyId
        ? { companyId: new mongoose.Types.ObjectId(companyId) }
        : { customerId: new mongoose.Types.ObjectId(req.user!.id) };

    const [invoices, payments] = await Promise.all([
      InvoiceModel.find(filter)
        .populate('bookingId', 'bookingCode status')
        .populate('companyId', 'name slug')
        .sort({ createdAt: -1 })
        .lean(),
      PaymentModel.find(filter).sort({ createdAt: -1 }).lean(),
    ]);

    res.json({ success: true, data: { invoices, payments } });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/documents/:id/download - Strict access-controlled file download
documentsRouter.get('/:id/download', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid document ID', 400, 'INVALID_ID'));
    }

    const doc = await MarketplaceDocumentModel.findById(req.params.id).select('+contentBase64').lean();
    if (!doc) {
      return next(new AppError('Document not found', 404, 'NOT_FOUND'));
    }

    const isOwner = String(doc.ownerId) === req.user!.id;
    const isAdmin = req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'PLATFORM_ADMIN';
    let isBookingParticipant = false;

    if (doc.bookingId) {
      const booking = await BookingModel.findById(doc.bookingId).select('customerId companyId').lean();
      if (booking) {
        isBookingParticipant =
          String(booking.customerId) === req.user!.id ||
          Boolean(req.user!.companyId && String(booking.companyId) === req.user!.companyId);
      }
    }

    // Do not expose confidential customer documents unnecessarily in admin interfaces unless it's verification doc
    const adminAllowed = isAdmin && doc.visibility === 'ADMIN_VERIFICATION';
    let isJobResumeEmployer = false;
    if (!isOwner && doc.visibility === 'JOB_RESUME') {
      const uid = new mongoose.Types.ObjectId(req.user!.id);
      const resumeOr: Record<string, unknown>[] = [{ employerId: uid }];
      if (req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)) {
        resumeOr.push({ organizationId: new mongoose.Types.ObjectId(req.user!.companyId) });
      }
      isJobResumeEmployer = Boolean(
        await JobApplicationModel.exists({ resumeDocumentId: doc._id, $or: resumeOr })
      );
    }
    let isEngagementParticipant = false;
    if (!isOwner && !isBookingParticipant && !adminAllowed && !isJobResumeEmployer && doc.visibility !== 'JOB_RESUME') {
      const uid = new mongoose.Types.ObjectId(req.user!.id);
      const participantOr: Record<string, unknown>[] = [{ customerId: uid }, { providerUserId: uid }];
      if (req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)) {
        participantOr.push({ companyId: new mongoose.Types.ObjectId(req.user!.companyId) });
      }
      isEngagementParticipant = Boolean(
        await EngagementModel.exists({ documentIds: doc._id, $or: participantOr })
      );
      if (!isEngagementParticipant) {
        isEngagementParticipant = Boolean(
          await ConsultationSessionModel.exists({
            documentIds: doc._id,
            $or: [{ customerId: uid }, { providerUserId: uid }],
          })
        );
      }
      if (!isEngagementParticipant) {
        const ws = await WorkshopModel.findOne({ 'resourceDocs.documentId': doc._id })
          .select('_id organizerUserId')
          .lean();
        if (ws) {
          isEngagementParticipant =
            String(ws.organizerUserId) === req.user!.id ||
            Boolean(
              await WorkshopRegistrationModel.exists({
                workshopId: ws._id,
                userId: uid,
                status: { $in: ['REGISTERED', 'ATTENDED'] },
              })
            );
        }
      }
      if (!isEngagementParticipant) {
        const wsDoc = await WorkspaceDocumentModel.findOne({ documentId: doc._id })
          .select('workspaceId uploadedBy allowedMemberUserIds')
          .lean();
        if (wsDoc) {
          const isPermitted =
            String(wsDoc.uploadedBy) === req.user!.id ||
            wsDoc.allowedMemberUserIds.some((id) => String(id) === req.user!.id);
          if (isPermitted) {
            isEngagementParticipant = true;
          } else {
            isEngagementParticipant = Boolean(
              await CollaborationWorkspaceModel.exists({ _id: wsDoc.workspaceId, ownerId: uid })
            );
          }
        }
      }
    }

    if (!isOwner && !isBookingParticipant && !isEngagementParticipant && !adminAllowed && !isJobResumeEmployer) {
      return next(new AppError('Access denied to this document', 403, 'FORBIDDEN'));
    }

    const buffer = Buffer.from(doc.contentBase64, 'base64');
    const safeDownloadName = doc.fileName.replace(/[\\/\r\n"]/g, '_');
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});
