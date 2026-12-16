import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ServiceCategoryModel, ServiceSubcategoryModel } from '../models/serviceCategory.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ensureDefaultCategoriesSeeded } from '../services/marketplaceSeed.service.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const categoriesRouter = Router();

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// GET /api/v1/categories - Public list of active categories with subcategories & active service counts
categoriesRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    await ensureDefaultCategoriesSeeded();

    const catFilter = includeInactive
      ? {}
      : { isActive: true, approvalStatus: { $nin: ['PENDING', 'REJECTED'] } };
    const subFilter = includeInactive ? {} : { isActive: true };

    const [categories, subcategories, counts] = await Promise.all([
      ServiceCategoryModel.find(catFilter).sort({ order: 1, name: 1 }).lean(),
      ServiceSubcategoryModel.find(subFilter).sort({ order: 1, name: 1 }).lean(),
      ServiceListingModel.aggregate([
        { $match: { status: 'ACTIVE' } },
        { $group: { _id: '$categoryId', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const c of counts) {
      if (c._id) countMap.set(String(c._id), c.count);
    }

    const subMap = new Map<string, typeof subcategories>();
    for (const sub of subcategories) {
      const key = String(sub.categoryId);
      if (!subMap.has(key)) subMap.set(key, []);
      subMap.get(key)!.push(sub);
    }

    const data = categories.map((cat) => ({
      ...cat,
      serviceCount: countMap.get(String(cat._id)) || 0,
      subcategories: subMap.get(String(cat._id)) || [],
    }));

    if (!includeInactive) {
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    }
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/categories/:slug - Single category with subcategories
categoriesRouter.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDefaultCategoriesSeeded();
    const category = await ServiceCategoryModel.findOne({
      slug: req.params.slug,
      isActive: true,
      approvalStatus: { $nin: ['PENDING', 'REJECTED'] },
    }).lean();
    if (!category) {
      return next(new AppError('Category not found', 404, 'NOT_FOUND'));
    }

    const subcategories = await ServiceSubcategoryModel.find({
      categoryId: category._id,
      isActive: true,
    })
      .sort({ order: 1, name: 1 })
      .lean();

    const serviceCount = await ServiceListingModel.countDocuments({
      categoryId: category._id,
      status: 'ACTIVE',
    });

    res.json({ success: true, data: { ...category, serviceCount, subcategories } });
  } catch (err) {
    next(err);
  }
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(5).max(320),
  icon: z.string().trim().max(40).default('Scale'),
  order: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

// POST /api/v1/categories - Admin create category
categoriesRouter.post('/', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid category payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const slug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.name);
    const existing = await ServiceCategoryModel.findOne({ slug }).lean();
    if (existing) {
      return next(new AppError('Category with this slug already exists', 409, 'DUPLICATE_SLUG'));
    }
    const created = await ServiceCategoryModel.create({ ...parsed.data, slug });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/categories/:id - Admin update category
categoriesRouter.patch('/:id', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid category ID', 400, 'INVALID_ID'));
    }
    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid category update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const updated = await ServiceCategoryModel.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true }
    );
    if (!updated) return next(new AppError('Category not found', 404, 'NOT_FOUND'));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/categories/reorder - Admin bulk reorder categories
categoriesRouter.post('/reorder', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      items: z.array(z.object({ id: z.string(), order: z.number().int().min(0) })).min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid reorder payload', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    await Promise.all(
      parsed.data.items.map((item) =>
        mongoose.Types.ObjectId.isValid(item.id)
          ? ServiceCategoryModel.findByIdAndUpdate(item.id, { order: item.order })
          : Promise.resolve()
      )
    );
    res.json({ success: true, data: { updated: parsed.data.items.length } });
  } catch (err) {
    next(err);
  }
});

const subcategorySchema = z.object({
  categoryId: z.string(),
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(320).optional(),
  order: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

// POST /api/v1/categories/subcategories - Admin create subcategory
categoriesRouter.post('/subcategories', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = subcategorySchema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.categoryId)) {
      return next(new AppError('Invalid subcategory payload', 400, 'VALIDATION_ERROR'));
    }
    const slug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.name);
    const existing = await ServiceSubcategoryModel.findOne({ slug }).lean();
    if (existing) {
      return next(new AppError('Subcategory with this slug already exists', 409, 'DUPLICATE_SLUG'));
    }
    const created = await ServiceSubcategoryModel.create({ ...parsed.data, slug });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/categories/subcategories/:id - Admin update subcategory
categoriesRouter.patch('/subcategories/:id', authenticate, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid subcategory ID', 400, 'INVALID_ID'));
    }
    const parsed = subcategorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid subcategory update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }
    const updated = await ServiceSubcategoryModel.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true }
    );
    if (!updated) return next(new AppError('Subcategory not found', 404, 'NOT_FOUND'));
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/categories/submit - Provider submits a new category for Admin approval
categoriesRouter.post('/submit', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      description: z.string().trim().min(5).max(500),
      icon: z.string().trim().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid category submission', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const slug = toSlug(parsed.data.name);
    const existing = await ServiceCategoryModel.findOne({ slug }).lean();
    if (existing) {
      return next(
        new AppError(
          existing.approvalStatus === 'PENDING'
            ? 'This category is already pending administrator review.'
            : 'A category with this name already exists.',
          409,
          'DUPLICATE_CATEGORY'
        )
      );
    }

    let companyId: mongoose.Types.ObjectId | undefined;
    if (req.user?.companyId && mongoose.Types.ObjectId.isValid(req.user.companyId)) {
      companyId = new mongoose.Types.ObjectId(req.user.companyId);
    } else if (req.user?.id && mongoose.Types.ObjectId.isValid(req.user.id)) {
      const comp = await CompanyModel.findOne({ ownerId: req.user.id }).select('_id').lean();
      if (comp) companyId = comp._id as mongoose.Types.ObjectId;
    }

    const category = await ServiceCategoryModel.create({
      name: parsed.data.name,
      slug,
      description: parsed.data.description,
      icon: parsed.data.icon || 'Scale',
      isActive: false,
      approvalStatus: 'PENDING',
      submittedBy: mongoose.Types.ObjectId.isValid(req.user!.id)
        ? new mongoose.Types.ObjectId(req.user!.id)
        : undefined,
      submittedCompanyId: companyId,
    });

    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});
