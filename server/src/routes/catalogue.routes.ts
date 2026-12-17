import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ServiceCatalogueModel, ServiceEnquiryModel } from '../models/serviceCatalogue.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { CompanyModel } from '../models/company.model.js';
import { BookingModel } from '../models/booking.model.js';
import { ensureDefaultCatalogueSeeded } from '../services/marketplaceSeed.service.js';
import { authenticate, requireAdmin, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const catalogueRouter = Router();

const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'];

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// GET /api/v1/catalogue - Public active predefined services with real verified provider counts
catalogueRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDefaultCatalogueSeeded();

    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();

    const filter: Record<string, unknown> = { status: 'ACTIVE' };
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { shortDescription: regex }, { subServices: regex }, { categoryName: regex }];
    }
    if (category) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.categoryId = new mongoose.Types.ObjectId(category);
      } else {
        filter.categoryName = new RegExp(category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      }
    }

    const [items, verifiedCompanyIds] = await Promise.all([
      ServiceCatalogueModel.find(filter).sort({ order: 1, createdAt: 1 }).lean(),
      CompanyModel.find({ verificationStatus: 'VERIFIED', isActive: true }).distinct('_id'),
    ]);

    const listingCounts = await ServiceListingModel.aggregate([
      {
        $match: {
          status: 'ACTIVE',
          companyId: { $in: verifiedCompanyIds },
          catalogueServiceId: { $ne: null },
        },
      },
      { $group: { _id: '$catalogueServiceId', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(listingCounts.map((c) => [String(c._id), c.count as number]));

    const enriched = items.map((item) => ({
      ...item,
      providerCount: countMap.get(String(item._id)) || 0,
    }));

    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/catalogue/admin/all - Admin list all catalogue entries & suggestions
catalogueRouter.get(
  '/admin/all',
  authenticate,
  requireAdmin,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await ensureDefaultCatalogueSeeded();
      const items = await ServiceCatalogueModel.find()
        .populate('suggestedByCompanyId', 'name slug')
        .sort({ status: 1, order: 1, createdAt: -1 })
        .lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/catalogue/:slug - Public predefined service detail + actual verified providers offering it
catalogueRouter.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDefaultCatalogueSeeded();
    const catalogueItem = await ServiceCatalogueModel.findOne({
      slug: req.params.slug,
      status: 'ACTIVE',
    }).lean();

    if (!catalogueItem) {
      return next(new AppError('Catalogue service not found', 404, 'NOT_FOUND'));
    }

    const verifiedCompanyIds = await CompanyModel.find({
      verificationStatus: 'VERIFIED',
      isActive: true,
    }).distinct('_id');

    const providerOfferings = await ServiceListingModel.find({
      catalogueServiceId: catalogueItem._id,
      status: 'ACTIVE',
      companyId: { $in: verifiedCompanyIds },
    })
      .populate('companyId', 'name slug headquarters locations verificationStatus ratingAverage ratingCount')
      .sort({ isFeatured: -1, price: 1, createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        catalogueService: catalogueItem,
        providerOfferings,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/catalogue/:slug/enquiry - Submit a genuine service enquiry when no providers exist (never fakes a booking)
catalogueRouter.post('/:slug/enquiry', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email(),
      phone: z.string().trim().max(30).optional(),
      requirements: z.string().trim().min(10).max(3000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid service enquiry details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const catalogueItem = await ServiceCatalogueModel.findOne({
      slug: req.params.slug,
      status: 'ACTIVE',
    }).lean();

    if (!catalogueItem) {
      return next(new AppError('Catalogue service not found', 404, 'NOT_FOUND'));
    }

    const enquiry = await ServiceEnquiryModel.create({
      catalogueServiceId: catalogueItem._id,
      catalogueSlug: catalogueItem.slug,
      customerId: req.user?.id && mongoose.Types.ObjectId.isValid(req.user.id) ? new mongoose.Types.ObjectId(req.user.id) : undefined,
      ...parsed.data,
      status: 'NEW',
    });

    res.status(201).json({ success: true, data: enquiry });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/catalogue/suggestions - Provider suggests a custom addition to the global catalogue
catalogueRouter.post(
  '/suggestions',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(3).max(140),
        categoryName: z.string().trim().min(2).max(100),
        shortDescription: z.string().trim().min(10).max(320),
        detailedDescription: z.string().trim().min(10).max(4000).optional(),
        subServices: z.array(z.string().trim()).default([]),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid suggestion payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const baseSlug = toSlug(parsed.data.title) || 'suggested-service';
      let slug = baseSlug;
      let i = 1;
      while (await ServiceCatalogueModel.exists({ slug })) {
        slug = `${baseSlug}-${i++}`;
      }

      const suggestion = await ServiceCatalogueModel.create({
        title: parsed.data.title,
        slug,
        categoryName: parsed.data.categoryName,
        shortDescription: parsed.data.shortDescription,
        detailedDescription: parsed.data.detailedDescription || parsed.data.shortDescription,
        subServices: parsed.data.subServices,
        status: 'PENDING_SUGGESTION',
        order: 99,
        suggestedByCompanyId:
          req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)
            ? new mongoose.Types.ObjectId(req.user!.companyId)
            : undefined,
        suggestedByUserId: mongoose.Types.ObjectId.isValid(req.user!.id)
          ? new mongoose.Types.ObjectId(req.user!.id)
          : undefined,
      });

      res.status(201).json({ success: true, data: suggestion });
    } catch (err) {
      next(err);
    }
  }
);

const adminCatalogueSchema = z.object({
  title: z.string().trim().min(3).max(140),
  slug: z.string().trim().min(2).max(140).optional(),
  categoryId: z.string().optional(),
  categoryName: z.string().trim().min(2).max(100),
  shortDescription: z.string().trim().min(10).max(320),
  detailedDescription: z.string().trim().min(10).max(5000),
  subServices: z.array(z.string().trim()).default([]),
  icon: z.string().trim().max(40).default('Scale'),
  defaultImageUrl: z.string().trim().max(500).optional(),
  typicalRequirements: z.array(z.string().trim()).default([]),
  scopeOfWork: z.array(z.string().trim()).default([]),
  deliverables: z.array(z.string().trim()).default([]),
  features: z.array(z.string().trim()).default([]),
  solutions: z.array(z.string().trim()).default([]),
  pricingModel: z.enum(['FIXED', 'STARTING_FROM', 'QUOTATION']).optional(),
  price: z.number().min(0).optional(),
  currency: z.string().trim().max(10).default('INR'),
  isCompanyOwned: z.boolean().default(true),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_SUGGESTION', 'REJECTED']).default('ACTIVE'),
  order: z.number().int().min(0).default(0),
});

// GET /api/v1/catalogue/admin/all - Admin lists all catalogue services regardless of status
catalogueRouter.get(
  '/admin/all',
  authenticate,
  requireAdmin,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await ServiceCatalogueModel.find()
        .sort({ order: 1, createdAt: -1 })
        .lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/catalogue/admin/enquiries - Admin lists catalogue service enquiries
catalogueRouter.get(
  '/admin/enquiries',
  authenticate,
  requireAdmin,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await ServiceEnquiryModel.find()
        .populate('catalogueServiceId', 'title slug')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/catalogue/admin/enquiries/:id - Admin updates enquiry status
catalogueRouter.patch(
  '/admin/enquiries/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid enquiry ID', 400, 'INVALID_ID'));
      }
      const parsed = z.object({ status: z.enum(['NEW', 'REVIEWED', 'CLOSED']) }).safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid status', 400, 'VALIDATION_ERROR'));
      }
      const updated = await ServiceEnquiryModel.findByIdAndUpdate(
        req.params.id,
        { $set: { status: parsed.data.status } },
        { new: true }
      );
      if (!updated) return next(new AppError('Enquiry not found', 404, 'NOT_FOUND'));
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/catalogue/admin - Admin creates new predefined service
catalogueRouter.post(
  '/admin',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = adminCatalogueSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid catalogue item', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }
      const slug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.title);
      if (await ServiceCatalogueModel.exists({ slug })) {
        return next(new AppError('Catalogue slug already exists', 409, 'DUPLICATE_SLUG'));
      }
      const created = await ServiceCatalogueModel.create({
        ...parsed.data,
        slug,
        categoryId:
          parsed.data.categoryId && mongoose.Types.ObjectId.isValid(parsed.data.categoryId)
            ? new mongoose.Types.ObjectId(parsed.data.categoryId)
            : undefined,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/catalogue/admin/:id - Admin edits, reorders, activates/deactivates, or approves/rejects suggestion
catalogueRouter.patch(
  '/admin/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid catalogue ID', 400, 'INVALID_ID'));
      }
      const parsed = adminCatalogueSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid catalogue update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }
      const update: Record<string, unknown> = { ...parsed.data };
      if (parsed.data.status === 'ACTIVE' || parsed.data.status === 'REJECTED') {
        update.reviewedAt = new Date();
        if (mongoose.Types.ObjectId.isValid(req.user!.id)) {
          update.reviewedBy = new mongoose.Types.ObjectId(req.user!.id);
        }
      }
      const updated = await ServiceCatalogueModel.findByIdAndUpdate(
        req.params.id,
        { $set: update },
        { new: true }
      );
      if (!updated) return next(new AppError('Catalogue entry not found', 404, 'NOT_FOUND'));
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/catalogue/admin/:id - Safe archival if linked listings have bookings
catalogueRouter.delete(
  '/admin/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid catalogue ID', 400, 'INVALID_ID'));
      }
      const linkedListingIds = await ServiceListingModel.find({
        catalogueServiceId: req.params.id,
      }).distinct('_id');

      const hasBookings =
        linkedListingIds.length > 0 &&
        Boolean(await BookingModel.exists({ serviceId: { $in: linkedListingIds } }));

      if (hasBookings) {
        const archived = await ServiceCatalogueModel.findByIdAndUpdate(
          req.params.id,
          { status: 'INACTIVE' },
          { new: true }
        );
        return res.json({ success: true, data: { archived: true, item: archived } });
      }

      await ServiceCatalogueModel.deleteOne({ _id: req.params.id });
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);
