import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  AdminNotificationModel,
  AdminNotificationPreferenceModel,
} from '../models/adminNotification.model.js';
import { UserModel } from '../models/user.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ServiceCategoryModel } from '../models/serviceCategory.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { BookingModel } from '../models/booking.model.js';
import { PaymentModel } from '../models/billing.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  buildDocumentsZipBuffer,
  buildExportBuffer,
  type ExportColumn,
  type ExportFormat,
} from '../services/adminExport.service.js';

export const adminControlCenterRouter = Router();

// ── 1. Admin-Only Notification Center ─────────────────────────────────────────
adminControlCenterRouter.get(
  '/notifications',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
      const isReadParam = typeof req.query.isRead === 'string' ? req.query.isRead : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

      const filter: Record<string, unknown> = { isArchived: false };
      if (category && category !== 'ALL') filter.category = category;
      if (priority && priority !== 'ALL') filter.priority = priority;
      if (isReadParam === 'true') filter.isRead = true;
      if (isReadParam === 'false') filter.isRead = false;
      if (q) {
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ title: regex }, { description: regex }, { entityId: regex }];
      }

      const [items, total, unreadCount] = await Promise.all([
        AdminNotificationModel.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        AdminNotificationModel.countDocuments(filter),
        AdminNotificationModel.countDocuments({ isArchived: false, isRead: false }),
      ]);

      res.json({
        success: true,
        data: { items, total, unreadCount, page, limit },
      });
    } catch (err) {
      next(err);
    }
  }
);

adminControlCenterRouter.patch(
  '/notifications/:id/read',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid notification ID', 400, 'INVALID_ID'));
      }
      const isRead = typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;
      const updated = await AdminNotificationModel.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            isRead,
            readAt: isRead ? new Date() : undefined,
            readBy: isRead ? req.user!.id : undefined,
          },
        },
        { new: true }
      ).lean();
      if (!updated) {
        return next(new AppError('Notification not found', 404, 'NOT_FOUND'));
      }
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminControlCenterRouter.post(
  '/notifications/read-all',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await AdminNotificationModel.updateMany(
        { isArchived: false, isRead: false },
        { $set: { isRead: true, readAt: new Date(), readBy: req.user!.id } }
      );
      res.json({ success: true, data: { updatedCount: result.modifiedCount } });
    } catch (err) {
      next(err);
    }
  }
);

adminControlCenterRouter.delete(
  '/notifications/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid notification ID', 400, 'INVALID_ID'));
      }
      const archived = await AdminNotificationModel.findByIdAndUpdate(
        req.params.id,
        { $set: { isArchived: true } },
        { new: true }
      ).lean();
      if (!archived) {
        return next(new AppError('Notification not found', 404, 'NOT_FOUND'));
      }
      res.json({ success: true, data: archived });
    } catch (err) {
      next(err);
    }
  }
);

adminControlCenterRouter.get(
  '/notifications/preferences',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let prefs = (await AdminNotificationPreferenceModel.findOne({ adminId: req.user!.id }).lean()) as Record<string, unknown> | null;
      if (!prefs) {
        prefs = (await AdminNotificationPreferenceModel.create({ adminId: req.user!.id })).toObject() as unknown as Record<string, unknown>;
      }
      res.json({ success: true, data: prefs });
    } catch (err) {
      next(err);
    }
  }
);

adminControlCenterRouter.put(
  '/notifications/preferences',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cats = z.array(
        z.enum(['PROVIDER', 'CATEGORY', 'SERVICE', 'USER', 'REQUEST', 'PAYMENT', 'PLATFORM'])
      );
      const schema = z.object({
        enabledCategories: cats.optional(),
        highPriorityCategories: cats.optional(),
        emailAlertsEnabled: z.boolean().optional(),
        inAppAlertsEnabled: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid notification preferences', 400, 'VALIDATION_ERROR'));
      }

      const prefs = await AdminNotificationPreferenceModel.findOneAndUpdate(
        { adminId: req.user!.id },
        { $set: { ...parsed.data, adminId: req.user!.id } },
        { upsert: true, new: true }
      ).lean();

      res.json({ success: true, data: prefs });
    } catch (err) {
      next(err);
    }
  }
);

// ── 2. Bulk Approvals, Rejections & Change Requests ───────────────────────────
adminControlCenterRouter.post(
  '/approvals/bulk',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        kind: z.enum(['provider', 'category', 'service']),
        action: z.enum(['APPROVE', 'REJECT', 'REQUEST_CHANGES']),
        ids: z.array(z.string()).min(1).max(100),
        reason: z.string().trim().max(1000).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid bulk approval payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { kind, action, ids, reason } = parsed.data;
      if ((action === 'REJECT' || action === 'REQUEST_CHANGES') && (!reason || reason.length < 5)) {
        return next(
          new AppError(
            'A clear explanation (min 5 characters) is required when rejecting or requesting changes',
            400,
            'REASON_REQUIRED'
          )
        );
      }

      const succeeded: Array<{ id: string; name: string }> = [];
      const failed: Array<{ id: string; reason: string }> = [];

      for (const id of ids) {
        if (!mongoose.Types.ObjectId.isValid(id)) {
          failed.push({ id, reason: 'Invalid record ID' });
          continue;
        }

        if (kind === 'provider') {
          const company = await CompanyModel.findById(id);
          if (!company) {
            failed.push({ id, reason: 'Provider not found' });
            continue;
          }
          if (!['SUBMITTED', 'UNDER_REVIEW'].includes(company.verificationStatus)) {
            failed.push({
              id,
              reason: `Provider "${company.name}" is in ${company.verificationStatus} status and not eligible.`,
            });
            continue;
          }

          const prevStatus = company.verificationStatus;
          company.verificationStatus =
            action === 'APPROVE' ? 'VERIFIED' : action === 'REJECT' ? 'REJECTED' : 'DRAFT';
          if (action === 'APPROVE') {
            company.isActive = true;
            company.verifiedBy = new mongoose.Types.ObjectId(req.user!.id);
            company.verifiedAt = new Date();
          } else {
            company.verificationNotes = reason;
          }
          await company.save();

          await NotificationModel.create({
            userId: company.ownerId,
            type:
              action === 'APPROVE'
                ? 'PROVIDER_APPROVED'
                : action === 'REJECT'
                ? 'PROVIDER_REJECTED'
                : 'PROVIDER_CHANGES_REQUESTED',
            title:
              action === 'APPROVE'
                ? 'Provider Profile Verified'
                : action === 'REJECT'
                ? 'Provider Application Rejected'
                : 'Changes Requested on Provider Profile',
            message:
              action === 'APPROVE'
                ? `${company.name} is now verified and active.`
                : `Admin feedback for ${company.name}: ${reason}`,
            link: '/workspace?tab=company',
          });

          await AuditLogModel.createAuditEntry({
            userId: req.user!.id,
            userEmail: req.user!.email,
            userRole: req.user!.role,
            action: `BULK_PROVIDER_${action}`,
            resource: 'Company',
            resourceId: String(company._id),
            details: { previousStatus: prevStatus, newStatus: company.verificationStatus, reason },
          });

          succeeded.push({ id, name: company.name });
        } else if (kind === 'category') {
          if (action === 'REQUEST_CHANGES') {
            failed.push({ id, reason: 'Request Changes is not supported for categories.' });
            continue;
          }
          const cat = await ServiceCategoryModel.findById(id);
          if (!cat) {
            failed.push({ id, reason: 'Category not found' });
            continue;
          }
          if (cat.approvalStatus !== 'PENDING') {
            failed.push({
              id,
              reason: `Category "${cat.name}" is ${cat.approvalStatus} and not pending approval.`,
            });
            continue;
          }

          const prevStatus = cat.approvalStatus;
          cat.approvalStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
          cat.isActive = action === 'APPROVE';
          if (action === 'REJECT') cat.rejectionReason = reason;
          await cat.save();

          await AuditLogModel.createAuditEntry({
            userId: req.user!.id,
            userEmail: req.user!.email,
            userRole: req.user!.role,
            action: `BULK_CATEGORY_${action}`,
            resource: 'ServiceCategory',
            resourceId: String(cat._id),
            details: { previousStatus: prevStatus, newStatus: cat.approvalStatus, reason },
          });

          succeeded.push({ id, name: cat.name });
        } else {
          const svc = await ServiceListingModel.findById(id);
          if (!svc) {
            failed.push({ id, reason: 'Service not found' });
            continue;
          }
          if (svc.status !== 'PENDING_APPROVAL') {
            failed.push({
              id,
              reason: `Service "${svc.title}" is in ${svc.status} status and not pending approval.`,
            });
            continue;
          }

          const prevStatus = svc.status;
          svc.status = action === 'APPROVE' ? 'ACTIVE' : action === 'REJECT' ? 'REJECTED' : 'DRAFT';
          if (reason) svc.rejectionReason = reason;
          await svc.save();

          const comp = await CompanyModel.findById(svc.companyId).select('ownerId').lean();
          if (comp?.ownerId) {
            await NotificationModel.create({
              userId: comp.ownerId,
              type:
                action === 'APPROVE'
                  ? 'SERVICE_APPROVED'
                  : action === 'REJECT'
                  ? 'SERVICE_REJECTED'
                  : 'SERVICE_CHANGES_REQUESTED',
              title:
                action === 'APPROVE'
                  ? 'Service Published'
                  : action === 'REJECT'
                  ? 'Service Rejected'
                  : 'Service Changes Requested',
              message:
                action === 'APPROVE'
                  ? `"${svc.title}" is now live.`
                  : `"${svc.title}": ${reason}`,
              link: '/workspace?tab=services',
            });
          }

          await AuditLogModel.createAuditEntry({
            userId: req.user!.id,
            userEmail: req.user!.email,
            userRole: req.user!.role,
            action: `BULK_SERVICE_${action}`,
            resource: 'ServiceListing',
            resourceId: String(svc._id),
            details: { previousStatus: prevStatus, newStatus: svc.status, reason },
          });

          succeeded.push({ id, name: svc.title });
        }
      }

      res.json({ success: true, data: { succeeded, failed } });
    } catch (err) {
      next(err);
    }
  }
);

// ── 3. Authorized Data Exports (CSV / XLSX / PDF) ─────────────────────────────
adminControlCenterRouter.post(
  '/exports',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        dataset: z.enum([
          'users',
          'providers',
          'categories',
          'services',
          'requests',
          'payments',
          'notifications',
        ]),
        format: z.enum(['csv', 'xlsx', 'pdf']).default('csv'),
        selectedIds: z.array(z.string()).max(1000).optional(),
        filters: z
          .object({
            status: z.string().optional(),
            role: z.string().optional(),
            dateFrom: z.string().optional(),
            dateTo: z.string().optional(),
          })
          .optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid export request', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const { dataset, format, selectedIds, filters } = parsed.data;
      const validIds = (selectedIds ?? []).filter((id) => mongoose.Types.ObjectId.isValid(id));
      const baseMatch: Record<string, unknown> = {};
      if (validIds.length > 0) {
        baseMatch._id = { $in: validIds.map((id) => new mongoose.Types.ObjectId(id)) };
      }
      if (filters?.dateFrom || filters?.dateTo) {
        const createdAt: Record<string, Date> = {};
        if (filters.dateFrom) createdAt.$gte = new Date(filters.dateFrom);
        if (filters.dateTo) createdAt.$lte = new Date(filters.dateTo);
        baseMatch.createdAt = createdAt;
      }

      let title = 'Legal Partner Export';
      let columns: ExportColumn[] = [];
      let rows: Record<string, unknown>[] = [];

      if (dataset === 'users') {
        title = 'Users Export';
        if (filters?.role && filters.role !== 'ALL') baseMatch.role = filters.role;
        const docs = await UserModel.find(baseMatch)
          .select('fullName email role isActive isSuspended createdAt')
          .sort({ createdAt: -1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'fullName', header: 'Full Name' },
          { key: 'email', header: 'Email' },
          { key: 'role', header: 'Role' },
          { key: 'status', header: 'Account Status' },
          { key: 'createdAt', header: 'Registered Date' },
        ];
        rows = docs.map((u) => ({
          fullName: u.fullName,
          email: u.email,
          role: u.role,
          status: u.isSuspended ? 'Suspended' : u.isActive ? 'Active' : 'Inactive',
          createdAt: new Date(u.createdAt).toISOString().slice(0, 10),
        }));
      } else if (dataset === 'providers') {
        title = 'Service Providers Export';
        if (filters?.status && filters.status !== 'ALL') {
          baseMatch.verificationStatus =
            filters.status === 'PENDING' ? { $in: ['SUBMITTED', 'UNDER_REVIEW'] } : filters.status;
        }
        const docs = await CompanyModel.find(baseMatch)
          .select('name legalEntityType headquarters verificationStatus isActive createdAt')
          .sort({ createdAt: -1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'name', header: 'Provider Name' },
          { key: 'legalEntityType', header: 'Entity Type' },
          { key: 'headquarters', header: 'Headquarters' },
          { key: 'verificationStatus', header: 'Verification Status' },
          { key: 'createdAt', header: 'Submitted Date' },
        ];
        rows = docs.map((c) => ({
          name: c.name,
          legalEntityType: c.legalEntityType,
          headquarters: c.headquarters,
          verificationStatus: c.verificationStatus,
          createdAt: new Date(c.createdAt).toISOString().slice(0, 10),
        }));
      } else if (dataset === 'categories') {
        title = 'Categories Export';
        if (filters?.status && filters.status !== 'ALL') baseMatch.approvalStatus = filters.status;
        const docs = await ServiceCategoryModel.find(baseMatch)
          .select('name slug approvalStatus isActive createdAt')
          .sort({ name: 1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'name', header: 'Category Name' },
          { key: 'slug', header: 'Slug' },
          { key: 'approvalStatus', header: 'Approval Status' },
          { key: 'isActive', header: 'Active' },
          { key: 'createdAt', header: 'Created Date' },
        ];
        rows = docs.map((c) => ({
          name: c.name,
          slug: c.slug,
          approvalStatus: c.approvalStatus || 'APPROVED',
          isActive: c.isActive ? 'Yes' : 'No',
          createdAt: new Date(c.createdAt).toISOString().slice(0, 10),
        }));
      } else if (dataset === 'services') {
        title = 'Services Export';
        if (filters?.status && filters.status !== 'ALL') baseMatch.status = filters.status;
        const docs = await ServiceListingModel.find(baseMatch)
          .populate('companyId', 'name')
          .populate('categoryId', 'name')
          .select('title pricingModel price currency status createdAt')
          .sort({ createdAt: -1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'title', header: 'Service Title' },
          { key: 'provider', header: 'Provider' },
          { key: 'category', header: 'Category' },
          { key: 'price', header: 'Price' },
          { key: 'status', header: 'Status' },
        ];
        rows = docs.map((s) => ({
          title: s.title,
          provider: (s.companyId as unknown as { name?: string })?.name || '—',
          category: (s.categoryId as unknown as { name?: string })?.name || '—',
          price: s.price !== undefined ? `${s.currency} ${s.price}` : s.pricingModel,
          status: s.status,
        }));
      } else if (dataset === 'requests') {
        title = 'Service Requests Export';
        if (filters?.status && filters.status !== 'ALL') baseMatch.status = filters.status;
        const docs = await BookingModel.find(baseMatch)
          .populate('customerId', 'fullName')
          .populate('companyId', 'name')
          .populate('serviceId', 'title')
          .select('bookingCode status agreedPrice currency createdAt')
          .sort({ createdAt: -1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'bookingCode', header: 'Booking Code' },
          { key: 'client', header: 'Client' },
          { key: 'provider', header: 'Provider' },
          { key: 'service', header: 'Service' },
          { key: 'status', header: 'Status' },
          { key: 'createdAt', header: 'Created Date' },
        ];
        rows = docs.map((b) => ({
          bookingCode: b.bookingCode,
          client: (b.customerId as unknown as { fullName?: string })?.fullName || '—',
          provider: (b.companyId as unknown as { name?: string })?.name || '—',
          service: (b.serviceId as unknown as { title?: string })?.title || '—',
          status: b.status,
          createdAt: new Date(b.createdAt).toISOString().slice(0, 10),
        }));
      } else if (dataset === 'payments') {
        title = 'Payments Export';
        if (filters?.status && filters.status !== 'ALL') baseMatch.status = filters.status;
        const docs = await PaymentModel.find(baseMatch)
          .select('amount currency status paymentMethod gateway receiptNumber createdAt')
          .sort({ createdAt: -1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'receiptNumber', header: 'Receipt No' },
          { key: 'amount', header: 'Amount' },
          { key: 'currency', header: 'Currency' },
          { key: 'status', header: 'Status' },
          { key: 'gateway', header: 'Gateway' },
          { key: 'createdAt', header: 'Date' },
        ];
        rows = docs.map((p) => ({
          receiptNumber: p.receiptNumber || '—',
          amount: p.amount,
          currency: p.currency,
          status: p.status,
          gateway: p.gateway,
          createdAt: new Date(p.createdAt).toISOString().slice(0, 10),
        }));
      } else {
        title = 'Admin Notifications Export';
        const docs = await AdminNotificationModel.find({ isArchived: false, ...baseMatch })
          .sort({ createdAt: -1 })
          .limit(2000)
          .lean();
        columns = [
          { key: 'category', header: 'Category' },
          { key: 'priority', header: 'Priority' },
          { key: 'title', header: 'Title' },
          { key: 'isRead', header: 'Read' },
          { key: 'createdAt', header: 'Date' },
        ];
        rows = docs.map((n) => ({
          category: n.category,
          priority: n.priority,
          title: n.title,
          isRead: n.isRead ? 'Yes' : 'No',
          createdAt: new Date(n.createdAt).toISOString().slice(0, 10),
        }));
      }

      const { buffer, contentType, extension } = buildExportBuffer({
        title,
        format: format as ExportFormat,
        columns,
        rows,
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'ADMIN_DATA_EXPORTED',
        resource: dataset,
        details: { format, rowCount: rows.length, selectedOnly: validIds.length > 0 },
      });

      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${dataset}_${dateStr}.${extension}"`);
      res.send(buffer);
    } catch (err) {
      next(err);
    }
  }
);

// ── 4. Bulk Authorized Verification Document ZIP Download ─────────────────────
adminControlCenterRouter.post(
  '/documents/download-zip',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({ documentIds: z.array(z.string()).min(1).max(50) });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Provide 1 to 50 document IDs', 400, 'VALIDATION_ERROR'));
      }
      const validIds = parsed.data.documentIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
      if (validIds.length === 0) {
        return next(new AppError('No valid document IDs provided', 400, 'INVALID_ID'));
      }

      // Enforce visibility: admins may only bulk-download ADMIN_VERIFICATION documents
      const docs = await MarketplaceDocumentModel.find({
        _id: { $in: validIds },
        visibility: 'ADMIN_VERIFICATION',
      })
        .select('fileName contentBase64')
        .lean();

      if (docs.length === 0) {
        return next(
          new AppError(
            'No authorized verification documents found for the requested IDs',
            404,
            'NO_AUTHORIZED_DOCUMENTS'
          )
        );
      }

      const zipBuffer = await buildDocumentsZipBuffer(
        docs.map((d) => ({ fileName: d.fileName, contentBase64: d.contentBase64, folder: 'verification' }))
      );

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'ADMIN_BULK_DOCUMENT_DOWNLOAD',
        resource: 'MarketplaceDocument',
        details: { documentCount: docs.length },
      });

      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="verification_documents_${dateStr}.zip"`);
      res.send(zipBuffer);
    } catch (err) {
      next(err);
    }
  }
);

// ── 5. Global Admin Search ────────────────────────────────────────────────────
adminControlCenterRouter.get(
  '/search',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (q.length < 2) {
        return res.json({
          success: true,
          data: { users: [], providers: [], categories: [], services: [], requests: [] },
        });
      }
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      const [users, providers, categories, services, requests] = await Promise.all([
        UserModel.find({ $or: [{ fullName: regex }, { email: regex }] })
          .select('fullName email role')
          .limit(5)
          .lean(),
        CompanyModel.find({ $or: [{ name: regex }, { headquarters: regex }] })
          .select('name verificationStatus headquarters')
          .limit(5)
          .lean(),
        ServiceCategoryModel.find({ name: regex })
          .select('name approvalStatus')
          .limit(5)
          .lean(),
        ServiceListingModel.find({ title: regex })
          .select('title status')
          .limit(5)
          .lean(),
        BookingModel.find({ bookingCode: regex })
          .select('bookingCode status')
          .limit(5)
          .lean(),
      ]);

      res.json({
        success: true,
        data: { users, providers, categories, services, requests },
      });
    } catch (err) {
      next(err);
    }
  }
);
