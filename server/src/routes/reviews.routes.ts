import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ReviewModel, ListingReportModel } from '../models/review.model.js';
import { BookingModel } from '../models/booking.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { CompanyModel } from '../models/company.model.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';

export const reviewsRouter = Router();

async function recomputeRatings(serviceId: mongoose.Types.ObjectId, companyId: mongoose.Types.ObjectId) {
  const [svcAgg, compAgg] = await Promise.all([
    ReviewModel.aggregate([
      { $match: { serviceId, status: 'PUBLISHED' } },
      { $group: { _id: null, avg: { $avg: '$overallRating' }, count: { $sum: 1 } } },
    ]),
    ReviewModel.aggregate([
      { $match: { companyId, status: 'PUBLISHED' } },
      { $group: { _id: null, avg: { $avg: '$overallRating' }, count: { $sum: 1 } } },
    ]),
  ]);

  await Promise.all([
    ServiceListingModel.updateOne(
      { _id: serviceId },
      {
        ratingAverage: svcAgg[0] ? Number(svcAgg[0].avg.toFixed(2)) : 0,
        ratingCount: svcAgg[0]?.count || 0,
      }
    ),
    CompanyModel.updateOne(
      { _id: companyId },
      {
        ratingAverage: compAgg[0] ? Number(compAgg[0].avg.toFixed(2)) : 0,
        ratingCount: compAgg[0]?.count || 0,
      }
    ),
  ]);
}

// POST /api/v1/reviews - Customer submits review for a COMPLETED booking
reviewsRouter.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      bookingId: z.string(),
      overallRating: z.number().int().min(1).max(5),
      serviceRating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(10).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.bookingId)) {
      return next(new AppError('Invalid review payload', 400, 'VALIDATION_ERROR', parsed.success ? undefined : parsed.error.flatten()));
    }

    const booking = await BookingModel.findById(parsed.data.bookingId);
    if (!booking) {
      return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
    }

    if (String(booking.customerId) !== req.user!.id) {
      return next(new AppError('Only the booking customer can submit a review', 403, 'FORBIDDEN'));
    }

    if (booking.status !== 'COMPLETED') {
      return next(new AppError('Reviews can only be submitted after booking completion', 400, 'BOOKING_NOT_COMPLETED'));
    }

    const existing = await ReviewModel.findOne({ bookingId: booking._id });
    if (existing) {
      return next(new AppError('A review has already been submitted for this booking', 409, 'DUPLICATE_REVIEW'));
    }

    const review = await ReviewModel.create({
      bookingId: booking._id,
      serviceId: booking.serviceId,
      companyId: booking.companyId,
      customerId: booking.customerId,
      overallRating: parsed.data.overallRating,
      serviceRating: parsed.data.serviceRating,
      comment: parsed.data.comment,
      status: 'PUBLISHED',
    });

    await recomputeRatings(booking.serviceId, booking.companyId);

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/reviews/my - Reviews authored by customer or received by provider company
reviewsRouter.get('/my', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isProvider = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER'].includes(req.user!.role);
    let companyId = req.user!.companyId;
    if (isProvider && !companyId && mongoose.Types.ObjectId.isValid(req.user!.id)) {
      const comp = await CompanyModel.findOne({ ownerId: req.user!.id }).select('_id').lean();
      if (comp) companyId = String(comp._id);
    }

    const filter =
      isProvider && companyId
        ? { companyId: new mongoose.Types.ObjectId(companyId) }
        : { customerId: new mongoose.Types.ObjectId(req.user!.id) };

    const reviews = await ReviewModel.find(filter)
      .populate('serviceId', 'title slug')
      .populate('companyId', 'name slug')
      .populate('customerId', 'fullName')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/reviews/:id/respond - Provider responds to a review
reviewsRouter.post(
  '/:id/respond',
  authenticate,
  requireRole(['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER', 'SUPER_ADMIN', 'PLATFORM_ADMIN']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid review ID', 400, 'INVALID_ID'));
      }
      const schema = z.object({ text: z.string().trim().min(5).max(1500) });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid response text', 400, 'VALIDATION_ERROR'));
      }

      const review = await ReviewModel.findById(req.params.id);
      if (!review) return next(new AppError('Review not found', 404, 'NOT_FOUND'));

      let companyId = req.user!.companyId;
      if (!companyId) {
        const comp = await CompanyModel.findOne({ ownerId: req.user!.id }).select('_id').lean();
        if (comp) companyId = String(comp._id);
      }

      if (!companyId || String(review.companyId) !== companyId) {
        return next(new AppError('Access denied: review belongs to another company', 403, 'FORBIDDEN'));
      }

      review.providerResponse = {
        text: parsed.data.text,
        respondedBy: new mongoose.Types.ObjectId(req.user!.id),
        respondedAt: new Date(),
      };
      await review.save();
      res.json({ success: true, data: review });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/reviews/report - Report a service, company, or review
reviewsRouter.post('/report', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      targetType: z.enum(['SERVICE', 'COMPANY', 'REVIEW']),
      targetId: z.string(),
      reason: z.string().trim().min(3).max(200),
      details: z.string().trim().max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.targetId)) {
      return next(new AppError('Invalid report payload', 400, 'VALIDATION_ERROR'));
    }

    const report = await ListingReportModel.create({
      targetType: parsed.data.targetType,
      targetId: new mongoose.Types.ObjectId(parsed.data.targetId),
      reportedBy: new mongoose.Types.ObjectId(req.user!.id),
      reason: parsed.data.reason,
      details: parsed.data.details,
      status: 'OPEN',
    });

    res.status(201).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});
