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
import { AppError } from '../middleware/errorHandler.js';
import { accountUpdateRateLimiter } from '../utils/rateLimiter.js';
import { ALLOWED_RESUME_MIMES, matchesCmsFileSignature } from '../utils/cmsSecurity.js';
import {
  ensureDefaultPricingPlansSeeded,
  ensureDemoInsightsSeeded,
  ensureDemoTestimonialsSeeded,
} from '../services/cmsDemoSeed.service.js';

export const cmsRouter = Router();

const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB

// GET /api/v1/cms/pages/:key - Public page config (home | about | contact | footer | settings)
cmsRouter.get('/pages/:key', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = req.params.key;
    if (!['home', 'about', 'contact', 'footer', 'settings'].includes(key)) {
      return next(new AppError('Invalid page key', 400, 'INVALID_PAGE_KEY'));
    }
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: { configured: false, intentionallyUnpublished: false, page: null } });
    }
    const page = await CmsPageConfigModel.findOne({ pageKey: key }).lean();
    if (!page) {
      return res.json({ success: true, data: { configured: false, intentionallyUnpublished: false, page: null } });
    }
    if (page.status !== 'PUBLISHED') {
      return res.json({ success: true, data: { configured: true, intentionallyUnpublished: true, page: null } });
    }
    res.json({ success: true, data: { configured: true, intentionallyUnpublished: false, page } });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/media/:id/file - Serve public non-archived image media
cmsRouter.get('/media/:id/file', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid media ID', 400, 'INVALID_ID'));
    }
    const media = await CmsMediaModel.findOne({ _id: req.params.id, isArchived: false, kind: 'IMAGE' })
      .select('+contentBase64')
      .lean();
    if (!media || !media.contentBase64) {
      return next(new AppError('Media not found', 404, 'NOT_FOUND'));
    }
    const buffer = Buffer.from(media.contentBase64, 'base64');
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/blog - Public published blog articles & announcements
cmsRouter.get('/blog', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: { items: [], total: 0, page: 1, limit: 12 } });
    }
    await ensureDemoInsightsSeeded();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';

    const filter: Record<string, unknown> = { status: 'PUBLISHED' };
    if (category && category !== 'ALL') filter.category = category;
    if (type && type !== 'ALL') filter.type = type;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { excerpt: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      CmsBlogPostModel.find(filter)
        .select('-content')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CmsBlogPostModel.countDocuments(filter),
    ]);

    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json({ success: true, data: { items, total, page, limit } });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/blog/:slug - Public published article detail
cmsRouter.get('/blog/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDemoInsightsSeeded();
    const post = await CmsBlogPostModel.findOne({
      slug: req.params.slug.toLowerCase(),
      status: 'PUBLISHED',
    }).lean();
    if (!post) {
      return next(new AppError('Article not found', 404, 'NOT_FOUND'));
    }
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/careers - Public published job & internship openings
cmsRouter.get('/careers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: [] });
    }
    await ensureDemoTestimonialsSeeded();
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const filter: Record<string, unknown> = { status: 'PUBLISHED' };
    if (type && type !== 'ALL') filter.employmentType = type;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { department: { $regex: q, $options: 'i' } },
        { location: { $regex: q, $options: 'i' } },
      ];
    }

    const items = await CmsJobOpeningModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/careers/:slug - Public published opening detail
cmsRouter.get('/careers/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const opening = await CmsJobOpeningModel.findOne({
      slug: req.params.slug.toLowerCase(),
      status: 'PUBLISHED',
    }).lean();
    if (!opening) {
      return next(new AppError('Career opening not found or no longer accepting applications', 404, 'NOT_FOUND'));
    }
    res.json({ success: true, data: opening });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/cms/careers/:slug/apply - Public job/internship application with private CV upload
cmsRouter.post('/careers/:slug/apply', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip || 'unknown';
    const limit = accountUpdateRateLimiter.check(`careers:apply:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return next(new AppError('Too many application submissions. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED'));
    }

    const opening = await CmsJobOpeningModel.findOne({ slug: req.params.slug.toLowerCase() }).lean();
    if (!opening || opening.status !== 'PUBLISHED') {
      return next(new AppError('This opening is closed or unavailable for applications.', 400, 'OPENING_CLOSED'));
    }
    if (opening.deadline && new Date(opening.deadline).getTime() < Date.now()) {
      return next(new AppError('The application deadline for this opening has passed.', 400, 'DEADLINE_PASSED'));
    }

    const schema = z.object({
      applicantName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().min(7).max(25),
      qualifications: z.string().trim().min(2).max(500),
      experience: z.string().trim().min(1).max(500),
      coverLetter: z.string().trim().max(3000).optional(),
      resumeFileName: z.string().trim().min(1).max(200),
      resumeMimeType: z.string().trim(),
      resumeContentBase64: z.string().min(4),
      privacyAccepted: z.literal(true, {
        errorMap: () => ({ message: 'Privacy acknowledgement is required.' }),
      }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid application details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (!ALLOWED_RESUME_MIMES.has(parsed.data.resumeMimeType)) {
      return next(new AppError('Resume must be a valid PDF or DOCX file.', 400, 'UNSUPPORTED_FILE_TYPE'));
    }

    const base64Clean = parsed.data.resumeContentBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_RESUME_BYTES) {
      return next(new AppError('Resume file size must be between 1 byte and 2 MB.', 400, 'FILE_TOO_LARGE'));
    }
    if (!matchesCmsFileSignature(parsed.data.resumeMimeType, buffer)) {
      return next(new AppError('Resume file content does not match PDF or DOCX format.', 400, 'INVALID_FILE_CONTENT'));
    }

    const existingApp = await CmsJobApplicationModel.findOne({
      openingId: opening._id,
      email: parsed.data.email.toLowerCase(),
      status: { $ne: 'ARCHIVED' },
    }).lean();
    if (existingApp) {
      return next(new AppError('You have already applied for this opening.', 409, 'DUPLICATE_APPLICATION'));
    }

    const appRecord = await CmsJobApplicationModel.create({
      openingId: opening._id,
      openingTitle: opening.title,
      applicantName: parsed.data.applicantName,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      qualifications: parsed.data.qualifications,
      experience: parsed.data.experience,
      coverLetter: parsed.data.coverLetter,
      resumeFileName: parsed.data.resumeFileName,
      resumeMimeType: parsed.data.resumeMimeType,
      resumeSizeBytes: buffer.length,
      resumeContentBase64: base64Clean,
      privacyAccepted: true,
      status: 'NEW',
    });

    res.status(201).json({
      success: true,
      data: {
        _id: appRecord._id,
        openingTitle: appRecord.openingTitle,
        createdAt: appRecord.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/cms/contact-enquiries - Public Contact Us enquiry submission
cmsRouter.post('/contact-enquiries', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip || 'unknown';
    const limit = accountUpdateRateLimiter.check(`contact:enquiry:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return next(new AppError('Too many enquiries submitted. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED'));
    }

    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().max(25).optional(),
      subject: z.string().trim().min(2).max(200),
      message: z.string().trim().min(10).max(4000),
      privacyAccepted: z
        .boolean()
        .refine((v) => v === true, { message: 'Privacy policy acknowledgement is required.' })
        .default(true),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Please complete all required contact fields.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const recentDup = await CmsContactEnquiryModel.findOne({
      email: parsed.data.email.toLowerCase(),
      subject: parsed.data.subject,
      createdAt: { $gte: new Date(Date.now() - 2 * 60 * 1000) },
    }).lean();
    if (recentDup) {
      return next(new AppError('A similar enquiry was already submitted recently.', 409, 'DUPLICATE_ENQUIRY'));
    }

    const created = await CmsContactEnquiryModel.create({
      ...parsed.data,
      email: parsed.data.email.toLowerCase(),
      status: 'NEW',
    });

    res.status(201).json({
      success: true,
      data: {
        _id: created._id,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/partners - Public published clients & partners
cmsRouter.get('/partners', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: [] });
    }
    await ensureDemoTestimonialsSeeded();
    const items = await CmsPartnerModel.find({ status: 'PUBLISHED' }).sort({ order: 1, createdAt: -1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/testimonials - Public published company testimonials
cmsRouter.get('/testimonials', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: [] });
    }
    await ensureDemoTestimonialsSeeded();
    const items = await CmsTestimonialModel.find({ status: 'PUBLISHED' })
      .sort({ featured: -1, order: 1, publishedAt: -1, createdAt: -1 })
      .lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/faqs - Public published FAQs
cmsRouter.get('/faqs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: { configured: false, items: [] } });
    }
    const totalCount = await CmsFaqModel.countDocuments();
    if (totalCount === 0) {
      return res.json({ success: true, data: { configured: false, items: [] } });
    }
    const filter: Record<string, unknown> = { status: 'PUBLISHED' };
    if (req.query.homeOnly === 'true') {
      filter.showOnHome = true;
    }
    const items = await CmsFaqModel.find(filter).sort({ order: 1, createdAt: 1 }).lean();
    res.json({ success: true, data: { configured: true, items } });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/legal/:type - Public published Privacy Policy or Terms of Service
cmsRouter.get('/legal/:type', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const policyType = req.params.type.toUpperCase();
    if (policyType !== 'PRIVACY' && policyType !== 'TERMS') {
      return next(new AppError('Invalid legal policy type', 400, 'INVALID_POLICY_TYPE'));
    }
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: { configured: false, intentionallyUnpublished: false, policy: null } });
    }
    const record = await CmsLegalPolicyModel.findOne({ policyType }).lean();
    if (!record) {
      return res.json({ success: true, data: { configured: false, intentionallyUnpublished: false, policy: null } });
    }
    if (record.status !== 'PUBLISHED' || !record.publishedSections?.length) {
      return res.json({ success: true, data: { configured: true, intentionallyUnpublished: true, policy: null } });
    }
    res.json({
      success: true,
      data: {
        configured: true,
        intentionallyUnpublished: false,
        policy: {
          title: record.title,
          effectiveDate: record.effectiveDate,
          sections: record.publishedSections,
          version: record.version,
          publishedAt: record.publishedAt,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/cms/pricing-plans - Public enabled provider subscription plans
cmsRouter.get('/pricing-plans', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: [] });
    }
    await ensureDefaultPricingPlansSeeded();
    const plans = await CmsPricingPlanModel.find({ isEnabled: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
});
