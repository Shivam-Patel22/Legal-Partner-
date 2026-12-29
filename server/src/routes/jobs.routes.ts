import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import mongoose, { type FilterQuery } from 'mongoose';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { getUserSubscription } from '../middleware/subscription.middleware.js';
import { CompanyModel } from '../models/company.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { MarketplaceDocumentModel } from '../models/marketplaceDocument.model.js';
import {
  DEFAULT_JOB_CATEGORIES,
  JobApplicationModel,
  JobCategoryModel,
  JobInterviewModel,
  JobPostingModel,
  JobReportModel,
  RecruitmentActivityLogModel,
  normalizeScreeningQuestions,
  type IJobApplication,
  type IJobPosting,
  type JobStatus,
} from '../models/recruitment.model.js';
import { toCsv } from '../utils/practiceDocuments.js';

export const jobsRouter = Router();

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'PLATFORM_ADMIN']);

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => val === '' || /^https?:\/\//i.test(val), {
    message: 'Link must start with http:// or https://',
  })
  .optional();

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

let categorySeedPromise: Promise<void> | null = null;
async function ensureJobCategoriesSeeded(): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  const count = await JobCategoryModel.countDocuments();
  if (count > 0) return;
  if (!categorySeedPromise) {
    categorySeedPromise = (async () => {
      for (let i = 0; i < DEFAULT_JOB_CATEGORIES.length; i++) {
        const name = DEFAULT_JOB_CATEGORIES[i];
        await JobCategoryModel.updateOne(
          { slug: toSlug(name) },
          { $setOnInsert: { name, slug: toSlug(name), isActive: true, displayOrder: i + 1 } },
          { upsert: true }
        );
      }
    })().finally(() => {
      categorySeedPromise = null;
    });
  }
  await categorySeedPromise;
}

function getDefaultMaxActiveJobs(planKey: string | null): number | null {
  if (planKey === 'enterprise') return null;
  if (planKey === 'firm' || planKey === 'business') return 10;
  if (planKey === 'professional') return 3;
  return 1;
}

export function computeEffectiveMaxActiveJobs(
  planKey: string | null | undefined,
  configuredLimit: number | null | undefined
): number | null {
  const normalizedPlan = (planKey || '').trim().toLowerCase();
  if (typeof configuredLimit === 'number' && Number.isFinite(configuredLimit) && configuredLimit >= 0) {
    return configuredLimit;
  }
  if (normalizedPlan === 'enterprise') return null;
  return getDefaultMaxActiveJobs(normalizedPlan || null);
}

async function resolveActiveJobQuota(userId: string, userRole?: string) {
  const sub = await getUserSubscription(userId, userRole);
  const maxActiveJobs = computeEffectiveMaxActiveJobs(sub.planKey, sub.limits?.maxActiveJobs);

  const activeCount = await JobPostingModel.countDocuments({
    employerId: userId,
    status: 'PUBLISHED',
  });

  return {
    planKey: sub.planKey || 'starter',
    planName: sub.planName,
    activeCount,
    maxActiveJobs,
    canPublishMore: maxActiveJobs === null || activeCount < maxActiveJobs,
    canUseScreeningQuestions: ['professional', 'firm', 'enterprise'].includes(sub.planKey || ''),
  };
}

function logRecruitmentActivity(params: {
  actorId: string;
  organizationId?: string;
  jobId?: string;
  applicationId?: string;
  action: string;
  details?: Record<string, unknown>;
}) {
  void RecruitmentActivityLogModel.create({
    actorId: new mongoose.Types.ObjectId(params.actorId),
    ...(params.organizationId && mongoose.Types.ObjectId.isValid(params.organizationId)
      ? { organizationId: new mongoose.Types.ObjectId(params.organizationId) }
      : {}),
    ...(params.jobId && mongoose.Types.ObjectId.isValid(params.jobId)
      ? { jobId: new mongoose.Types.ObjectId(params.jobId) }
      : {}),
    ...(params.applicationId && mongoose.Types.ObjectId.isValid(params.applicationId)
      ? { applicationId: new mongoose.Types.ObjectId(params.applicationId) }
      : {}),
    action: params.action,
    details: params.details,
  }).catch(() => {});
}

/* -------------------------------------------------------------------------- */
/* 1. PUBLIC CATEGORIES & JOB DISCOVERY (Free to browse)                      */
/* -------------------------------------------------------------------------- */

jobsRouter.get('/categories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobCategoriesSeeded();
    const categories = await JobCategoryModel.find({ isActive: true })
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

function parseDeadlineEndOfDay(raw?: string): Date | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  // Date-only values (YYYY-MM-DD) should stay valid through the end of that day in UTC
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const end = new Date(`${trimmed}T23:59:59.999Z`);
    return Number.isNaN(end.getTime()) ? undefined : end;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function getStartOfTodayUtc(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
}

export function buildPublicJobsFilter(
  query: Record<string, unknown>,
  now: Date = new Date()
): FilterQuery<IJobPosting> {
  const startOfToday = getStartOfTodayUtc(now);
  const filter: FilterQuery<IJobPosting> = {
    status: 'PUBLISHED',
    $or: [
      { applicationDeadline: { $exists: false } },
      { applicationDeadline: null },
      { applicationDeadline: { $gte: startOfToday } },
    ],
  };

  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const category = typeof query.category === 'string' ? query.category.trim() : '';
  const location = typeof query.location === 'string' ? query.location.trim() : '';
  const employmentType = typeof query.employmentType === 'string' ? query.employmentType.trim().toUpperCase() : '';
  const workMode = typeof query.workMode === 'string' ? query.workMode.trim().toUpperCase() : '';
  const rawMaxExp = typeof query.maxExperience === 'string' ? query.maxExperience.trim() : '';
  const rawMinSalary = typeof query.minSalary === 'string' ? query.minSalary.trim() : '';

  if (q) {
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [
      {
        $or: [
          { jobTitle: re },
          { companyName: re },
          { location: re },
          { jobCategory: re },
          { requiredSkills: re },
        ],
      },
    ];
  }
  if (category) filter.jobCategory = category;
  if (location) {
    filter.location = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  if (['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE'].includes(employmentType)) {
    filter.employmentType = employmentType;
  }
  if (['ON_SITE', 'REMOTE', 'HYBRID'].includes(workMode)) {
    filter.workMode = workMode;
  }
  if (rawMaxExp !== '') {
    const maxExp = Number(rawMaxExp);
    if (Number.isFinite(maxExp) && maxExp >= 0) {
      filter.experienceMin = { $lte: maxExp };
    }
  }
  if (rawMinSalary !== '') {
    const minSalary = Number(rawMinSalary);
    if (Number.isFinite(minSalary) && minSalary > 0) {
      filter.maxSalary = { $gte: minSalary };
    }
  }

  return filter;
}

jobsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureJobCategoriesSeeded();
    const filter = buildPublicJobsFilter(req.query as Record<string, unknown>);

    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '12'), 10) || 12));
    const sortParam = String(req.query.sort || 'newest');
    const sort: Record<string, 1 | -1> =
      sortParam === 'deadline'
        ? { applicationDeadline: 1, publishedAt: -1 }
        : sortParam === 'salary'
          ? { maxSalary: -1, publishedAt: -1 }
          : { publishedAt: -1, createdAt: -1 };

    const [items, total] = await Promise.all([
      JobPostingModel.find(filter)
        .select('-screeningQuestions')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      JobPostingModel.countDocuments(filter),
    ]);

    const publicItems = items.map((item) => ({
      ...item,
      minSalary: item.showSalary ? item.minSalary : undefined,
      maxSalary: item.showSalary ? item.maxSalary : undefined,
    }));

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      data: publicItems,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 2. EMPLOYER LISTINGS & QUOTA (Authenticated)                               */
/* -------------------------------------------------------------------------- */

const jobBodySchema = z.object({
  jobTitle: z.string().trim().min(2).max(180),
  jobCategory: z.string().trim().min(2).max(100),
  companyName: z.string().trim().min(2).max(180).optional(),
  location: z.string().trim().min(2).max(160),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE']).default('FULL_TIME'),
  workMode: z.enum(['ON_SITE', 'REMOTE', 'HYBRID']).default('ON_SITE'),
  minSalary: z.number().min(0).optional(),
  maxSalary: z.number().min(0).optional(),
  salaryPeriod: z.enum(['MONTHLY', 'ANNUALLY', 'HOURLY']).default('ANNUALLY'),
  showSalary: z.boolean().default(true),
  experienceMin: z.number().min(0).max(50).default(0),
  experienceMax: z.number().min(0).max(60).optional(),
  qualification: z.string().trim().min(2).max(160),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).default([]),
  numberOfOpenings: z.number().int().min(1).max(500).default(1),
  aboutCompany: z.string().trim().max(2000).optional(),
  description: z.string().trim().min(10).max(5000),
  responsibilities: z.string().trim().max(3000).optional(),
  requirements: z.string().trim().max(3000).optional(),
  additionalInstructions: z.string().trim().max(1500).optional(),
  applicationDeadline: z.string().optional(),
  screeningQuestions: z
    .array(
      z.union([
        z.string().trim().min(1).max(240),
        z.object({
          text: z.string().trim().min(1).max(240),
          required: z.boolean().default(false),
        }),
      ])
    )
    .max(10)
    .default([]),
});

jobsRouter.get('/employer/listings', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [listings, quota] = await Promise.all([
      JobPostingModel.find({ employerId: req.user!.id }).sort({ createdAt: -1 }).limit(100).lean(),
      resolveActiveJobQuota(req.user!.id, req.user!.role),
    ]);
    res.json({ success: true, data: { listings, quota } });
  } catch (err) {
    next(err);
  }
});

jobsRouter.post('/employer/listings', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = jobBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Please check required job fields.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const d = parsed.data;
    if (d.minSalary !== undefined && d.maxSalary !== undefined && d.maxSalary < d.minSalary) {
      return next(new AppError('Maximum salary cannot be less than minimum salary.', 400, 'INVALID_SALARY_RANGE'));
    }
    if (d.experienceMax !== undefined && d.experienceMax < d.experienceMin) {
      return next(new AppError('Maximum experience cannot be less than minimum experience.', 400, 'INVALID_EXPERIENCE_RANGE'));
    }

    const company = req.user?.companyId && mongoose.Types.ObjectId.isValid(req.user.companyId)
      ? await CompanyModel.findById(req.user.companyId).select('name logoUrl').lean()
      : null;

    const normalizedQuestions = normalizeScreeningQuestions(d.screeningQuestions);
    if (normalizedQuestions.length > 0) {
      const sub = await getUserSubscription(req.user!.id, req.user!.role);
      if (!['professional', 'firm', 'enterprise'].includes(sub.planKey || '')) {
        return next(
          new AppError(
            'Screening questions require the PROFESSIONAL plan or higher.',
            403,
            'SUBSCRIPTION_FEATURE_LOCKED',
            { requiredPlan: 'professional', featureKey: 'screeningQuestions' }
          )
        );
      }
    }

    const created = await JobPostingModel.create({
      employerId: new mongoose.Types.ObjectId(req.user!.id),
      organizationId: company?._id,
      jobTitle: d.jobTitle,
      jobCategory: d.jobCategory,
      companyName: d.companyName || company?.name || req.user!.fullName || 'Employer',
      companyLogoUrl: company?.logoUrl || undefined,
      location: d.location,
      employmentType: d.employmentType,
      workMode: d.workMode,
      minSalary: d.minSalary,
      maxSalary: d.maxSalary,
      salaryPeriod: d.salaryPeriod,
      showSalary: d.showSalary,
      experienceMin: d.experienceMin,
      experienceMax: d.experienceMax,
      qualification: d.qualification,
      requiredSkills: d.requiredSkills,
      numberOfOpenings: d.numberOfOpenings,
      aboutCompany: d.aboutCompany,
      description: d.description,
      responsibilities: d.responsibilities,
      requirements: d.requirements,
      additionalInstructions: d.additionalInstructions,
      applicationDeadline: parseDeadlineEndOfDay(d.applicationDeadline),
      screeningQuestions: normalizedQuestions,
      status: 'DRAFT',
    });

    logRecruitmentActivity({
      actorId: req.user!.id,
      organizationId: req.user?.companyId,
      jobId: String(created._id),
      action: 'JOB_DRAFT_CREATED',
      details: { jobTitle: created.jobTitle },
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

jobsRouter.patch('/employer/listings/:jobId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId) || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Invalid job ID.', 400, 'INVALID_ID'));
    }
    const parsed = jobBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid job update payload.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    if (
      parsed.data.minSalary !== undefined &&
      parsed.data.maxSalary !== undefined &&
      parsed.data.minSalary > parsed.data.maxSalary
    ) {
      return next(new AppError('Minimum salary cannot exceed maximum salary.', 400, 'VALIDATION_ERROR'));
    }

    const job = await JobPostingModel.findOne({ _id: req.params.jobId, employerId: req.user!.id });
    if (!job) {
      return next(new AppError('Job listing not found or access denied.', 404, 'NOT_FOUND'));
    }

    let normalizedQuestionsUpdate: ReturnType<typeof normalizeScreeningQuestions> | undefined;
    if (parsed.data.screeningQuestions !== undefined) {
      normalizedQuestionsUpdate = normalizeScreeningQuestions(parsed.data.screeningQuestions);
      if (normalizedQuestionsUpdate.length > 0) {
        const sub = await getUserSubscription(req.user!.id, req.user!.role);
        if (!['professional', 'firm', 'enterprise'].includes(sub.planKey || '')) {
          return next(
            new AppError(
              'Screening questions require the PROFESSIONAL plan or higher.',
              403,
              'SUBSCRIPTION_FEATURE_LOCKED',
              { requiredPlan: 'professional', featureKey: 'screeningQuestions' }
            )
          );
        }
      }
    }

    Object.assign(job, {
      ...parsed.data,
      ...(normalizedQuestionsUpdate !== undefined
        ? { screeningQuestions: normalizedQuestionsUpdate }
        : {}),
      ...(parsed.data.applicationDeadline !== undefined
        ? {
            applicationDeadline: parseDeadlineEndOfDay(parsed.data.applicationDeadline),
          }
        : {}),
    });
    await job.save();
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
});

jobsRouter.delete('/employer/listings/:jobId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return next(new AppError('Invalid job ID.', 400, 'INVALID_ID'));
    }
    const job = await JobPostingModel.findOne({ _id: req.params.jobId, employerId: req.user!.id });
    if (!job) {
      return next(new AppError('Job listing not found or access denied.', 404, 'NOT_FOUND'));
    }
    if (job.status !== 'DRAFT') {
      return next(new AppError('Only draft job listings can be deleted. Close published jobs instead to keep applicant history.', 400, 'ONLY_DRAFT_DELETABLE'));
    }
    await job.deleteOne();
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

// Concurrency-safe publishing with subscription active-job quota enforcement
jobsRouter.post('/employer/listings/:jobId/publish', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return next(new AppError('Invalid job ID.', 400, 'INVALID_ID'));
    }

    const job = await JobPostingModel.findOne({ _id: req.params.jobId, employerId: req.user!.id });
    if (!job) {
      return next(new AppError('Job listing not found or access denied.', 404, 'NOT_FOUND'));
    }
    if (job.status === 'PUBLISHED') {
      return res.json({ success: true, data: job });
    }

    const quota = await resolveActiveJobQuota(req.user!.id, req.user!.role);
    if (!quota.canPublishMore) {
      return next(
        new AppError(
          'You have reached the active job posting limit for your current subscription. Upgrade your plan to publish additional vacancies.',
          403,
          'JOB_LIMIT_REACHED',
          quota
        )
      );
    }

    const updated = await JobPostingModel.findOneAndUpdate(
      { _id: job._id, employerId: req.user!.id, status: { $ne: 'PUBLISHED' } },
      { $set: { status: 'PUBLISHED', publishedAt: job.publishedAt || new Date() } },
      { new: true }
    );
    if (!updated) {
      return next(new AppError('Unable to publish job listing.', 409, 'CONFLICT'));
    }

    // Re-check after atomic transition to guard against simultaneous publish requests
    const postQuota = await resolveActiveJobQuota(req.user!.id, req.user!.role);
    if (postQuota.maxActiveJobs !== null && postQuota.activeCount > postQuota.maxActiveJobs) {
      await JobPostingModel.updateOne({ _id: updated._id }, { $set: { status: 'DRAFT' } });
      return next(
        new AppError(
          'You have reached the active job posting limit for your current subscription. Upgrade your plan to publish additional vacancies.',
          403,
          'JOB_LIMIT_REACHED',
          postQuota
        )
      );
    }

    logRecruitmentActivity({
      actorId: req.user!.id,
      organizationId: req.user?.companyId,
      jobId: String(updated._id),
      action: 'JOB_PUBLISHED',
      details: { jobTitle: updated.jobTitle },
    });

    res.json({ success: true, data: updated, quota: postQuota });
  } catch (err) {
    next(err);
  }
});

jobsRouter.patch('/employer/listings/:jobId/status', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z.object({ status: z.enum(['PAUSED', 'PUBLISHED', 'CLOSED', 'FILLED']) }).safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(req.params.jobId) || !mongoose.Types.ObjectId.isValid(req.user!.id)) {
      return next(new AppError('Valid jobId and status required.', 400, 'VALIDATION_ERROR'));
    }

    const job = await JobPostingModel.findOne({ _id: req.params.jobId, employerId: req.user!.id });
    if (!job) return next(new AppError('Job listing not found or access denied.', 404, 'NOT_FOUND'));

    if (job.status === parsed.data.status) {
      return res.json({ success: true, data: job });
    }

    if (parsed.data.status === 'PUBLISHED' && job.status !== 'PUBLISHED') {
      const quota = await resolveActiveJobQuota(req.user!.id, req.user!.role);
      if (!quota.canPublishMore) {
        return next(
          new AppError(
            'You have reached the active job posting limit for your current subscription. Upgrade your plan to publish additional vacancies.',
            403,
            'JOB_LIMIT_REACHED',
            quota
          )
        );
      }
      if (!job.publishedAt) job.publishedAt = new Date();
    }

    job.status = parsed.data.status;
    await job.save();
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 3. CANDIDATE APPLICATIONS                                                  */
/* -------------------------------------------------------------------------- */

jobsRouter.get('/applications/my', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const apps = await JobApplicationModel.find({ candidateId: req.user!.id })
      .populate(
        'jobId',
        'jobTitle jobCategory companyName companyLogoUrl location employmentType workMode description status applicationDeadline minSalary maxSalary salaryPeriod showSalary'
      )
      .select('-internalNotes')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const interviews = await JobInterviewModel.find({ candidateId: req.user!.id })
      .select('-internalNote')
      .sort({ interviewDate: 1 })
      .lean();
    const interviewMap = new Map<string, typeof interviews>();
    for (const iv of interviews) {
      const key = String(iv.applicationId);
      const list = interviewMap.get(key) || [];
      list.push(iv);
      interviewMap.set(key, list);
    }

    res.json({
      success: true,
      data: apps.map((app) => {
        const job = app.jobId as unknown as {
          showSalary?: boolean;
          minSalary?: number;
          maxSalary?: number;
        } | null;
        if (job && !job.showSalary) {
          job.minSalary = undefined;
          job.maxSalary = undefined;
        }
        return {
          ...app,
          interviews: interviewMap.get(String(app._id)) || [],
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

jobsRouter.get('/applications/:applicationId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.applicationId)) {
      return next(new AppError('Invalid application ID.', 400, 'INVALID_ID'));
    }
    const app = await JobApplicationModel.findOne({
      _id: req.params.applicationId,
      candidateId: req.user!.id,
    })
      .populate(
        'jobId',
        'jobTitle jobCategory companyName companyLogoUrl location employmentType workMode description status applicationDeadline minSalary maxSalary salaryPeriod showSalary'
      )
      .select('-internalNotes')
      .lean();

    if (!app) return next(new AppError('Application not found or access denied.', 404, 'NOT_FOUND'));

    const job = app.jobId as unknown as {
      showSalary?: boolean;
      minSalary?: number;
      maxSalary?: number;
    } | null;
    if (job && !job.showSalary) {
      job.minSalary = undefined;
      job.maxSalary = undefined;
    }

    const interviews = await JobInterviewModel.find({
      applicationId: app._id,
      candidateId: req.user!.id,
    })
      .select('-internalNote')
      .sort({ interviewDate: 1 })
      .lean();

    res.json({ success: true, data: { ...app, interviews } });
  } catch (err) {
    next(err);
  }
});

jobsRouter.patch('/applications/:applicationId/withdraw', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.applicationId)) {
      return next(new AppError('Invalid application ID.', 400, 'INVALID_ID'));
    }
    const app = await JobApplicationModel.findOne({
      _id: req.params.applicationId,
      candidateId: req.user!.id,
    });
    if (!app) return next(new AppError('Application not found.', 404, 'NOT_FOUND'));
    if (['SELECTED', 'REJECTED', 'WITHDRAWN'].includes(app.applicationStatus)) {
      return next(new AppError('This application can no longer be withdrawn.', 400, 'CANNOT_WITHDRAW'));
    }
    app.applicationStatus = 'WITHDRAWN';
    await app.save();
    res.json({ success: true, data: app });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 4. EMPLOYER APPLICANT MANAGEMENT, INTERVIEWS & ANALYTICS                   */
/* -------------------------------------------------------------------------- */

jobsRouter.get('/employer/applications', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: FilterQuery<IJobApplication> = { employerId: req.user!.id };
    if (typeof req.query.jobId === 'string' && mongoose.Types.ObjectId.isValid(req.query.jobId)) {
      filter.jobId = req.query.jobId;
    }
    if (typeof req.query.status === 'string' && req.query.status) {
      filter.applicationStatus = req.query.status.toUpperCase();
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const re = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ candidateName: re }, { qualification: re }, { skills: re }];
    }

    const apps = await JobApplicationModel.find(filter)
      .populate('jobId', 'jobTitle companyName status')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: apps });
  } catch (err) {
    next(err);
  }
});

jobsRouter.get('/employer/applications/export', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sub = await getUserSubscription(req.user!.id, req.user!.role);
    if (!sub.enabledFeatures.includes('reportExport')) {
      return next(
        new AppError('CSV applicant export requires the PROFESSIONAL plan or higher.', 403, 'SUBSCRIPTION_FEATURE_LOCKED', {
          requiredPlan: 'professional',
        })
      );
    }
    const apps = await JobApplicationModel.find({ employerId: req.user!.id })
      .populate('jobId', 'jobTitle')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const csv = toCsv(
      ['Reference', 'Candidate', 'Email', 'Phone', 'Job Title', 'Qualification', 'Experience', 'Status', 'Applied On'],
      apps.map((a) => {
        const job = a.jobId as unknown as { jobTitle?: string } | null;
        return [
          a.referenceCode,
          a.candidateName,
          a.email,
          a.phone,
          job?.jobTitle || '',
          a.qualification,
          a.experience,
          a.applicationStatus,
          new Date(a.createdAt).toISOString(),
        ];
      })
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

jobsRouter.patch('/employer/applications/:applicationId/status', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        status: z.enum(['UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'REJECTED']),
      })
      .safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(req.params.applicationId)) {
      return next(new AppError('Valid application ID and status required.', 400, 'VALIDATION_ERROR'));
    }

    const app = await JobApplicationModel.findOne({
      _id: req.params.applicationId,
      employerId: req.user!.id,
    });
    if (!app) return next(new AppError('Application not found or access denied.', 404, 'NOT_FOUND'));

    app.applicationStatus = parsed.data.status;
    await app.save();

    void NotificationModel.create({
      userId: app.candidateId,
      type: 'JOB_APPLICATION_UPDATED',
      title: `Application Status Updated: ${parsed.data.status.replace(/_/g, ' ')}`,
      message: `Your application (${app.referenceCode}) has been updated to ${parsed.data.status.replace(/_/g, ' ')}.`,
      link: '/workspace?tab=applications',
    }).catch(() => {});

    logRecruitmentActivity({
      actorId: req.user!.id,
      jobId: String(app.jobId),
      applicationId: String(app._id),
      action: 'APPLICATION_STATUS_UPDATED',
      details: { status: parsed.data.status },
    });

    res.json({ success: true, data: app });
  } catch (err) {
    next(err);
  }
});

jobsRouter.post('/employer/applications/:applicationId/notes', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z.object({ body: z.string().trim().min(1).max(1000) }).safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(req.params.applicationId)) {
      return next(new AppError('Valid application ID and note body required.', 400, 'VALIDATION_ERROR'));
    }
    const app = await JobApplicationModel.findOne({
      _id: req.params.applicationId,
      employerId: req.user!.id,
    });
    if (!app) return next(new AppError('Application not found or access denied.', 404, 'NOT_FOUND'));

    app.internalNotes.push({
      authorId: new mongoose.Types.ObjectId(req.user!.id),
      authorName: req.user!.fullName || req.user!.email,
      body: parsed.data.body,
      createdAt: new Date(),
    });
    await app.save();
    res.status(201).json({ success: true, data: app.internalNotes });
  } catch (err) {
    next(err);
  }
});

jobsRouter.get('/employer/interviews', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await JobInterviewModel.find({ employerId: req.user!.id })
      .populate('jobId', 'jobTitle')
      .populate('applicationId', 'candidateName referenceCode')
      .sort({ interviewDate: 1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

jobsRouter.post('/employer/interviews', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        applicationId: z.string().min(1),
        interviewDate: z.string().trim().min(4),
        interviewTime: z.string().trim().min(2),
        interviewType: z.enum(['ONLINE', 'OFFLINE']).default('ONLINE'),
        locationOrInstructions: z.string().trim().min(2).max(500),
        internalNote: z.string().trim().max(1000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.applicationId)) {
      return next(new AppError('Valid interview details required.', 400, 'VALIDATION_ERROR'));
    }

    const app = await JobApplicationModel.findOne({
      _id: parsed.data.applicationId,
      employerId: req.user!.id,
    });
    if (!app) return next(new AppError('Application not found or access denied.', 404, 'NOT_FOUND'));

    const iv = await JobInterviewModel.create({
      applicationId: app._id,
      jobId: app.jobId,
      employerId: app.employerId,
      candidateId: app.candidateId,
      interviewDate: parsed.data.interviewDate,
      interviewTime: parsed.data.interviewTime,
      interviewType: parsed.data.interviewType,
      locationOrInstructions: parsed.data.locationOrInstructions,
      internalNote: parsed.data.internalNote,
      status: 'SCHEDULED',
    });

    app.applicationStatus = 'INTERVIEW_SCHEDULED';
    await app.save();

    void NotificationModel.create({
      userId: app.candidateId,
      type: 'INTERVIEW_SCHEDULED',
      title: `Interview Scheduled (${parsed.data.interviewDate} ${parsed.data.interviewTime})`,
      message: `${parsed.data.interviewType} interview scheduled for application ${app.referenceCode}.`,
      link: '/workspace?tab=applications',
    }).catch(() => {});

    res.status(201).json({ success: true, data: iv });
  } catch (err) {
    next(err);
  }
});

jobsRouter.patch('/employer/interviews/:interviewId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.interviewId)) {
      return next(new AppError('Invalid interview ID.', 400, 'INVALID_ID'));
    }

    const parsed = z
      .object({
        interviewDate: z
          .string()
          .trim()
          .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.')
          .optional(),
        interviewTime: z.string().trim().min(2).max(40).optional(),
        interviewType: z.enum(['ONLINE', 'OFFLINE']).optional(),
        locationOrInstructions: z.string().trim().min(2).max(500).optional(),
        internalNote: z.string().trim().max(1000).optional(),
        status: z.enum(['UPDATED', 'COMPLETED', 'CANCELLED']).optional(),
      })
      .refine(
        (d) =>
          d.interviewDate !== undefined ||
          d.interviewTime !== undefined ||
          d.interviewType !== undefined ||
          d.locationOrInstructions !== undefined ||
          d.internalNote !== undefined ||
          d.status !== undefined,
        { message: 'Provide at least one interview field to update.' }
      )
      .safeParse(req.body);

    if (!parsed.success) {
      return next(
        new AppError(
          parsed.error.issues[0]?.message || 'Valid interview update details required.',
          400,
          'VALIDATION_ERROR'
        )
      );
    }

    if (parsed.data.interviewDate) {
      const checkDate = new Date(`${parsed.data.interviewDate}T00:00:00.000Z`);
      if (Number.isNaN(checkDate.getTime()) || checkDate.toISOString().slice(0, 10) !== parsed.data.interviewDate) {
        return next(new AppError('Invalid interview calendar date.', 400, 'INVALID_DATE'));
      }
    }

    const iv = await JobInterviewModel.findOne({
      _id: req.params.interviewId,
      employerId: req.user!.id,
    });
    if (!iv) {
      return next(new AppError('Interview not found or access denied.', 404, 'NOT_FOUND'));
    }
    if (iv.status === 'COMPLETED' || iv.status === 'CANCELLED') {
      return next(
        new AppError(
          `Cannot modify a ${iv.status.toLowerCase()} interview.`,
          409,
          'INVALID_INTERVIEW_STATE'
        )
      );
    }

    const prevSchedule = {
      interviewDate: iv.interviewDate,
      interviewTime: iv.interviewTime,
      interviewType: iv.interviewType,
      locationOrInstructions: iv.locationOrInstructions,
      status: iv.status,
    };

    const scheduleChanged =
      (parsed.data.interviewDate !== undefined && parsed.data.interviewDate !== iv.interviewDate) ||
      (parsed.data.interviewTime !== undefined && parsed.data.interviewTime !== iv.interviewTime) ||
      (parsed.data.interviewType !== undefined && parsed.data.interviewType !== iv.interviewType) ||
      (parsed.data.locationOrInstructions !== undefined &&
        parsed.data.locationOrInstructions !== iv.locationOrInstructions);

    if (parsed.data.interviewDate !== undefined) iv.interviewDate = parsed.data.interviewDate;
    if (parsed.data.interviewTime !== undefined) iv.interviewTime = parsed.data.interviewTime;
    if (parsed.data.interviewType !== undefined) iv.interviewType = parsed.data.interviewType;
    if (parsed.data.locationOrInstructions !== undefined) {
      iv.locationOrInstructions = parsed.data.locationOrInstructions;
    }
    if (parsed.data.internalNote !== undefined) iv.internalNote = parsed.data.internalNote;

    if (parsed.data.status) {
      iv.status = parsed.data.status;
    } else if (scheduleChanged) {
      iv.status = 'UPDATED';
    }

    await iv.save();

    if (scheduleChanged || (parsed.data.status && parsed.data.status !== prevSchedule.status)) {
      void RecruitmentActivityLogModel.create({
        actorId: new mongoose.Types.ObjectId(req.user!.id),
        jobId: iv.jobId,
        applicationId: iv.applicationId,
        action:
          iv.status === 'CANCELLED'
            ? 'INTERVIEW_CANCELLED'
            : iv.status === 'COMPLETED'
              ? 'INTERVIEW_COMPLETED'
              : 'INTERVIEW_RESCHEDULED',
        details: {
          interviewId: String(iv._id),
          previous: prevSchedule,
          updated: {
            interviewDate: iv.interviewDate,
            interviewTime: iv.interviewTime,
            interviewType: iv.interviewType,
            locationOrInstructions: iv.locationOrInstructions,
            status: iv.status,
          },
        },
      }).catch(() => {});

      if (iv.status === 'UPDATED') {
        void NotificationModel.create({
          userId: iv.candidateId,
          type: 'INTERVIEW_UPDATED',
          title: `Interview Rescheduled (${iv.interviewDate} ${iv.interviewTime})`,
          message: `Your ${iv.interviewType.toLowerCase()} interview has been updated to ${iv.interviewDate} at ${iv.interviewTime}. ${iv.locationOrInstructions}`,
          link: '/workspace?tab=applications',
        }).catch(() => {});
      } else if (iv.status === 'CANCELLED') {
        void NotificationModel.create({
          userId: iv.candidateId,
          type: 'INTERVIEW_CANCELLED',
          title: 'Interview Cancelled',
          message: `Your scheduled interview on ${iv.interviewDate} at ${iv.interviewTime} was cancelled.`,
          link: '/workspace?tab=applications',
        }).catch(() => {});
      }
    }

    res.json({ success: true, data: iv });
  } catch (err) {
    next(err);
  }
});

jobsRouter.delete('/employer/interviews/:interviewId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.interviewId)) {
      return next(new AppError('Invalid interview ID.', 400, 'INVALID_ID'));
    }
    const iv = await JobInterviewModel.findOneAndUpdate(
      { _id: req.params.interviewId, employerId: req.user!.id },
      { $set: { status: 'CANCELLED' } },
      { new: true }
    );
    if (!iv) return next(new AppError('Interview not found or access denied.', 404, 'NOT_FOUND'));

    void NotificationModel.create({
      userId: iv.candidateId,
      type: 'INTERVIEW_CANCELLED',
      title: 'Interview Cancelled',
      message: `Your scheduled interview on ${iv.interviewDate} at ${iv.interviewTime} was cancelled.`,
      link: '/workspace?tab=applications',
    }).catch(() => {});

    res.json({ success: true, data: iv });
  } catch (err) {
    next(err);
  }
});

jobsRouter.get('/employer/analytics', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employerObjId = new mongoose.Types.ObjectId(req.user!.id);
    const [totalJobs, activeJobs, totalApplications, interviewsScheduled, byStatus] = await Promise.all([
      JobPostingModel.countDocuments({ employerId: employerObjId }),
      JobPostingModel.countDocuments({ employerId: employerObjId, status: 'PUBLISHED' }),
      JobApplicationModel.countDocuments({ employerId: employerObjId }),
      JobInterviewModel.countDocuments({ employerId: employerObjId, status: { $in: ['SCHEDULED', 'UPDATED'] } }),
      JobApplicationModel.aggregate([
        { $match: { employerId: employerObjId } },
        { $group: { _id: '$applicationStatus', count: { $sum: 1 } } },
      ]),
    ]);
    res.json({
      success: true,
      data: { totalJobs, activeJobs, totalApplications, interviewsScheduled, byStatus },
    });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 5. ADMIN MODERATION & CATEGORY MANAGEMENT                                  */
/* -------------------------------------------------------------------------- */

jobsRouter.get('/admin/listings', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
    const filter: FilterQuery<IJobPosting> = {};
    if (status) filter.status = status as JobStatus;
    const listings = await JobPostingModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: listings });
  } catch (err) {
    next(err);
  }
});

jobsRouter.patch('/admin/listings/:jobId/status', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z
      .object({
        status: z.enum(['PUBLISHED', 'REJECTED', 'PAUSED', 'CLOSED']),
        rejectionReason: z.string().trim().max(500).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return next(new AppError('Valid jobId and status required.', 400, 'VALIDATION_ERROR'));
    }
    const job = await JobPostingModel.findByIdAndUpdate(
      req.params.jobId,
      {
        $set: {
          status: parsed.data.status,
          ...(parsed.data.status === 'PUBLISHED' ? { publishedAt: new Date() } : {}),
          ...(parsed.data.rejectionReason ? { rejectionReason: parsed.data.rejectionReason } : {}),
        },
      },
      { new: true }
    );
    if (!job) return next(new AppError('Job not found.', 404, 'NOT_FOUND'));
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
});

jobsRouter.get('/admin/reports', authenticate, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reports = await JobReportModel.find()
      .populate('jobId', 'jobTitle companyName status')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
});

jobsRouter.post('/admin/categories', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z.object({ name: z.string().trim().min(2).max(100) }).safeParse(req.body);
    if (!parsed.success) return next(new AppError('Valid category name required.', 400, 'VALIDATION_ERROR'));
    const created = await JobCategoryModel.create({
      name: parsed.data.name,
      slug: toSlug(parsed.data.name),
      isActive: true,
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/* 6. PUBLIC JOB DETAILS, APPLY & REPORT (Must be mounted AFTER static paths) */
/* -------------------------------------------------------------------------- */

jobsRouter.get('/:jobId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return next(new AppError('Invalid job ID.', 400, 'INVALID_ID'));
    }
    const job = await JobPostingModel.findById(req.params.jobId).lean();
    if (!job) return next(new AppError('Job listing not found.', 404, 'NOT_FOUND'));

    const isPublic =
      job.status === 'PUBLISHED' &&
      (!job.applicationDeadline || new Date(job.applicationDeadline).getTime() >= getStartOfTodayUtc().getTime());
    const isOwnerOrAdmin =
      req.user && (String(job.employerId) === req.user.id || ADMIN_ROLES.has(req.user.role));

    if (!isPublic && !isOwnerOrAdmin) {
      return next(new AppError('This job vacancy is no longer accepting applications.', 404, 'JOB_UNAVAILABLE'));
    }

    if (isPublic) {
      void JobPostingModel.updateOne({ _id: job._id }, { $inc: { viewsCount: 1 } }).catch(() => {});
    }

    res.json({
      success: true,
      data: {
        ...job,
        minSalary: job.showSalary ? job.minSalary : undefined,
        maxSalary: job.showSalary ? job.maxSalary : undefined,
      },
    });
  } catch (err) {
    next(err);
  }
});

const applySchema = z.object({
  candidateName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(6).max(40),
  location: z.string().trim().min(2).max(160),
  qualification: z.string().trim().min(2).max(200),
  experience: z.string().trim().min(1).max(120),
  skills: z.array(z.string().trim().min(1).max(60)).default([]),
  coverLetter: z.string().trim().max(3000).optional(),
  resumeUrl: safeHttpUrlSchema,
  resumeDocumentId: z.string().trim().optional(),
  portfolioUrl: safeHttpUrlSchema,
  consent: z.boolean().refine((v) => v === true, {
    message: 'You must consent to sharing your application details with the employer.',
  }),
  screeningAnswers: z
    .array(z.object({ question: z.string().trim(), answer: z.string().trim().max(800) }))
    .default([]),
});

jobsRouter.post('/:jobId/apply', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return next(new AppError('Invalid job ID.', 400, 'INVALID_ID'));
    }
    const parsed = applySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Please complete all required application fields.', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const job = await JobPostingModel.findById(req.params.jobId);
    if (!job || job.status !== 'PUBLISHED') {
      return next(new AppError('This job vacancy is no longer open for applications.', 400, 'JOB_CLOSED'));
    }
    if (job.applicationDeadline && new Date(job.applicationDeadline).getTime() < getStartOfTodayUtc().getTime()) {
      return next(new AppError('The application deadline for this job has passed.', 400, 'JOB_EXPIRED'));
    }

    const existing = await JobApplicationModel.findOne({ jobId: job._id, candidateId: req.user!.id }).lean();
    if (existing) {
      return next(new AppError('You have already applied for this job.', 409, 'DUPLICATE_APPLICATION'));
    }

    const jobQuestions = normalizeScreeningQuestions(job.screeningQuestions);
    const allowedQuestionTexts = new Set(jobQuestions.map((q) => q.text));
    const answerMap = new Map<string, string>();
    for (const entry of parsed.data.screeningAnswers) {
      const qText = entry.question.trim();
      if (allowedQuestionTexts.has(qText)) {
        answerMap.set(qText, entry.answer.trim());
      }
    }

    for (let i = 0; i < jobQuestions.length; i++) {
      const q = jobQuestions[i];
      if (q.required && !answerMap.get(q.text)) {
        return next(
          new AppError(
            `Please answer required screening question ${i + 1}: ${q.text}`,
            400,
            'SCREENING_ANSWER_REQUIRED'
          )
        );
      }
    }

    const sanitizedAnswers = jobQuestions
      .map((q) => ({ question: q.text, answer: answerMap.get(q.text) || '' }))
      .filter((a) => a.answer.length > 0);

    let resumeDocObjectId: mongoose.Types.ObjectId | undefined;
    if (parsed.data.resumeDocumentId) {
      if (!mongoose.Types.ObjectId.isValid(parsed.data.resumeDocumentId)) {
        return next(new AppError('Invalid resume document ID.', 400, 'INVALID_ID'));
      }
      const resumeDoc = await MarketplaceDocumentModel.findById(parsed.data.resumeDocumentId)
        .select('ownerId visibility')
        .lean();
      if (!resumeDoc) {
        return next(new AppError('Uploaded resume document not found.', 404, 'NOT_FOUND'));
      }
      if (String(resumeDoc.ownerId) !== req.user!.id) {
        return next(new AppError('You can only attach a resume uploaded by your account.', 403, 'FORBIDDEN'));
      }
      if (resumeDoc.visibility !== 'JOB_RESUME') {
        return next(new AppError('Selected document is not a valid job resume upload.', 400, 'INVALID_RESUME_DOCUMENT'));
      }
      resumeDocObjectId = resumeDoc._id;
    }

    const referenceCode = `APP-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const app = await JobApplicationModel.create({
      referenceCode,
      jobId: job._id,
      employerId: job.employerId,
      organizationId: job.organizationId,
      candidateId: new mongoose.Types.ObjectId(req.user!.id),
      candidateName: parsed.data.candidateName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      location: parsed.data.location,
      qualification: parsed.data.qualification,
      experience: parsed.data.experience,
      skills: parsed.data.skills,
      coverLetter: parsed.data.coverLetter,
      resumeUrl: parsed.data.resumeUrl || undefined,
      resumeDocumentId: resumeDocObjectId,
      portfolioUrl: parsed.data.portfolioUrl || undefined,
      screeningAnswers: sanitizedAnswers,
      consent: true,
      applicationStatus: 'APPLIED',
    });

    await JobPostingModel.updateOne({ _id: job._id }, { $inc: { applicationCount: 1 } });

    void NotificationModel.create({
      userId: job.employerId,
      type: 'JOB_APPLICATION_RECEIVED',
      title: `New Application: ${job.jobTitle}`,
      message: `${app.candidateName} applied (${referenceCode}).`,
      link: '/workspace?tab=invoices',
    }).catch(() => {});

    void NotificationModel.create({
      userId: app.candidateId,
      type: 'JOB_APPLICATION_SUBMITTED',
      title: `Application Submitted: ${job.jobTitle}`,
      message: `Your application (${referenceCode}) was sent to ${job.companyName}.`,
      link: '/workspace?tab=applications',
    }).catch(() => {});

    logRecruitmentActivity({
      actorId: req.user!.id,
      jobId: String(job._id),
      applicationId: String(app._id),
      action: 'APPLICATION_SUBMITTED',
      details: { referenceCode },
    });

    res.status(201).json({
      success: true,
      data: {
        referenceCode: app.referenceCode,
        jobTitle: job.jobTitle,
        applicationStatus: app.applicationStatus,
        createdAt: app.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

jobsRouter.post('/:jobId/report', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = z.object({ reason: z.string().trim().min(5).max(800) }).safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      return next(new AppError('Valid job ID and reason required.', 400, 'VALIDATION_ERROR'));
    }
    const existing = await JobReportModel.findOne({ jobId: req.params.jobId, reportedBy: req.user!.id }).lean();
    if (existing) {
      return res.json({ success: true, data: { alreadyReported: true } });
    }
    await JobReportModel.create({
      jobId: new mongoose.Types.ObjectId(req.params.jobId),
      reportedBy: new mongoose.Types.ObjectId(req.user!.id),
      reason: parsed.data.reason,
    });
    await JobPostingModel.updateOne({ _id: req.params.jobId }, { $inc: { reportsCount: 1 } });
    res.status(201).json({ success: true, data: { reported: true } });
  } catch (err) {
    next(err);
  }
});
