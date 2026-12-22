import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import mongoose from 'mongoose';
import { CompanyModel } from '../models/company.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { BookingModel } from '../models/booking.model.js';
import { ReviewModel, ListingReportModel } from '../models/review.model.js';
import { InvoiceModel } from '../models/billing.model.js';
import { UserModel } from '../models/user.model.js';
import { ServiceCategoryModel } from '../models/serviceCategory.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { CmsPricingPlanModel } from '../models/cms.model.js';
import { UserSubscriptionModel } from '../models/subscriptionPayment.model.js';
import { ensureDefaultPricingPlansSeeded } from '../services/cmsDemoSeed.service.js';
import { DEFAULT_PLAN_FEATURES, normalizePlanKey } from '../config/subscriptionFeatures.js';
import { hashPassword } from '../utils/crypto.js';
import { authenticate, invalidateAuthCache, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const marketplaceAdminRouter = Router();

marketplaceAdminRouter.use(authenticate, requireAdmin);

// GET /api/v1/marketplace-admin/overview - Real marketplace KPIs
marketplaceAdminRouter.get('/overview', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalCompanies,
      verifiedProviders,
      pendingVerifications,
      rejectedProviders,
      pendingCategoryApprovals,
      approvedCategories,
      rejectedCategories,
      publishedServices,
      pendingServiceApprovals,
      rejectedServices,
      totalBookings,
      pendingBookings,
      inProgressBookings,
      completedBookings,
      openReports,
      invoicesAgg,
      recentRegistrations,
      recentProviders,
      recentCategories,
      recentBookings,
      recentActivities,
    ] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ role: { $in: ['CUSTOMER', 'CANDIDATE'] } }),
      CompanyModel.countDocuments(),
      CompanyModel.countDocuments({ verificationStatus: 'VERIFIED', isActive: true }),
      CompanyModel.countDocuments({ verificationStatus: { $in: ['SUBMITTED', 'UNDER_REVIEW'] } }),
      CompanyModel.countDocuments({ verificationStatus: 'REJECTED' }),
      ServiceCategoryModel.countDocuments({ approvalStatus: 'PENDING' }),
      ServiceCategoryModel.countDocuments({ approvalStatus: { $nin: ['PENDING', 'REJECTED'] }, isActive: true }),
      ServiceCategoryModel.countDocuments({ approvalStatus: 'REJECTED' }),
      ServiceListingModel.countDocuments({ status: 'ACTIVE' }),
      ServiceListingModel.countDocuments({ status: 'PENDING_APPROVAL' }),
      ServiceListingModel.countDocuments({ status: 'REJECTED' }),
      BookingModel.countDocuments(),
      BookingModel.countDocuments({
        status: { $in: ['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL'] },
      }),
      BookingModel.countDocuments({
        status: { $in: ['ACCEPTED', 'IN_PROGRESS', 'ADDITIONAL_INFO_REQUIRED'] },
      }),
      BookingModel.countDocuments({ status: 'COMPLETED' }),
      ListingReportModel.countDocuments({ status: { $in: ['OPEN', 'UNDER_REVIEW'] } }),
      InvoiceModel.aggregate([
        { $match: { status: { $nin: ['VOID', 'DRAFT'] } } },
        {
          $group: {
            _id: null,
            totalInvoiced: { $sum: '$totalAmount' },
            totalCollected: {
              $sum: {
                $cond: [
                  { $ifNull: ['$amountPaid', false] },
                  '$amountPaid',
                  { $cond: [{ $eq: ['$status', 'PAID'] }, '$totalAmount', 0] },
                ],
              },
            },
          },
        },
      ]),
      UserModel.find().select('fullName email role isActive createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      CompanyModel.find().select('name slug verificationStatus createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      ServiceCategoryModel.find({ approvalStatus: 'PENDING' })
        .select('name slug approvalStatus createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      BookingModel.find()
        .select('bookingCode status createdAt')
        .populate('customerId', 'fullName')
        .populate('companyId', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      AuditLogModel.find()
        .select('action actorEmail resource resourceId timestamp')
        .sort({ timestamp: -1 })
        .limit(8)
        .lean(),
    ]);

    const activeBookings = pendingBookings + inProgressBookings;
    const rejectedApplications = rejectedProviders + rejectedCategories + rejectedServices;
    const totalInvoiced = invoicesAgg[0]?.totalInvoiced || 0;
    const totalCollected = invoicesAgg[0]?.totalCollected || 0;

    res.json({
      success: true,
      data: {
        totalUsers,
        totalCustomers,
        totalCompanies,
        verifiedProviders,
        pendingVerifications,
        pendingCategoryApprovals,
        approvedCategories,
        rejectedApplications,
        publishedServices,
        pendingServiceApprovals,
        totalBookings,
        pendingBookings,
        inProgressBookings,
        activeBookings,
        completedBookings,
        openReports,
        totalInvoiced,
        totalCollected,
        outstandingAmount: Math.max(0, totalInvoiced - totalCollected),
        recentRegistrations,
        recentProviders,
        recentCategories,
        recentBookings,
        recentActivities,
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

// GET /api/v1/marketplace-admin/categories - List all categories with approval & submitter metadata
marketplaceAdminRouter.get('/categories', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = String(req.query.status || '').toUpperCase();
    const filter: Record<string, unknown> = {};
    if (status && ['APPROVED', 'PENDING', 'REJECTED'].includes(status)) {
      if (status === 'APPROVED') {
        filter.approvalStatus = { $nin: ['PENDING', 'REJECTED'] };
      } else {
        filter.approvalStatus = status;
      }
    }

    const categories = await ServiceCategoryModel.find(filter)
      .populate('submittedBy', 'fullName email')
      .populate('submittedCompanyId', 'name slug')
      .populate('reviewedBy', 'fullName email')
      .sort({ createdAt: -1, order: 1 })
      .lean();

    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/marketplace-admin/categories/:id/review - Approve or reject a pending category
marketplaceAdminRouter.patch('/categories/:id/review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid category ID', 400, 'INVALID_ID'));
    }

    const schema = z.object({
      action: z.enum(['APPROVE', 'REJECT']),
      rejectionReason: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid category review payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (parsed.data.action === 'REJECT' && !parsed.data.rejectionReason?.trim()) {
      return next(new AppError('Rejection reason is required when rejecting a category', 400, 'REASON_REQUIRED'));
    }

    const category = await ServiceCategoryModel.findById(req.params.id);
    if (!category) {
      return next(new AppError('Category not found', 404, 'NOT_FOUND'));
    }

    if (category.approvalStatus === 'APPROVED' && parsed.data.action === 'APPROVE') {
      return next(new AppError('Category has already been approved', 409, 'ALREADY_APPROVED'));
    }

    const nextStatus = parsed.data.action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    category.approvalStatus = nextStatus;
    category.isActive = nextStatus === 'APPROVED';
    category.rejectionReason = nextStatus === 'REJECTED' ? parsed.data.rejectionReason?.trim() : undefined;
    category.reviewedAt = new Date();
    if (mongoose.Types.ObjectId.isValid(req.user!.id)) {
      category.reviewedBy = new mongoose.Types.ObjectId(req.user!.id);
    }
    await category.save();

    if (category.submittedBy) {
      await NotificationModel.create({
        userId: category.submittedBy,
        type: nextStatus === 'APPROVED' ? 'CATEGORY_APPROVED' : 'CATEGORY_REJECTED',
        title: `Category ${nextStatus === 'APPROVED' ? 'Approved' : 'Rejected'}: ${category.name}`,
        message:
          nextStatus === 'APPROVED'
            ? `Your submitted category "${category.name}" has been approved and added to the marketplace catalog.`
            : `Your submitted category "${category.name}" was rejected. Reason: ${category.rejectionReason}`,
        link: '/workspace?tab=services',
      });
    }

    try {
      await AuditLogModel.create({
        action: `CATEGORY_${nextStatus}`,
        actorId: mongoose.Types.ObjectId.isValid(req.user!.id)
          ? new mongoose.Types.ObjectId(req.user!.id)
          : undefined,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        resource: 'ServiceCategory',
        resourceId: String(category._id),
        details: { name: category.name, rejectionReason: category.rejectionReason },
      });
    } catch {
      // Non-fatal
    }

    res.json({ success: true, data: category });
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

// GET /api/v1/marketplace-admin/categories - List all categories with approval & submitter metadata
marketplaceAdminRouter.get('/categories', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = String(req.query.status || '').toUpperCase();
    const filter: Record<string, unknown> = {};
    if (status && ['APPROVED', 'PENDING', 'REJECTED'].includes(status)) {
      if (status === 'APPROVED') {
        filter.approvalStatus = { $nin: ['PENDING', 'REJECTED'] };
      } else {
        filter.approvalStatus = status;
      }
    }

    const categories = await ServiceCategoryModel.find(filter)
      .populate('submittedBy', 'fullName email')
      .populate('submittedCompanyId', 'name slug')
      .populate('reviewedBy', 'fullName email')
      .sort({ createdAt: -1, order: 1 })
      .lean();

    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/marketplace-admin/categories/:id/review - Approve or reject a pending category
marketplaceAdminRouter.patch('/categories/:id/review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid category ID', 400, 'INVALID_ID'));
    }

    const schema = z.object({
      action: z.enum(['APPROVE', 'REJECT']),
      rejectionReason: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid category review payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (parsed.data.action === 'REJECT' && !parsed.data.rejectionReason?.trim()) {
      return next(new AppError('Rejection reason is required when rejecting a category', 400, 'REASON_REQUIRED'));
    }

    const category = await ServiceCategoryModel.findById(req.params.id);
    if (!category) {
      return next(new AppError('Category not found', 404, 'NOT_FOUND'));
    }

    if (category.approvalStatus === 'APPROVED' && parsed.data.action === 'APPROVE') {
      return next(new AppError('Category has already been approved', 409, 'ALREADY_APPROVED'));
    }

    const nextStatus = parsed.data.action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    category.approvalStatus = nextStatus;
    category.isActive = nextStatus === 'APPROVED';
    category.rejectionReason = nextStatus === 'REJECTED' ? parsed.data.rejectionReason?.trim() : undefined;
    category.reviewedAt = new Date();
    if (mongoose.Types.ObjectId.isValid(req.user!.id)) {
      category.reviewedBy = new mongoose.Types.ObjectId(req.user!.id);
    }
    await category.save();

    if (category.submittedBy) {
      await NotificationModel.create({
        userId: category.submittedBy,
        type: nextStatus === 'APPROVED' ? 'CATEGORY_APPROVED' : 'CATEGORY_REJECTED',
        title: `Category ${nextStatus === 'APPROVED' ? 'Approved' : 'Rejected'}: ${category.name}`,
        message:
          nextStatus === 'APPROVED'
            ? `Your submitted category "${category.name}" has been approved and added to the marketplace catalog.`
            : `Your submitted category "${category.name}" was rejected. Reason: ${category.rejectionReason}`,
        link: '/workspace?tab=services',
      });
    }

    try {
      await AuditLogModel.create({
        action: `CATEGORY_${nextStatus}`,
        actorId: mongoose.Types.ObjectId.isValid(req.user!.id)
          ? new mongoose.Types.ObjectId(req.user!.id)
          : undefined,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        resource: 'ServiceCategory',
        resourceId: String(category._id),
        details: { name: category.name, rejectionReason: category.rejectionReason },
      });
    } catch {
      // Non-fatal
    }

    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/*          ADMIN-CONTROLLED SERVICE PROVIDER ACCOUNTS & SUBSCRIPTIONS        */
/* -------------------------------------------------------------------------- */

const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER'] as const;

const createProviderAccountSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Valid work email is required').max(200),
    phone: z.string().trim().max(30).optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must include an uppercase letter')
      .regex(/[a-z]/, 'Password must include a lowercase letter')
      .regex(/[0-9]/, 'Password must include a number'),
    confirmPassword: z.string().min(1, 'Please confirm the password'),
    planKey: z.string().trim().min(1, 'Subscription plan is required').max(80),
    billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
    startDate: z.string().trim().min(1, 'Start date is required'),
    endDate: z.string().trim().min(1, 'Expiry date is required'),
    accountStatus: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
    grantNotes: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const updateProviderSubscriptionSchema = z.object({
  planKey: z.string().trim().min(1).max(80).optional(),
  billingCycle: z.enum(['monthly', 'yearly']).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'EXPIRED', 'CANCELLED', 'SUSPENDED']).optional(),
  grantNotes: z.string().trim().max(500).optional(),
});

const updateProviderStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']),
  reason: z.string().trim().max(500).optional(),
});

function parseValidDate(raw: string, label: string): Date {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new AppError(`Invalid ${label}.`, 400, 'VALIDATION_ERROR');
  }
  return d;
}

function generateAdminGrantRef(): string {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ADMIN-GRANT-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

function resolveEffectiveSubscriptionStatus(sub: { status: string; endDate?: Date | string | null } | null) {
  if (!sub) return 'NONE';
  const expired = Boolean(sub.endDate && new Date(sub.endDate).getTime() < Date.now());
  if (sub.status === 'ACTIVE' && expired) return 'EXPIRED';
  return sub.status;
}

// GET /api/v1/marketplace-admin/provider-accounts
marketplaceAdminRouter.get('/provider-accounts', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter: Record<string, unknown> = {
      role: { $in: [...PROVIDER_ROLES] },
    };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, 'i');
      filter.$or = [{ fullName: re }, { email: re }, { phone: re }];
    }

    const providers = await UserModel.find(filter)
      .select('fullName email phone role isActive isSuspended suspendedReason companyId approvedBy approvedAt lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const userIds = providers.map((p) => p._id);
    const [subscriptions, companies] = await Promise.all([
      UserSubscriptionModel.find({ userId: { $in: userIds } }).lean(),
      CompanyModel.find({ ownerId: { $in: userIds } })
        .select('ownerId name slug verificationStatus isActive')
        .lean(),
    ]);

    const subByUser = new Map(subscriptions.map((s) => [String(s.userId), s]));
    const companyByOwner = new Map(companies.map((c) => [String(c.ownerId), c]));

    const items = providers.map((p) => {
      const sub = subByUser.get(String(p._id)) || null;
      const company = companyByOwner.get(String(p._id)) || null;
      return {
        _id: String(p._id),
        fullName: p.fullName,
        email: p.email,
        phone: p.phone || null,
        role: p.role,
        isActive: p.isActive,
        isSuspended: Boolean(p.isSuspended),
        suspendedReason: p.suspendedReason || null,
        approvedBy: p.approvedBy || null,
        approvedAt: p.approvedAt || null,
        lastLoginAt: p.lastLoginAt || null,
        createdAt: p.createdAt,
        company: company
          ? {
              _id: String(company._id),
              name: company.name,
              verificationStatus: company.verificationStatus,
              isActive: company.isActive,
            }
          : null,
        subscription: sub
          ? {
              planKey: sub.planKey,
              planName: sub.planName,
              billingCycle: sub.billingCycle,
              status: sub.status,
              effectiveStatus: resolveEffectiveSubscriptionStatus(sub),
              source: sub.source || 'PAYMENT',
              startDate: sub.startDate,
              endDate: sub.endDate,
              grantedAt: sub.grantedAt || null,
              grantNotes: sub.grantNotes || null,
              entitlements: sub.entitlements || [],
            }
          : null,
      };
    });

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/marketplace-admin/provider-accounts
marketplaceAdminRouter.post('/provider-accounts', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Reject any attempt to supply a non-PROVIDER role
    if (
      req.body &&
      typeof req.body === 'object' &&
      'role' in req.body &&
      req.body.role !== undefined &&
      req.body.role !== 'PROVIDER'
    ) {
      return next(
        new AppError(
          'This endpoint only creates Service Provider (PROVIDER) accounts.',
          403,
          'ROLE_NOT_ALLOWED'
        )
      );
    }

    const parsed = createProviderAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError(
          parsed.error.issues[0]?.message || 'Invalid provider account details.',
          400,
          'VALIDATION_ERROR',
          parsed.error.flatten()
        )
      );
    }

    const { fullName, phone, password, billingCycle, accountStatus, grantNotes } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    const startDate = parseValidDate(parsed.data.startDate, 'start date');
    const endDate = parseValidDate(parsed.data.endDate, 'expiry date');
    if (endDate.getTime() <= startDate.getTime()) {
      return next(new AppError('Expiry date must be after the start date.', 400, 'VALIDATION_ERROR'));
    }

    const existing = await UserModel.findOne({ email }).select('_id').lean();
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS'));
    }

    await ensureDefaultPricingPlansSeeded();
    const normalizedKey = parsed.data.planKey.toLowerCase();
    const planDoc = await CmsPricingPlanModel.findOne({ planKey: normalizedKey }).lean();
    if (!planDoc) {
      return next(new AppError('Selected subscription plan was not found.', 404, 'PLAN_NOT_FOUND'));
    }

    const canonical = normalizePlanKey(planDoc.planKey) || 'starter';
    const entitlements =
      Array.isArray(planDoc.enabledFeatures) && planDoc.enabledFeatures.length > 0
        ? planDoc.enabledFeatures
        : DEFAULT_PLAN_FEATURES[canonical];

    const passwordHash = await hashPassword(password);
    const now = new Date();
    const isActive = accountStatus === 'ACTIVE';

    // Role is hardcoded to PROVIDER; never allow admin or non-provider creation here
    const user = await UserModel.create({
      fullName,
      email,
      ...(phone ? { phone } : {}),
      passwordHash,
      role: 'PROVIDER',
      isActive,
      isSuspended: false,
      approvedBy: req.user!.email,
      approvedAt: now,
    });

    let subscription;
    try {
      subscription = await UserSubscriptionModel.create({
        userId: user._id,
        planKey: planDoc.planKey,
        planName: planDoc.name,
        billingCycle,
        status: isActive ? 'ACTIVE' : 'SUSPENDED',
        source: 'ADMIN_GRANT',
        grantedBy: mongoose.Types.ObjectId.isValid(req.user!.id)
          ? new mongoose.Types.ObjectId(req.user!.id)
          : undefined,
        grantedAt: now,
        ...(grantNotes ? { grantNotes } : {}),
        startDate,
        endDate,
        lastTransactionId: generateAdminGrantRef(),
        entitlements,
      });
    } catch (subErr) {
      // ponytail: rollback created user if subscription write fails (works on standalone Mongo without replica set)
      await UserModel.deleteOne({ _id: user._id });
      throw subErr;
    }

    try {
      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'ADMIN_PROVIDER_CREATED',
        resource: 'PROVIDER_SUBSCRIPTION',
        resourceId: String(user._id),
        details: {
          providerEmail: user.email,
          providerName: user.fullName,
          role: user.role,
          accountStatus,
          planKey: planDoc.planKey,
          planName: planDoc.name,
          billingCycle,
          source: 'ADMIN_GRANT',
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          grantNotes: grantNotes || undefined,
        },
        status: 'SUCCESS',
      });
    } catch {
      // Non-fatal
    }

    res.status(201).json({
      success: true,
      data: {
        provider: {
          _id: String(user._id),
          fullName: user.fullName,
          email: user.email,
          phone: user.phone || null,
          role: user.role,
          isActive: user.isActive,
          isSuspended: false,
          createdAt: user.createdAt,
        },
        subscription: {
          planKey: subscription.planKey,
          planName: subscription.planName,
          billingCycle: subscription.billingCycle,
          status: subscription.status,
          effectiveStatus: resolveEffectiveSubscriptionStatus(subscription),
          source: subscription.source,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          grantedAt: subscription.grantedAt,
          grantNotes: subscription.grantNotes || null,
          entitlements: subscription.entitlements,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/marketplace-admin/provider-accounts/:userId/subscription
marketplaceAdminRouter.patch(
  '/provider-accounts/:userId/subscription',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return next(new AppError('Invalid provider ID.', 400, 'INVALID_ID'));
      }

      const parsed = updateProviderSubscriptionSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            parsed.error.issues[0]?.message || 'Invalid subscription update.',
            400,
            'VALIDATION_ERROR',
            parsed.error.flatten()
          )
        );
      }

      const user = await UserModel.findById(userId).select('fullName email role companyId').lean();
      if (!user) return next(new AppError('Service provider not found.', 404, 'NOT_FOUND'));
      if (!(PROVIDER_ROLES as readonly string[]).includes(user.role)) {
        return next(new AppError('Target account is not a Service Provider.', 403, 'NOT_A_PROVIDER'));
      }

      const existingSub = await UserSubscriptionModel.findOne({ userId: user._id });
      const updates = parsed.data;

      let planKey = existingSub?.planKey || 'starter';
      let planName = existingSub?.planName || 'Starter';
      let entitlements = existingSub?.entitlements || [...DEFAULT_PLAN_FEATURES.starter];

      if (updates.planKey) {
        await ensureDefaultPricingPlansSeeded();
        const planDoc = await CmsPricingPlanModel.findOne({
          planKey: updates.planKey.toLowerCase(),
        }).lean();
        if (!planDoc) {
          return next(new AppError('Selected subscription plan was not found.', 404, 'PLAN_NOT_FOUND'));
        }
        const canonical = normalizePlanKey(planDoc.planKey) || 'starter';
        planKey = planDoc.planKey;
        planName = planDoc.name;
        entitlements =
          Array.isArray(planDoc.enabledFeatures) && planDoc.enabledFeatures.length > 0
            ? planDoc.enabledFeatures
            : DEFAULT_PLAN_FEATURES[canonical];
      }

      const startDate = updates.startDate
        ? parseValidDate(updates.startDate, 'start date')
        : existingSub?.startDate || new Date();
      const endDate = updates.endDate
        ? parseValidDate(updates.endDate, 'expiry date')
        : existingSub?.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      if (endDate.getTime() <= startDate.getTime()) {
        return next(new AppError('Expiry date must be after the start date.', 400, 'VALIDATION_ERROR'));
      }

      const nextStatus = updates.status || existingSub?.status || 'ACTIVE';
      const now = new Date();
      const grantedBy = mongoose.Types.ObjectId.isValid(req.user!.id)
        ? new mongoose.Types.ObjectId(req.user!.id)
        : undefined;

      const updatedSub = await UserSubscriptionModel.findOneAndUpdate(
        { userId: user._id },
        {
          $set: {
            ...(user.companyId ? { companyId: user.companyId } : {}),
            planKey,
            planName,
            billingCycle: updates.billingCycle || existingSub?.billingCycle || 'monthly',
            status: nextStatus,
            source: 'ADMIN_GRANT',
            ...(grantedBy ? { grantedBy } : {}),
            grantedAt: now,
            ...(updates.grantNotes !== undefined ? { grantNotes: updates.grantNotes } : {}),
            startDate,
            endDate,
            lastTransactionId: existingSub?.lastTransactionId || generateAdminGrantRef(),
            entitlements,
          },
        },
        { upsert: true, new: true }
      );

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'ADMIN_SUBSCRIPTION_UPDATED',
          resource: 'PROVIDER_SUBSCRIPTION',
          resourceId: String(user._id),
          details: {
            providerEmail: user.email,
            previousPlanKey: existingSub?.planKey || null,
            previousStatus: existingSub?.status || null,
            planKey,
            planName,
            status: nextStatus,
            source: 'ADMIN_GRANT',
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            grantNotes: updates.grantNotes,
          },
          status: 'SUCCESS',
        });
      } catch {
        // Non-fatal
      }

      res.json({
        success: true,
        data: {
          planKey: updatedSub.planKey,
          planName: updatedSub.planName,
          billingCycle: updatedSub.billingCycle,
          status: updatedSub.status,
          effectiveStatus: resolveEffectiveSubscriptionStatus(updatedSub),
          source: updatedSub.source,
          startDate: updatedSub.startDate,
          endDate: updatedSub.endDate,
          grantedAt: updatedSub.grantedAt,
          grantNotes: updatedSub.grantNotes || null,
          entitlements: updatedSub.entitlements,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/marketplace-admin/provider-accounts/:userId/status
marketplaceAdminRouter.patch(
  '/provider-accounts/:userId/status',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return next(new AppError('Invalid provider ID.', 400, 'INVALID_ID'));
      }

      const parsed = updateProviderStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid account status update.', 400, 'VALIDATION_ERROR'));
      }

      const user = await UserModel.findById(userId);
      if (!user) return next(new AppError('Service provider not found.', 404, 'NOT_FOUND'));
      if (!(PROVIDER_ROLES as readonly string[]).includes(user.role)) {
        return next(new AppError('Target account is not a Service Provider.', 403, 'NOT_A_PROVIDER'));
      }

      const { status, reason } = parsed.data;
      if (status === 'ACTIVE') {
        user.isActive = true;
        user.isSuspended = false;
        user.suspendedReason = undefined;
      } else if (status === 'INACTIVE') {
        user.isActive = false;
        user.isSuspended = false;
        user.suspendedReason = reason || undefined;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      } else {
        user.isActive = false;
        user.isSuspended = true;
        user.suspendedReason = reason || 'Suspended by administrator';
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      }
      await user.save();
      invalidateAuthCache(String(user._id));

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'ADMIN_PROVIDER_STATUS_UPDATED',
          resource: 'PROVIDER_SUBSCRIPTION',
          resourceId: String(user._id),
          details: { providerEmail: user.email, status, reason },
          status: 'SUCCESS',
        });
      } catch {
        // Non-fatal
      }

      res.json({
        success: true,
        data: {
          _id: String(user._id),
          isActive: user.isActive,
          isSuspended: Boolean(user.isSuspended),
          suspendedReason: user.suspendedReason || null,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/marketplace-admin/provider-accounts/:userId/subscription-history
marketplaceAdminRouter.get(
  '/provider-accounts/:userId/subscription-history',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return next(new AppError('Invalid provider ID.', 400, 'INVALID_ID'));
      }

      const logs = await AuditLogModel.find({
        resourceId: userId,
        action: {
          $in: [
            'ADMIN_PROVIDER_CREATED',
            'ADMIN_SUBSCRIPTION_ASSIGNED',
            'ADMIN_SUBSCRIPTION_UPDATED',
            'ADMIN_PROVIDER_STATUS_UPDATED',
          ],
        },
      })
        .select('action actorEmail actorRole details timestamp status')
        .sort({ timestamp: -1 })
        .limit(50)
        .lean();

      res.json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }
);
