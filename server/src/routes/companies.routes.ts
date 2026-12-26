import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { ReviewModel } from '../models/review.model.js';
import { UserModel } from '../models/user.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { notifyAdmins } from '../services/adminNotification.service.js';
import { AppError } from '../middleware/errorHandler.js';

export const companiesRouter = Router();

const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'];

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function generateUniqueCompanySlug(name: string): Promise<string> {
  const base = toSlug(name) || 'legal-provider';
  let slug = base;
  let counter = 1;
  while (await CompanyModel.exists({ slug })) {
    slug = `${base}-${counter++}`;
  }
  return slug;
}

// GET /api/v1/companies - Public directory of VERIFIED & active companies
companiesRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      search,
      category,
      location,
      sort = 'rating',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {
      verificationStatus: 'VERIFIED',
      isActive: true,
    };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { introduction: regex },
        { practiceAreas: regex },
        { headquarters: regex },
      ];
    }

    if (category && mongoose.Types.ObjectId.isValid(category)) {
      filter.categoryIds = new mongoose.Types.ObjectId(category);
    }

    if (location && location.trim()) {
      const locRegex = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        { $or: [{ headquarters: locRegex }, { locations: locRegex }] },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const sortStage: Record<string, 1 | -1> =
      sort === 'name'
        ? { name: 1 }
        : sort === 'newest'
        ? { createdAt: -1 }
        : { ratingAverage: -1, ratingCount: -1, createdAt: -1 };

    const [items, total] = await Promise.all([
      CompanyModel.find(filter)
        .select('name slug logoUrl introduction headquarters locations practiceAreas verificationStatus ratingAverage ratingCount')
        .sort(sortStage)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CompanyModel.countDocuments(filter),
    ]);

    // Attach active service counts per company
    const companyIds = items.map((c) => c._id);
    const serviceCounts = await ServiceListingModel.aggregate([
      { $match: { companyId: { $in: companyIds }, status: 'ACTIVE' } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(serviceCounts.map((s) => [String(s._id), s.count]));

    const enriched = items.map((c) => ({
      ...c,
      activeServicesCount: countMap.get(String(c._id)) || 0,
    }));

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({
      success: true,
      data: {
        items: enriched,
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

// GET /api/v1/companies/me - Provider's own company profile
companiesRouter.get(
  '/me',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let company = null;
      if (req.user!.companyId && mongoose.Types.ObjectId.isValid(req.user!.companyId)) {
        company = await CompanyModel.findById(req.user!.companyId).lean();
      }
      if (!company && mongoose.Types.ObjectId.isValid(req.user!.id)) {
        company = await CompanyModel.findOne({ ownerId: req.user!.id }).lean();
      }
      if (!company) {
        return res.json({ success: true, data: null });
      }
      const memberships = await CompanyMembershipModel.find({ companyId: company._id })
        .populate('userId', 'fullName email role')
        .lean();
      res.json({ success: true, data: { ...company, memberships } });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/companies/:slug - Public verified company profile with active services & reviews
companiesRouter.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const company = await CompanyModel.findOne({ slug: req.params.slug, isActive: true })
      .select('-verificationDocuments -verificationNotes')
      .lean();

    if (!company || company.verificationStatus !== 'VERIFIED') {
      return next(new AppError('Legal service provider not found', 404, 'NOT_FOUND'));
    }

    const [services, reviews] = await Promise.all([
      ServiceListingModel.find({ companyId: company._id, status: 'ACTIVE' })
        .populate('categoryId', 'name slug')
        .populate('subcategoryId', 'name slug')
        .sort({ isFeatured: -1, createdAt: -1 })
        .lean(),
      ReviewModel.find({ companyId: company._id, status: 'PUBLISHED' })
        .populate('customerId', 'fullName')
        .populate('serviceId', 'title slug')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({
      success: true,
      data: {
        company,
        services,
        reviews,
      },
    });
  } catch (err) {
    next(err);
  }
});

const companyUpsertSchema = z.object({
  name: z.string().trim().min(2).max(140),
  legalEntityType: z.string().trim().min(2).max(80).default('Law Firm / LLP'),
  registrationNumber: z.string().trim().max(80).optional(),
  yearEstablished: z.number().int().min(1800).max(2100).optional(),
  registrationCountry: z.string().trim().max(100).optional(),
  registeredAddress: z.string().trim().max(500).optional(),
  introduction: z.string().trim().max(320).optional(),
  description: z.string().trim().max(4000).optional(),
  logoUrl: z.string().trim().max(250000).optional(),
  coverImageUrl: z.string().trim().max(500).optional(),
  headquarters: z.string().trim().min(2).max(120).default('Pending'),
  primaryOfficeAddress: z.string().trim().max(500).optional(),
  city: z.string().trim().max(120).optional(),
  stateProvince: z.string().trim().max(120).optional(),
  country: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(30).optional(),
  locations: z.array(z.string().trim()).default([]),
  contactEmail: z.string().trim().email(),
  contactPhone: z
    .string()
    .trim()
    .refine((val) => val === '' || /^\d{10}$/.test(val), {
      message: 'Please enter a valid 10-digit business phone number.',
    })
    .optional(),
  preferredContactMethod: z.string().trim().max(60).optional(),
  website: z.string().trim().max(240).optional(),
  authorizedRepresentative: z.object({
    name: z.string().trim().min(2).max(80),
    title: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
  }),
  practiceAreas: z.array(z.string().trim()).default([]),
  industriesServed: z.array(z.string().trim()).default([]),
  yearsExperience: z.number().int().min(0).max(200).optional(),
  specializations: z.array(z.string().trim()).default([]),
  languagesSupported: z.array(z.string().trim()).default([]),
  teamSize: z.string().trim().max(60).optional(),
  categoryIds: z.array(z.string()).default([]),
  teamMembers: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(80),
        title: z.string().trim().min(2).max(80),
        practiceArea: z.string().trim().optional(),
        experienceYears: z.number().int().min(0).max(100).optional(),
        bio: z.string().trim().max(600).optional(),
        avatarUrl: z.string().trim().optional(),
        credentials: z.string().trim().max(300).optional(),
      })
    )
    .default([]),
  verificationDocuments: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        documentId: z.string().optional(),
        fileName: z.string().trim().optional(),
      })
    )
    .optional(),
  operatingHours: z.string().trim().max(160).optional(),
  onboardingStep: z.number().int().min(0).max(4).optional(),
  profileCompletion: z.number().int().min(0).max(100).optional(),
});

// PUT /api/v1/companies/me/draft - Idempotent save & resume draft for multi-step onboarding
companiesRouter.put(
  '/me/draft',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.user!.id)) {
        return next(new AppError('Database user account required', 400, 'INVALID_USER'));
      }

      const parsed = companyUpsertSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid draft details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const existing =
        (req.user!.companyId && (await CompanyModel.findById(req.user!.companyId).select('_id').lean())) ||
        (await CompanyModel.findOne({ ownerId: req.user!.id }).select('_id').lean());

      const payload: Record<string, unknown> = { ...parsed.data };
      if (parsed.data.categoryIds) {
        payload.categoryIds = parsed.data.categoryIds
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));
      }
      if (parsed.data.verificationDocuments) {
        payload.verificationDocuments = parsed.data.verificationDocuments.map((d) => ({
          title: d.title,
          documentId:
            d.documentId && mongoose.Types.ObjectId.isValid(d.documentId)
              ? new mongoose.Types.ObjectId(d.documentId)
              : undefined,
          fileName: d.fileName,
          uploadedAt: new Date(),
        }));
      }

      if (existing) {
        const updated = await CompanyModel.findByIdAndUpdate(
          existing._id,
          { $set: payload },
          { new: true }
        );
        return res.json({ success: true, data: updated });
      }

      const draftName = parsed.data.name || `${req.user!.fullName} Legal Practice`;
      const slug = await generateUniqueCompanySlug(draftName);

      const created = await CompanyModel.create({
        name: draftName,
        slug,
        legalEntityType: parsed.data.legalEntityType || 'Law Firm / LLP',
        headquarters: parsed.data.city || parsed.data.headquarters || 'Pending',
        contactEmail: parsed.data.contactEmail || req.user!.email,
        authorizedRepresentative: parsed.data.authorizedRepresentative || {
          name: req.user!.fullName,
          title: 'Authorized Representative',
          email: req.user!.email,
        },
        ...payload,
        ownerId: new mongoose.Types.ObjectId(req.user!.id),
        verificationStatus: 'DRAFT',
      });

      await Promise.all([
        CompanyMembershipModel.findOneAndUpdate(
          { companyId: created._id, userId: new mongoose.Types.ObjectId(req.user!.id) },
          {
            $setOnInsert: {
              companyId: created._id,
              userId: new mongoose.Types.ObjectId(req.user!.id),
              role: 'OWNER',
              title: created.authorizedRepresentative.title,
              status: 'ACTIVE',
            },
          },
          { upsert: true }
        ),
        UserModel.findByIdAndUpdate(req.user!.id, {
          companyId: created._id,
          companyName: created.name,
        }),
      ]);

      return res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/companies - Provider registers their company profile
companiesRouter.post(
  '/',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = companyUpsertSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid company details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      if (!mongoose.Types.ObjectId.isValid(req.user!.id)) {
        return next(new AppError('Database user account required to register a company', 400, 'INVALID_USER'));
      }

      const existing = await CompanyModel.findOne({ ownerId: req.user!.id });
      if (existing) {
        return next(new AppError('You already have a registered company profile', 409, 'DUPLICATE_COMPANY'));
      }

      const slug = await generateUniqueCompanySlug(parsed.data.name);
      const validCategoryIds = parsed.data.categoryIds
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      const company = await CompanyModel.create({
        ...parsed.data,
        slug,
        categoryIds: validCategoryIds,
        ownerId: new mongoose.Types.ObjectId(req.user!.id),
        verificationStatus: 'DRAFT',
      });

      await Promise.all([
        CompanyMembershipModel.create({
          companyId: company._id,
          userId: new mongoose.Types.ObjectId(req.user!.id),
          role: 'OWNER',
          title: parsed.data.authorizedRepresentative.title,
          status: 'ACTIVE',
        }),
        UserModel.findByIdAndUpdate(req.user!.id, {
          companyId: company._id,
          companyName: company.name,
        }),
      ]);

      res.status(201).json({ success: true, data: company });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/companies/me - Update own company profile
companiesRouter.patch(
  '/me',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = companyUpsertSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid company update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const company =
        (req.user!.companyId && (await CompanyModel.findById(req.user!.companyId).select('_id').lean())) ||
        (await CompanyModel.findOne({ ownerId: req.user!.id }).select('_id').lean());

      if (!company) {
        return next(new AppError('Company profile not found', 404, 'NOT_FOUND'));
      }

      const updateData: Record<string, unknown> = { ...parsed.data };
      if (parsed.data.categoryIds) {
        updateData.categoryIds = parsed.data.categoryIds
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));
      }

      const updated = await CompanyModel.findByIdAndUpdate(
        company._id,
        { $set: updateData },
        { new: true }
      );

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/companies/me/submit-verification - Submit company for admin verification
companiesRouter.post(
  '/me/submit-verification',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        registrationNumber: z.string().trim().min(2).max(80).optional(),
        documents: z
          .array(
            z.object({
              title: z.string().trim().min(2).max(140),
              documentId: z.string().optional(),
              fileName: z.string().trim().optional(),
            })
          )
          .default([]),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid verification submission', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const company =
        (req.user!.companyId && (await CompanyModel.findById(req.user!.companyId))) ||
        (await CompanyModel.findOne({ ownerId: req.user!.id }));

      if (!company) {
        return next(new AppError('Please create your company profile first', 404, 'NOT_FOUND'));
      }

      if (parsed.data.registrationNumber) {
        company.registrationNumber = parsed.data.registrationNumber;
      }
      if (parsed.data.documents.length > 0) {
        company.verificationDocuments = parsed.data.documents.map((d) => ({
          title: d.title,
          documentId:
            d.documentId && mongoose.Types.ObjectId.isValid(d.documentId)
              ? new mongoose.Types.ObjectId(d.documentId)
              : undefined,
          fileName: d.fileName,
          uploadedAt: new Date(),
        }));
      }
      company.verificationStatus = 'SUBMITTED';
      await company.save();

      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'PROVIDER_VERIFICATION_SUBMITTED',
          resource: 'COMPANY',
          resourceId: String(company._id),
          details: { companyName: company.name },
          status: 'SUCCESS',
        });
      } catch {
        // Non-fatal
      }

      try {
        await notifyAdmins({
          category: 'PROVIDER',
          priority: 'HIGH',
          title: 'Provider Approval Required',
          description: `${company.name} submitted verification documents for administrative review.`,
          entityType: 'Company',
          entityId: String(company._id),
          destinationTab: 'approvals',
          destinationFilter: 'providers',
        });
      } catch {
        // Non-fatal
      }

      res.json({ success: true, data: company });
    } catch (err) {
      next(err);
    }
  }
);
