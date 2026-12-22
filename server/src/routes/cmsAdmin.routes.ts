import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  CmsBlogPostModel,
  CmsContactEnquiryModel,
  CmsFaqModel,
  CmsJobApplicationModel,
  CmsJobOpeningModel,
  CmsLegalPolicyModel,
  CmsMediaModel,
  CmsPageConfigModel,
  CmsPartnerModel,
  CmsPricingPlanModel,
  CmsTestimonialModel,
} from '../models/cms.model.js';
import { ensureDefaultPricingPlansSeeded } from '../services/cmsDemoSeed.service.js';
import { SUBSCRIPTION_FEATURE_CATALOG } from '../config/subscriptionFeatures.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ALLOWED_CMS_IMAGE_MIMES,
  isSafeHttpOrRelativeUrl,
  matchesCmsFileSignature,
  sanitizeRichText,
  toSlug,
} from '../utils/cmsSecurity.js';

export const cmsAdminRouter = Router();
cmsAdminRouter.use(authenticate, requireAdmin);

const MAX_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB

function auditCms(req: Request, action: string, resource: string, resourceId: string, details?: Record<string, unknown>) {
  if (!req.user) return;
  void AuditLogModel.createAuditEntry({
    userId: req.user.id,
    userEmail: req.user.email,
    userRole: req.user.role,
    action,
    resource,
    resourceId,
    details,
    status: 'SUCCESS',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  }).catch(() => {});
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpOrRelativeUrl, { message: 'URL must be a valid relative path or http(s) URL.' });

/* -------------------------------------------------------------------------- */
/* 1. PAGE CONFIGS (HOME, ABOUT, CONTACT)                                     */
/* -------------------------------------------------------------------------- */

cmsAdminRouter.get('/pages/:key', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = req.params.key;
    if (!['home', 'about', 'contact', 'footer', 'settings'].includes(key)) {
      return next(new AppError('Invalid page key', 400, 'INVALID_PAGE_KEY'));
    }
    const page = await CmsPageConfigModel.findOne({ pageKey: key }).lean();
    res.json({ success: true, data: page || { pageKey: key, status: 'DRAFT' } });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.put('/pages/:key', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = req.params.key;
    if (!['home', 'about', 'contact', 'footer', 'settings'].includes(key)) {
      return next(new AppError('Invalid page key', 400, 'INVALID_PAGE_KEY'));
    }

    const schema = z.object({
      status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
      heroEyebrow: z.string().trim().max(120).optional(),
      heroHeading: z.string().trim().max(240).optional(),
      heroDescription: z.string().trim().max(1000).optional(),
      companyIntro: z.string().trim().max(2000).optional(),
      vision: z.string().trim().max(1500).optional(),
      bannerImageUrl: safeUrlSchema.optional(),
      primaryCtaLabel: z.string().trim().max(80).optional(),
      primaryCtaHref: safeUrlSchema.optional(),
      secondaryCtaLabel: z.string().trim().max(80).optional(),
      secondaryCtaHref: safeUrlSchema.optional(),
      serviceHighlights: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(120),
            description: z.string().trim().min(1).max(500),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      usps: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(120),
            description: z.string().trim().min(1).max(500),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      howItWorks: z
        .array(
          z.object({
            stepNumber: z.string().trim().max(10).optional(),
            title: z.string().trim().min(1).max(120),
            description: z.string().trim().min(1).max(500),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      whyLegalPartner: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(120),
            description: z.string().trim().min(1).max(500),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      eyebrow: z.string().trim().max(120).optional(),
      title: z.string().trim().max(240).optional(),
      intro: z.string().trim().max(1500).optional(),
      history: z.string().trim().max(3000).optional(),
      journey: z.string().trim().max(3000).optional(),
      mission: z.string().trim().max(1500).optional(),
      coreValues: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(120),
            description: z.string().trim().min(1).max(500),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      teamMembers: z
        .array(
          z.object({
            name: z.string().trim().min(1).max(120),
            designation: z.string().trim().min(1).max(120),
            bio: z.string().trim().max(600).optional(),
            photoUrl: safeUrlSchema.optional(),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      achievements: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(160),
            description: z.string().trim().min(1).max(600),
            year: z.string().trim().max(20).optional(),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      milestones: z
        .array(
          z.object({
            year: z.string().trim().min(1).max(20),
            title: z.string().trim().min(1).max(160),
            description: z.string().trim().min(1).max(600),
            order: z.number().int().default(0),
            visible: z.boolean().default(true),
          })
        )
        .optional(),
      contactEmail: z.string().trim().email().max(160).optional().or(z.literal('')),
      contactPhone: z.string().trim().max(40).optional(),
      businessAddress: z.string().trim().max(500).optional(),
      businessHours: z.string().trim().max(200).optional(),
      supportInfo: z.string().trim().max(1000).optional(),
      socialLinks: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(60),
            url: safeUrlSchema,
          })
        )
        .optional(),
      siteTitle: z.string().trim().max(120).optional(),
      siteDescription: z.string().trim().max(500).optional(),
      seoTitle: z.string().trim().max(160).optional(),
      seoDescription: z.string().trim().max(500).optional(),
      logoUrl: safeUrlSchema.optional().or(z.literal('')),
      footerDescription: z.string().trim().max(600).optional(),
      footerCopyright: z.string().trim().max(240).optional(),
      footerTagline: z.string().trim().max(240).optional(),
      featureFlags: z
        .object({
          showTestimonials: z.boolean().optional(),
          showBlog: z.boolean().optional(),
          showCareers: z.boolean().optional(),
          showPricing: z.boolean().optional(),
          showAnnouncements: z.boolean().optional(),
        })
        .optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid page content payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const update: Record<string, unknown> = {
      ...parsed.data,
      pageKey: key,
      updatedBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    };
    if (parsed.data.status === 'PUBLISHED') {
      update.publishedAt = new Date();
    }

    const saved = await CmsPageConfigModel.findOneAndUpdate(
      { pageKey: key },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    auditCms(req, 'CMS_PAGE_UPDATED', 'CMS_PAGE', key, { status: saved.status });
    res.json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 2. ADMIN MEDIA LIBRARY                                                     */
/* -------------------------------------------------------------------------- */

cmsAdminRouter.get('/media', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter: Record<string, unknown> = { isArchived: false };
    if (category && category !== 'ALL') filter.category = category;
    if (q) filter.title = { $regex: q, $options: 'i' };

    const items = await CmsMediaModel.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/media', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(1).max(160),
      fileName: z.string().trim().min(1).max(200),
      mimeType: z.string().trim(),
      kind: z.enum(['IMAGE', 'VIDEO_REF']).default('IMAGE'),
      category: z.enum(['BANNER', 'TEAM', 'PARTNER', 'BLOG', 'TESTIMONIAL', 'GENERAL']).default('GENERAL'),
      altText: z.string().trim().max(240).optional(),
      caption: z.string().trim().max(400).optional(),
      contentBase64: z.string().optional(),
      externalUrl: safeUrlSchema.optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid media payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    let sizeBytes = 0;
    let base64Clean: string | undefined;

    if (parsed.data.kind === 'IMAGE') {
      if (!ALLOWED_CMS_IMAGE_MIMES.has(parsed.data.mimeType)) {
        return next(new AppError('Only PNG, JPG, and WebP images are permitted.', 400, 'UNSUPPORTED_FILE_TYPE'));
      }
      if (!parsed.data.contentBase64) {
        return next(new AppError('Image file data is required.', 400, 'VALIDATION_ERROR'));
      }
      base64Clean = parsed.data.contentBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(base64Clean, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_MEDIA_BYTES) {
        return next(new AppError('Image size must be between 1 byte and 2 MB.', 400, 'FILE_TOO_LARGE'));
      }
      if (!matchesCmsFileSignature(parsed.data.mimeType, buffer)) {
        return next(new AppError('Image file content does not match declared MIME type.', 400, 'INVALID_FILE_CONTENT'));
      }
      sizeBytes = buffer.length;
    } else if (!parsed.data.externalUrl) {
      return next(new AppError('A valid http(s) video URL is required for video references.', 400, 'VALIDATION_ERROR'));
    }

    const created = await CmsMediaModel.create({
      title: parsed.data.title,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      sizeBytes,
      kind: parsed.data.kind,
      category: parsed.data.category,
      altText: parsed.data.altText,
      caption: parsed.data.caption,
      contentBase64: base64Clean,
      externalUrl: parsed.data.externalUrl,
      uploadedBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });

    auditCms(req, 'CMS_MEDIA_CREATED', 'CMS_MEDIA', String(created._id), { title: created.title });
    res.status(201).json({
      success: true,
      data: {
        _id: created._id,
        title: created.title,
        fileName: created.fileName,
        mimeType: created.mimeType,
        sizeBytes: created.sizeBytes,
        kind: created.kind,
        category: created.category,
        altText: created.altText,
        caption: created.caption,
        externalUrl: created.externalUrl,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/media/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid media ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      title: z.string().trim().min(1).max(160).optional(),
      altText: z.string().trim().max(240).optional(),
      caption: z.string().trim().max(400).optional(),
      category: z.enum(['BANNER', 'TEAM', 'PARTNER', 'BLOG', 'TESTIMONIAL', 'GENERAL']).optional(),
      isArchived: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid media update payload', 400, 'VALIDATION_ERROR'));
    }
    const updated = await CmsMediaModel.findByIdAndUpdate(req.params.id, { $set: parsed.data }, { new: true });
    if (!updated) return next(new AppError('Media not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_MEDIA_UPDATED', 'CMS_MEDIA', String(updated._id));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 3. BLOG / INSIGHTS & ANNOUNCEMENTS                                         */
/* -------------------------------------------------------------------------- */

const blogSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().max(140).optional(),
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(20).max(30000),
  type: z.enum(['ARTICLE', 'INSIGHT', 'NEWS', 'ANNOUNCEMENT']).default('ARTICLE'),
  category: z.string().trim().min(2).max(80).default('Legal Insights'),
  tags: z.array(z.string().trim()).default([]),
  featuredImageUrl: safeUrlSchema.optional(),
  authorName: z.string().trim().min(2).max(120),
  authorTitle: z.string().trim().max(120).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
});

cmsAdminRouter.get('/blog', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await CmsBlogPostModel.find({ status: { $ne: 'ARCHIVED' } })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/blog', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = blogSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid blog post payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const baseSlug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.title);
    let slug = baseSlug || 'article';
    let i = 1;
    while (await CmsBlogPostModel.exists({ slug })) {
      slug = `${baseSlug}-${i++}`;
    }

    const created = await CmsBlogPostModel.create({
      ...parsed.data,
      slug,
      content: sanitizeRichText(parsed.data.content),
      publishedAt: parsed.data.status === 'PUBLISHED' ? new Date() : undefined,
      createdBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });

    auditCms(req, 'CMS_BLOG_CREATED', 'CMS_BLOG', String(created._id), { title: created.title, status: created.status });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/blog/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid blog ID', 400, 'INVALID_ID'));
    }
    const parsed = blogSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid blog update payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const update: Record<string, unknown> = {
      ...parsed.data,
      updatedBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    };
    if (typeof parsed.data.content === 'string') {
      update.content = sanitizeRichText(parsed.data.content);
    }
    if (parsed.data.status === 'PUBLISHED') {
      update.publishedAt = new Date();
    }
    const updated = await CmsBlogPostModel.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!updated) return next(new AppError('Blog post not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_BLOG_UPDATED', 'CMS_BLOG', String(updated._id), { status: updated.status });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 4. CAREERS & JOB APPLICATIONS                                              */
/* -------------------------------------------------------------------------- */

const careerSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(140).optional(),
  department: z.string().trim().min(2).max(100),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT']).default('FULL_TIME'),
  location: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(8000),
  responsibilities: z.array(z.string().trim()).default([]),
  eligibility: z.array(z.string().trim()).default([]),
  skills: z.array(z.string().trim()).default([]),
  experienceRequired: z.string().trim().min(1).max(120),
  deadline: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED']).default('DRAFT'),
});

cmsAdminRouter.get('/careers', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await CmsJobOpeningModel.find({ status: { $ne: 'ARCHIVED' } })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/careers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = careerSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid career opening payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const baseSlug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.title);
    let slug = baseSlug || 'opening';
    let i = 1;
    while (await CmsJobOpeningModel.exists({ slug })) {
      slug = `${baseSlug}-${i++}`;
    }
    const created = await CmsJobOpeningModel.create({
      ...parsed.data,
      slug,
      deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : undefined,
      publishedAt: parsed.data.status === 'PUBLISHED' ? new Date() : undefined,
      createdBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });
    auditCms(req, 'CMS_CAREER_CREATED', 'CMS_CAREER', String(created._id), { title: created.title });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/careers/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid career ID', 400, 'INVALID_ID'));
    }
    const parsed = careerSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid career update payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const update: Record<string, unknown> = {
      ...parsed.data,
      updatedBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    };
    if (parsed.data.deadline !== undefined) {
      update.deadline = parsed.data.deadline ? new Date(parsed.data.deadline) : null;
    }
    if (parsed.data.status === 'PUBLISHED') {
      update.publishedAt = new Date();
    }
    const updated = await CmsJobOpeningModel.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!updated) return next(new AppError('Career opening not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_CAREER_UPDATED', 'CMS_CAREER', String(updated._id), { status: updated.status });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.get('/applications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') filter.status = status;
    const items = await CmsJobApplicationModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/applications/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid application ID', 400, 'INVALID_ID'));
    }
    const parsed = z
      .object({
        status: z.enum(['NEW', 'SHORTLISTED', 'INTERVIEW', 'REJECTED', 'ARCHIVED']).optional(),
        internalNotes: z.string().trim().max(2000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid application update', 400, 'VALIDATION_ERROR'));
    }
    const updated = await CmsJobApplicationModel.findByIdAndUpdate(req.params.id, { $set: parsed.data }, { new: true });
    if (!updated) return next(new AppError('Application not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_APPLICATION_UPDATED', 'CMS_APPLICATION', String(updated._id), { status: updated.status });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Admin-only authorized resume download
cmsAdminRouter.get('/applications/:id/resume', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid application ID', 400, 'INVALID_ID'));
    }
    const appRecord = await CmsJobApplicationModel.findById(req.params.id).select('+resumeContentBase64').lean();
    if (!appRecord || !appRecord.resumeContentBase64) {
      return next(new AppError('Resume not found', 404, 'NOT_FOUND'));
    }
    const safeName = appRecord.resumeFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const buffer = Buffer.from(appRecord.resumeContentBase64, 'base64');
    auditCms(req, 'CMS_RESUME_DOWNLOADED', 'CMS_APPLICATION', String(appRecord._id));
    res.setHeader('Content-Type', appRecord.resumeMimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 5. CLIENTS & PARTNERS                                                      */
/* -------------------------------------------------------------------------- */

const partnerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  type: z.enum(['CLIENT', 'PARTNER', 'ALLIANCE', 'COLLABORATION']).default('PARTNER'),
  description: z.string().trim().min(5).max(1000),
  logoUrl: safeUrlSchema.optional(),
  websiteUrl: safeUrlSchema.optional(),
  category: z.string().trim().max(80).optional(),
  order: z.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
});

cmsAdminRouter.get('/partners', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await CmsPartnerModel.find({ status: { $ne: 'ARCHIVED' } }).sort({ order: 1, createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/partners', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = partnerSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid partner payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const created = await CmsPartnerModel.create({
      ...parsed.data,
      createdBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });
    auditCms(req, 'CMS_PARTNER_CREATED', 'CMS_PARTNER', String(created._id), { name: created.name });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/partners/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid partner ID', 400, 'INVALID_ID'));
    }
    const parsed = partnerSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid partner update payload', 400, 'VALIDATION_ERROR'));
    }
    const updated = await CmsPartnerModel.findByIdAndUpdate(req.params.id, { $set: parsed.data }, { new: true });
    if (!updated) return next(new AppError('Partner not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_PARTNER_UPDATED', 'CMS_PARTNER', String(updated._id));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 6. COMPANY TESTIMONIALS & SUCCESS STORIES                                  */
/* -------------------------------------------------------------------------- */

const testimonialSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  authorRole: z.string().trim().max(120).optional(),
  companyName: z.string().trim().max(120).optional(),
  storyTitle: z.string().trim().max(160).optional(),
  quote: z.string().trim().min(10).max(2000),
  rating: z.number().int().min(1).max(5).optional(),
  imageUrl: safeUrlSchema.optional(),
  featured: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
});

cmsAdminRouter.get('/testimonials', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await CmsTestimonialModel.find({ status: { $ne: 'ARCHIVED' } })
      .sort({ featured: -1, order: 1, createdAt: -1 })
      .lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/testimonials', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = testimonialSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid testimonial payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const created = await CmsTestimonialModel.create({
      ...parsed.data,
      publishedAt: parsed.data.status === 'PUBLISHED' ? new Date() : undefined,
      createdBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });
    auditCms(req, 'CMS_TESTIMONIAL_CREATED', 'CMS_TESTIMONIAL', String(created._id));
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/testimonials/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid testimonial ID', 400, 'INVALID_ID'));
    }
    const parsed = testimonialSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid testimonial update payload', 400, 'VALIDATION_ERROR'));
    }
    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === 'PUBLISHED') update.publishedAt = new Date();
    const updated = await CmsTestimonialModel.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!updated) return next(new AppError('Testimonial not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_TESTIMONIAL_UPDATED', 'CMS_TESTIMONIAL', String(updated._id));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 7. FAQS                                                                    */
/* -------------------------------------------------------------------------- */

const faqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(3000),
  category: z.string().trim().min(2).max(80).default('General'),
  showOnHome: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
});

cmsAdminRouter.get('/faqs', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await CmsFaqModel.find({ status: { $ne: 'ARCHIVED' } }).sort({ order: 1, createdAt: 1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/faqs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = faqSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid FAQ payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const created = await CmsFaqModel.create({
      ...parsed.data,
      createdBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });
    auditCms(req, 'CMS_FAQ_CREATED', 'CMS_FAQ', String(created._id));
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/faqs/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid FAQ ID', 400, 'INVALID_ID'));
    }
    const parsed = faqSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid FAQ update payload', 400, 'VALIDATION_ERROR'));
    }
    const updated = await CmsFaqModel.findByIdAndUpdate(req.params.id, { $set: parsed.data }, { new: true });
    if (!updated) return next(new AppError('FAQ not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_FAQ_UPDATED', 'CMS_FAQ', String(updated._id));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 8. CONTACT US ENQUIRIES                                                    */
/* -------------------------------------------------------------------------- */

cmsAdminRouter.get('/enquiries', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') filter.status = status;
    const items = await CmsContactEnquiryModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/enquiries/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid enquiry ID', 400, 'INVALID_ID'));
    }
    const parsed = z
      .object({
        status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED']).optional(),
        internalNotes: z.string().trim().max(2000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid enquiry update', 400, 'VALIDATION_ERROR'));
    }
    const updated = await CmsContactEnquiryModel.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          ...parsed.data,
          handledBy: mongoose.Types.ObjectId.isValid(req.user!.id)
            ? new mongoose.Types.ObjectId(req.user!.id)
            : undefined,
        },
      },
      { new: true }
    );
    if (!updated) return next(new AppError('Enquiry not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_ENQUIRY_UPDATED', 'CMS_ENQUIRY', String(updated._id), { status: updated.status });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 9. LEGAL POLICIES (PRIVACY & TERMS WITH DRAFT / VERSION HISTORY)           */
/* -------------------------------------------------------------------------- */

cmsAdminRouter.get('/legal/:type', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const policyType = req.params.type.toUpperCase();
    if (policyType !== 'PRIVACY' && policyType !== 'TERMS') {
      return next(new AppError('Invalid policy type', 400, 'INVALID_POLICY_TYPE'));
    }
    const policy = await CmsLegalPolicyModel.findOne({ policyType }).lean();
    res.json({
      success: true,
      data: policy || {
        policyType,
        title: policyType === 'PRIVACY' ? 'Privacy Policy' : 'Terms of Service',
        status: 'DRAFT',
        version: 0,
        draftSections: [],
        publishedSections: [],
        history: [],
      },
    });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.put('/legal/:type', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const policyType = req.params.type.toUpperCase();
    if (policyType !== 'PRIVACY' && policyType !== 'TERMS') {
      return next(new AppError('Invalid policy type', 400, 'INVALID_POLICY_TYPE'));
    }
    const schema = z.object({
      title: z.string().trim().min(2).max(160),
      effectiveDate: z.string().optional().nullable(),
      draftSections: z
        .array(
          z.object({
            heading: z.string().trim().min(1).max(200),
            body: z.string().trim().min(1).max(8000),
          })
        )
        .min(1),
      action: z.enum(['SAVE_DRAFT', 'SUBMIT_APPROVAL', 'PUBLISH', 'UNPUBLISH']).default('SAVE_DRAFT'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid legal policy payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const existing = await CmsLegalPolicyModel.findOne({ policyType });
    const userObjId = mongoose.Types.ObjectId.isValid(req.user!.id)
      ? new mongoose.Types.ObjectId(req.user!.id)
      : undefined;
    const effectiveDate = parsed.data.effectiveDate ? new Date(parsed.data.effectiveDate) : existing?.effectiveDate;

    if (parsed.data.action === 'PUBLISH') {
      const nextVersion = (existing?.version || 0) + 1;
      const historyEntry = {
        version: nextVersion,
        title: parsed.data.title,
        sections: parsed.data.draftSections,
        effectiveDate,
        publishedAt: new Date(),
        publishedBy: userObjId,
      };
      const saved = await CmsLegalPolicyModel.findOneAndUpdate(
        { policyType },
        {
          $set: {
            policyType,
            title: parsed.data.title,
            effectiveDate,
            draftSections: parsed.data.draftSections,
            publishedSections: parsed.data.draftSections,
            status: 'PUBLISHED',
            version: nextVersion,
            updatedBy: userObjId,
            approvedBy: userObjId,
            publishedAt: new Date(),
          },
          $push: { history: historyEntry },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
      auditCms(req, 'CMS_LEGAL_PUBLISHED', 'CMS_LEGAL', policyType, { version: nextVersion });
      return res.json({ success: true, data: saved });
    }

    const nextStatus =
      parsed.data.action === 'SUBMIT_APPROVAL'
        ? 'PENDING_APPROVAL'
        : 'DRAFT';

    const saved = await CmsLegalPolicyModel.findOneAndUpdate(
      { policyType },
      {
        $set: {
          policyType,
          title: parsed.data.title,
          effectiveDate,
          draftSections: parsed.data.draftSections,
          status: nextStatus,
          updatedBy: userObjId,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    auditCms(req, 'CMS_LEGAL_UPDATED', 'CMS_LEGAL', policyType, { status: nextStatus });
    res.json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 10. PRICING PLANS MANAGEMENT                                               */
/* -------------------------------------------------------------------------- */

const pricingPlanBodySchema = z.object({
  planKey: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(300),
  monthlyPrice: z.string().trim().min(1).max(40),
  yearlyPrice: z.string().trim().min(1).max(40),
  monthlyPeriod: z.string().trim().max(30).optional(),
  yearlyPeriod: z.string().trim().max(30).optional(),
  billingOptions: z.enum(['BOTH', 'MONTHLY_ONLY', 'YEARLY_ONLY', 'CUSTOM']).default('BOTH'),
  features: z.array(z.string().trim().min(1).max(200)).default([]),
  enabledFeatures: z.array(z.string().trim().min(1).max(80)).optional(),
  limits: z.record(z.number().min(0).nullable()).optional(),
  ctaLabel: z.string().trim().min(1).max(60).default('Buy Now'),
  ctaHref: safeUrlSchema.optional().or(z.literal('')),
  highlighted: z.boolean().default(false),
  isEnabled: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(999).default(0),
  disconnectedNote: z.boolean().default(true),
});

cmsAdminRouter.get('/pricing-plans/catalog', async (_req: Request, res: Response) => {
  res.json({ success: true, data: SUBSCRIPTION_FEATURE_CATALOG });
});

cmsAdminRouter.get('/pricing-plans', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDefaultPricingPlansSeeded();
    const plans = await CmsPricingPlanModel.find().sort({ displayOrder: 1, createdAt: 1 }).lean();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.post('/pricing-plans', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = pricingPlanBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid pricing plan payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const baseKey = toSlug(parsed.data.planKey || parsed.data.name) || `plan-${Date.now()}`;
    const existing = await CmsPricingPlanModel.findOne({ planKey: baseKey }).lean();
    const planKey = existing ? `${baseKey}-${Date.now().toString().slice(-4)}` : baseKey;
    const created = await CmsPricingPlanModel.create({
      ...parsed.data,
      planKey,
      ctaHref: parsed.data.ctaHref || undefined,
      updatedBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
    });
    auditCms(req, 'CMS_PRICING_PLAN_CREATED', 'CMS_PRICING_PLAN', String(created._id), { name: created.name });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.patch('/pricing-plans/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid pricing plan ID', 400, 'INVALID_ID'));
    }
    const parsed = pricingPlanBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid pricing plan update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const updated = await CmsPricingPlanModel.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          ...parsed.data,
          ...(parsed.data.ctaHref === '' ? { ctaHref: undefined } : {}),
          updatedBy: mongoose.Types.ObjectId.isValid(req.user!.id) ? new mongoose.Types.ObjectId(req.user!.id) : undefined,
        },
      },
      { new: true }
    );
    if (!updated) return next(new AppError('Pricing plan not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_PRICING_PLAN_UPDATED', 'CMS_PRICING_PLAN', String(updated._id), { name: updated.name });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

cmsAdminRouter.delete('/pricing-plans/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid pricing plan ID', 400, 'INVALID_ID'));
    }
    const deleted = await CmsPricingPlanModel.findByIdAndDelete(req.params.id);
    if (!deleted) return next(new AppError('Pricing plan not found', 404, 'NOT_FOUND'));
    auditCms(req, 'CMS_PRICING_PLAN_DELETED', 'CMS_PRICING_PLAN', req.params.id, { name: deleted.name });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
