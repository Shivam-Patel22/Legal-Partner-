import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ServiceCategoryModel, ServiceSubcategoryModel } from '../models/serviceCategory.model.js';
import { ReviewModel } from '../models/review.model.js';
import { BookingModel } from '../models/booking.model.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { notifyAdmins } from '../services/adminNotification.service.js';
import { AppError } from '../middleware/errorHandler.js';

export const servicesRouter = Router();

const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'];

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function generateUniqueServiceSlug(title: string): Promise<string> {
  const base = toSlug(title) || 'legal-service';
  let slug = base;
  let counter = 1;
  while (await ServiceListingModel.exists({ slug })) {
    slug = `${base}-${counter++}`;
  }
  return slug;
}

async function resolveProviderCompany(user: Express.Request['user']) {
  if (!user) return null;
  if (user.companyId && mongoose.Types.ObjectId.isValid(user.companyId)) {
    const byId = await CompanyModel.findById(user.companyId);
    if (byId) return byId;
  }
  if (mongoose.Types.ObjectId.isValid(user.id)) {
    return CompanyModel.findOne({ ownerId: user.id });
  }
  return null;
}

// GET /api/v1/services/suggestions - Search autocomplete suggestions
servicesRouter.get('/suggestions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.json({ success: true, data: { services: [], categories: [], companies: [] } });
    }
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const verifiedCompanyIds = await CompanyModel.find({
      verificationStatus: 'VERIFIED',
      isActive: true,
    }).distinct('_id');

    const [services, categories, companies] = await Promise.all([
      ServiceListingModel.find({
        status: 'ACTIVE',
        companyId: { $in: verifiedCompanyIds },
        title: regex,
      })
        .select('title slug pricingModel price currency')
        .limit(5)
        .lean(),
      ServiceCategoryModel.find({ isActive: true, name: regex }).select('name slug').limit(4).lean(),
      CompanyModel.find({ verificationStatus: 'VERIFIED', isActive: true, name: regex })
        .select('name slug headquarters')
        .limit(4)
        .lean(),
    ]);

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({ success: true, data: { services, categories, companies } });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/services - Public marketplace search & discovery
servicesRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      search,
      category,
      subcategory,
      location,
      pricingModel,
      minPrice,
      maxPrice,
      featured,
      companyId,
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    // Only show services from VERIFIED, active companies
    const verifiedFilter: Record<string, unknown> = {
      verificationStatus: 'VERIFIED',
      isActive: true,
    };
    if (location && location.trim()) {
      const locRegex = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      verifiedFilter.$or = [{ headquarters: locRegex }, { locations: locRegex }];
    }
    const verifiedCompanies = await CompanyModel.find(verifiedFilter).select('_id name').lean();
    const verifiedCompanyIds = verifiedCompanies.map((c) => c._id);

    const filter: Record<string, unknown> = {
      status: 'ACTIVE',
      companyId: { $in: verifiedCompanyIds },
    };

    if (companyId && mongoose.Types.ObjectId.isValid(companyId)) {
      const targetId = new mongoose.Types.ObjectId(companyId);
      const isVerified = verifiedCompanyIds.some((id) => String(id) === String(targetId));
      if (!isVerified) {
        return res.json({
          success: true,
          data: { items: [], total: 0, page: 1, limit: 12, totalPages: 0 },
        });
      }
      filter.companyId = targetId;
    }

    if (category && category.trim()) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.categoryId = new mongoose.Types.ObjectId(category);
      } else {
        const catDoc = await ServiceCategoryModel.findOne({ slug: category.trim() }).select('_id').lean();
        if (catDoc) filter.categoryId = catDoc._id;
        else {
          return res.json({
            success: true,
            data: { items: [], total: 0, page: 1, limit: 12, totalPages: 0 },
          });
        }
      }
    }

    if (subcategory && subcategory.trim()) {
      if (mongoose.Types.ObjectId.isValid(subcategory)) {
        filter.subcategoryId = new mongoose.Types.ObjectId(subcategory);
      } else {
        const subDoc = await ServiceSubcategoryModel.findOne({ slug: subcategory.trim() }).select('_id').lean();
        if (subDoc) filter.subcategoryId = subDoc._id;
      }
    }

    if (pricingModel && ['FIXED', 'STARTING_FROM', 'QUOTATION'].includes(pricingModel)) {
      filter.pricingModel = pricingModel;
    }

    if (minPrice || maxPrice) {
      const priceRange: Record<string, number> = {};
      if (minPrice && !Number.isNaN(Number(minPrice))) priceRange.$gte = Number(minPrice);
      if (maxPrice && !Number.isNaN(Number(maxPrice))) priceRange.$lte = Number(maxPrice);
      if (Object.keys(priceRange).length > 0) filter.price = priceRange;
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingCompanyIds = verifiedCompanies
        .filter((c) => regex.test(c.name))
        .map((c) => c._id);

      filter.$or = [
        { title: regex },
        { shortDescription: regex },
        { detailedDescription: regex },
        ...(matchingCompanyIds.length > 0 ? [{ companyId: { $in: matchingCompanyIds } }] : []),
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const sortStage: Record<string, 1 | -1> =
      sort === 'price_asc'
        ? { price: 1, createdAt: -1 }
        : sort === 'price_desc'
        ? { price: -1, createdAt: -1 }
        : sort === 'relevant'
        ? { isFeatured: -1, bookingCount: -1, ratingAverage: -1 }
        : { createdAt: -1 };

    const [items, total] = await Promise.all([
      ServiceListingModel.find(filter)
        .select('title slug shortDescription pricingModel price currency estimatedDeliveryDays estimatedDeliveryText ratingAverage ratingCount isFeatured companyId categoryId subcategoryId')
        .populate('companyId', 'name slug logoUrl headquarters verificationStatus ratingAverage ratingCount')
        .populate('categoryId', 'name slug icon')
        .populate('subcategoryId', 'name slug')
        .sort(sortStage)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ServiceListingModel.countDocuments(filter),
    ]);

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({
      success: true,
      data: {
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/services/my - Provider's own company services
servicesRouter.get(
  '/my',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const company = await resolveProviderCompany(req.user);
      if (!company) {
        return res.json({ success: true, data: [] });
      }
      const services = await ServiceListingModel.find({ companyId: company._id })
        .populate('categoryId', 'name slug')
        .populate('subcategoryId', 'name slug')
        .sort({ updatedAt: -1 })
        .lean();

      res.json({ success: true, data: services });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/services/:slug - Public service detail
servicesRouter.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const service = await ServiceListingModel.findOne({ slug: req.params.slug })
      .populate('companyId', 'name slug logoUrl headquarters locations verificationStatus introduction practiceAreas ratingAverage ratingCount')
      .populate('categoryId', 'name slug icon')
      .populate('subcategoryId', 'name slug')
      .lean();

    if (!service || service.status !== 'ACTIVE') {
      return next(new AppError('Service listing not found', 404, 'NOT_FOUND'));
    }

    const companyObj = service.companyId as unknown as { _id: mongoose.Types.ObjectId; verificationStatus?: string };
    if (!companyObj || companyObj.verificationStatus !== 'VERIFIED') {
      return next(new AppError('Service listing is unavailable', 404, 'NOT_FOUND'));
    }

    // Fire-and-forget view count increment
    ServiceListingModel.updateOne({ _id: service._id }, { $inc: { viewCount: 1 } }).catch(() => {});

    const [similarServices, reviews] = await Promise.all([
      ServiceListingModel.find({
        _id: { $ne: service._id },
        categoryId: (service.categoryId as unknown as { _id: mongoose.Types.ObjectId })._id,
        status: 'ACTIVE',
      })
        .populate('companyId', 'name slug logoUrl headquarters verificationStatus')
        .populate('categoryId', 'name slug')
        .limit(4)
        .lean(),
      ReviewModel.find({ serviceId: service._id, status: 'PUBLISHED' })
        .populate('customerId', 'fullName')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({
      success: true,
      data: {
        service,
        similarServices,
        reviews,
      },
    });
  } catch (err) {
    next(err);
  }
});

export function isValidServiceImageValue(value: string): boolean {
  if (/^https:\/\//i.test(value)) return value.length <= 500;
  const match = value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match || value.length > 350_000) return false;
  const mime = match[1];
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 250 * 1024) return false;
  if (mime === 'image/png') {
    return buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const serviceCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  catalogueServiceId: z.string().optional(),
  categoryId: z.string().optional(),
  subcategoryId: z.string().optional(),
  isCustom: z.boolean().default(false),
  suggestedCategoryName: z.string().trim().min(2).max(100).optional(),
  shortDescription: z.string().trim().min(10).max(320),
  detailedDescription: z.string().trim().min(20).max(6000),
  scopeOfWork: z.array(z.string().trim()).default([]),
  deliverables: z.array(z.string().trim()).default([]),
  customerRequirements: z.array(z.string().trim()).default([]),
  requiredDocuments: z.array(z.string().trim()).default([]),
  pricingModel: z.enum(['FIXED', 'STARTING_FROM', 'QUOTATION']),
  price: z.number().min(0).optional(),
  currency: z.string().trim().max(10).default('INR'),
  estimatedDeliveryDays: z.number().int().min(1).optional(),
  estimatedDeliveryText: z.string().trim().max(100).optional(),
  faqs: z
    .array(z.object({ question: z.string().trim().min(3), answer: z.string().trim().min(3) }))
    .default([]),
  listingImageUrl: z.string().trim().max(350_000).nullable().optional(),
  locations: z.array(z.string().trim()).default([]),
  publish: z.boolean().default(false),
});

// POST /api/v1/services - Provider creates a service listing
servicesRouter.post(
  '/',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = serviceCreateSchema.safeParse(req.body);
      const hasValidCategory = Boolean(parsed.success && parsed.data.categoryId && mongoose.Types.ObjectId.isValid(parsed.data.categoryId));
      const hasSuggestedCategory = Boolean(parsed.success && parsed.data.suggestedCategoryName);

      if (!parsed.success || (!hasValidCategory && !hasSuggestedCategory)) {
        return next(new AppError('Invalid service listing payload', 400, 'VALIDATION_ERROR', parsed.success ? undefined : parsed.error.flatten()));
      }

      const company = await resolveProviderCompany(req.user);
      if (!company) {
        return next(new AppError('Please register your company profile before creating services', 400, 'COMPANY_REQUIRED'));
      }

      if (parsed.data.pricingModel !== 'QUOTATION' && (parsed.data.price === undefined || parsed.data.price === null)) {
        return next(new AppError('Price is required for fixed or starting-from pricing models', 400, 'PRICE_REQUIRED'));
      }
      if (parsed.data.listingImageUrl && !isValidServiceImageValue(parsed.data.listingImageUrl)) {
        return next(
          new AppError(
            'Service image must be a valid PNG, JPEG, or WebP image (max 250 KB) or HTTPS URL.',
            400,
            'INVALID_IMAGE'
          )
        );
      }

      const slug = await generateUniqueServiceSlug(parsed.data.title);
      // Do not automatically approve unverified legal service claims:
      // Publishing submits for admin review (PENDING_APPROVAL) unless already verified & approved by admin.
      const initialStatus = parsed.data.publish ? 'PENDING_APPROVAL' : 'DRAFT';

      const created = await ServiceListingModel.create({
        ...parsed.data,
        companyId: company._id,
        createdBy: new mongoose.Types.ObjectId(req.user!.id),
        catalogueServiceId:
          parsed.data.catalogueServiceId && mongoose.Types.ObjectId.isValid(parsed.data.catalogueServiceId)
            ? new mongoose.Types.ObjectId(parsed.data.catalogueServiceId)
            : undefined,
        slug,
        categoryId: hasValidCategory ? new mongoose.Types.ObjectId(parsed.data.categoryId!) : undefined,
        subcategoryId:
          parsed.data.subcategoryId && mongoose.Types.ObjectId.isValid(parsed.data.subcategoryId)
            ? new mongoose.Types.ObjectId(parsed.data.subcategoryId)
            : undefined,
        suggestedCategoryStatus: hasSuggestedCategory ? 'PENDING' : 'NONE',
        status: initialStatus,
      });

      if (initialStatus === 'PENDING_APPROVAL') {
        try {
          await notifyAdmins({
            category: 'SERVICE',
            priority: 'NORMAL',
            title: 'New Service Pending Approval',
            description: `Service listing "${created.title}" has been submitted for review.`,
            entityType: 'ServiceListing',
            entityId: String(created._id),
            destinationTab: 'approvals',
            destinationFilter: 'services',
          });
        } catch {
          // Non-fatal
        }
      }

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/services/:id - Provider updates or changes status of their service
servicesRouter.patch(
  '/:id',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid service ID', 400, 'INVALID_ID'));
      }
      const company = await resolveProviderCompany(req.user);
      if (!company) {
        return next(new AppError('Company not found', 404, 'NOT_FOUND'));
      }

      const service = await ServiceListingModel.findById(req.params.id);
      if (!service || String(service.companyId) !== String(company._id)) {
        return next(new AppError('Service not found or access denied', 404, 'NOT_FOUND'));
      }

      const updateSchema = serviceCreateSchema.partial().extend({
        status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'PAUSED', 'ARCHIVED']).optional(),
      });
      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid service update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const updates: Record<string, unknown> = { ...parsed.data };
      const unsetFields: Record<string, 1> = {};
      if (parsed.data.listingImageUrl !== undefined) {
        if (parsed.data.listingImageUrl === null || parsed.data.listingImageUrl === '') {
          delete updates.listingImageUrl;
          unsetFields.listingImageUrl = 1;
        } else if (!isValidServiceImageValue(parsed.data.listingImageUrl)) {
          return next(
            new AppError(
              'Service image must be a valid PNG, JPEG, or WebP image (max 250 KB) or HTTPS URL.',
              400,
              'INVALID_IMAGE'
            )
          );
        }
      }
      if (parsed.data.publish) {
        updates.status = 'PENDING_APPROVAL';
      }
      if (parsed.data.categoryId && mongoose.Types.ObjectId.isValid(parsed.data.categoryId)) {
        updates.categoryId = new mongoose.Types.ObjectId(parsed.data.categoryId);
      }
      if (parsed.data.subcategoryId && mongoose.Types.ObjectId.isValid(parsed.data.subcategoryId)) {
        updates.subcategoryId = new mongoose.Types.ObjectId(parsed.data.subcategoryId);
      }

      const mongoUpdate: Record<string, unknown> = { $set: updates };
      if (Object.keys(unsetFields).length > 0) mongoUpdate.$unset = unsetFields;

      const updated = await ServiceListingModel.findByIdAndUpdate(
        service._id,
        mongoUpdate,
        { new: true }
      );
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/services/:id - Delete draft or archive service with existing bookings
servicesRouter.delete(
  '/:id',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid service ID', 400, 'INVALID_ID'));
      }
      const company = await resolveProviderCompany(req.user);
      if (!company) {
        return next(new AppError('Company not found', 404, 'NOT_FOUND'));
      }

      const service = await ServiceListingModel.findById(req.params.id);
      if (!service || String(service.companyId) !== String(company._id)) {
        return next(new AppError('Service not found or access denied', 404, 'NOT_FOUND'));
      }

      const hasBookings = await BookingModel.exists({ serviceId: service._id });
      if (hasBookings) {
        service.status = 'ARCHIVED';
        await service.save();
        return res.json({ success: true, data: { archived: true, id: service._id } });
      }

      await ServiceListingModel.deleteOne({ _id: service._id });
      res.json({ success: true, data: { deleted: true, id: service._id } });
    } catch (err) {
      next(err);
    }
  }
);
