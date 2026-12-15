import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { CompanyModel } from '../models/company.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { BookingModel } from '../models/booking.model.js';
import { ReviewModel, ListingReportModel } from '../models/review.model.js';
import { InvoiceModel } from '../models/billing.model.js';
import { UserModel } from '../models/user.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const marketplaceAdminRouter = Router();

marketplaceAdminRouter.use(authenticate, requireAdmin);

// GET /api/v1/marketplace-admin/overview - Real marketplace KPIs
marketplaceAdminRouter.get('/overview', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      totalCustomers,
      totalCompanies,
      verifiedProviders,
      pendingVerifications,
      publishedServices,
      pendingServiceApprovals,
      totalBookings,
      activeBookings,
      completedBookings,
      openReports,
    ] = await Promise.all([
      UserModel.countDocuments({ role: { $in: ['CUSTOMER', 'CANDIDATE'] } }),
      CompanyModel.countDocuments(),
      CompanyModel.countDocuments({ verificationStatus: 'VERIFIED', isActive: true }),
      CompanyModel.countDocuments({ verificationStatus: { $in: ['SUBMITTED', 'UNDER_REVIEW'] } }),
      ServiceListingModel.countDocuments({ status: 'ACTIVE' }),
      ServiceListingModel.countDocuments({ status: 'PENDING_APPROVAL' }),
      BookingModel.countDocuments(),
      BookingModel.countDocuments({
        status: {
          $in: [
            'PENDING',
            'UNDER_REVIEW',
            'QUOTATION_SENT',
            'AWAITING_CUSTOMER_APPROVAL',
            'ACCEPTED',
            'IN_PROGRESS',
            'ADDITIONAL_INFO_REQUIRED',
          ],
        },
      }),
      BookingModel.countDocuments({ status: 'COMPLETED' }),
      ListingReportModel.countDocuments({ status: { $in: ['OPEN', 'UNDER_REVIEW'] } }),
    ]);

    res.json({
      success: true,
      data: {
        totalCustomers,
        totalCompanies,
        verifiedProviders,
        pendingVerifications,
        publishedServices,
        pendingServiceApprovals,
        totalBookings,
        activeBookings,
        completedBookings,
        openReports,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/providers
marketplaceAdminRouter.get('/providers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as string | undefined;
    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') {
      filter.verificationStatus = status;
    }
    const companies = await CompanyModel.find(filter)
      .populate('ownerId', 'fullName email')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, data: companies });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/marketplace-admin/providers/:id/verify
marketplaceAdminRouter.patch('/providers/:id/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid company ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      status: z.enum(['UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED']),
      notes: z.string().trim().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid verification action', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const company = await CompanyModel.findById(req.params.id);
    if (!company) return next(new AppError('Company not found', 404, 'NOT_FOUND'));

    company.verificationStatus = parsed.data.status;
    company.verificationNotes = parsed.data.notes;
    if (parsed.data.status === 'VERIFIED') {
      company.verifiedAt = new Date();
      company.isActive = true;
      if (mongoose.Types.ObjectId.isValid(req.user!.id)) {
        company.verifiedBy = new mongoose.Types.ObjectId(req.user!.id);
      }
    } else if (parsed.data.status === 'SUSPENDED') {
      company.isActive = false;
    }
    await company.save();

    await NotificationModel.create({
      userId: company.ownerId,
      type: 'PROVIDER_VERIFICATION_UPDATED',
      title: `Company Verification: ${parsed.data.status}`,
      message: `Your company "${company.name}" status is now ${parsed.data.status}.${parsed.data.notes ? ` Note: ${parsed.data.notes}` : ''}`,
      link: '/workspace',
      metadata: { companyId: company._id, status: parsed.data.status },
    });

    try {
      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: `PROVIDER_${parsed.data.status}`,
        resource: 'COMPANY',
        resourceId: String(company._id),
        details: { companyName: company.name, notes: parsed.data.notes },
        status: 'SUCCESS',
      });
    } catch {
      // Non-fatal
    }

    res.json({ success: true, data: company });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/services
marketplaceAdminRouter.get('/services', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as string | undefined;
    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    const services = await ServiceListingModel.find(filter)
      .populate('companyId', 'name slug verificationStatus')
      .populate('categoryId', 'name slug')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, data: services });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/marketplace-admin/services/:id/moderate
marketplaceAdminRouter.patch('/services/:id/moderate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid service ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      status: z.enum(['ACTIVE', 'REJECTED', 'PAUSED', 'ARCHIVED']).optional(),
      isFeatured: z.boolean().optional(),
      rejectionReason: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid moderation action', 400, 'VALIDATION_ERROR'));
    }

    const service = await ServiceListingModel.findById(req.params.id);
    if (!service) return next(new AppError('Service listing not found', 404, 'NOT_FOUND'));

    if (parsed.data.status) {
      service.status = parsed.data.status;
      if (parsed.data.status === 'ACTIVE') {
        service.approvedAt = new Date();
        if (mongoose.Types.ObjectId.isValid(req.user!.id)) {
          service.approvedBy = new mongoose.Types.ObjectId(req.user!.id);
        }
      }
      if (parsed.data.rejectionReason) {
        service.rejectionReason = parsed.data.rejectionReason;
      }
    }
    if (typeof parsed.data.isFeatured === 'boolean') {
      service.isFeatured = parsed.data.isFeatured;
    }
    await service.save();

    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/bookings
marketplaceAdminRouter.get('/bookings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as string | undefined;
    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') filter.status = status;

    const bookings = await BookingModel.find(filter)
      .populate('serviceId', 'title slug')
      .populate('companyId', 'name slug')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/reviews
marketplaceAdminRouter.get('/reviews', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await ReviewModel.find()
      .populate('serviceId', 'title slug')
      .populate('companyId', 'name slug')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/marketplace-admin/reviews/:id/moderate
marketplaceAdminRouter.patch('/reviews/:id/moderate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid review ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({ status: z.enum(['PUBLISHED', 'FLAGGED', 'HIDDEN']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid review status', 400, 'VALIDATION_ERROR'));

    const updated = await ReviewModel.findByIdAndUpdate(
      req.params.id,
      {
        status: parsed.data.status,
        moderatedBy: mongoose.Types.ObjectId.isValid(req.user!.id)
          ? new mongoose.Types.ObjectId(req.user!.id)
          : undefined,
      },
      { new: true }
    );
    if (!updated) return next(new AppError('Review not found', 404, 'NOT_FOUND'));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/invoices - Platform-wide marketplace invoices & revenue summary
marketplaceAdminRouter.get('/invoices', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await InvoiceModel.find()
      .populate('bookingId', 'bookingCode status')
      .populate('companyId', 'name slug')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    let totalInvoiced = 0;
    let totalCollected = 0;
    for (const inv of items) {
      if (inv.status === 'VOID' || inv.status === 'DRAFT') continue;
      totalInvoiced += inv.totalAmount || 0;
      totalCollected +=
        typeof inv.amountPaid === 'number'
          ? inv.amountPaid
          : inv.status === 'PAID'
            ? inv.totalAmount || 0
            : 0;
    }

    res.json({
      success: true,
      data: {
        items,
        summary: {
          totalInvoiced,
          totalCollected,
          outstanding: Math.max(0, totalInvoiced - totalCollected),
          count: items.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/reports & PATCH /api/v1/marketplace-admin/reports/:id
marketplaceAdminRouter.get('/reports', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reports = await ListingReportModel.find()
      .populate('reportedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
});

marketplaceAdminRouter.patch('/reports/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid report ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      status: z.enum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
      resolutionNotes: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(new AppError('Invalid report update', 400, 'VALIDATION_ERROR'));

    const updated = await ListingReportModel.findByIdAndUpdate(
      req.params.id,
      {
        status: parsed.data.status,
        resolutionNotes: parsed.data.resolutionNotes,
        resolvedBy: mongoose.Types.ObjectId.isValid(req.user!.id)
          ? new mongoose.Types.ObjectId(req.user!.id)
          : undefined,
      },
      { new: true }
    );
    if (!updated) return next(new AppError('Report not found', 404, 'NOT_FOUND'));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/marketplace-admin/invoices - Platform-wide marketplace invoices & revenue summary
marketplaceAdminRouter.get('/invoices', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await InvoiceModel.find()
      .populate('bookingId', 'bookingCode status')
      .populate('companyId', 'name slug')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    let totalInvoiced = 0;
    let totalCollected = 0;
    for (const inv of items) {
      if (inv.status === 'VOID' || inv.status === 'DRAFT') continue;
      totalInvoiced += inv.totalAmount || 0;
      totalCollected +=
        typeof inv.amountPaid === 'number'
          ? inv.amountPaid
          : inv.status === 'PAID'
            ? inv.totalAmount || 0
            : 0;
    }

    res.json({
      success: true,
      data: {
        items,
        summary: {
          totalInvoiced,
          totalCollected,
          outstanding: Math.max(0, totalInvoiced - totalCollected),
          count: items.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});
