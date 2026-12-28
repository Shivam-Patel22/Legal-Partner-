import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { AnalyticsEventModel } from '../models/analyticsEvent.model.js';
import { MonitoringIncidentModel } from '../models/monitoring.model.js';
import { recordMonitoringIncident } from '../services/monitoring.service.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { DailyAcquisitionReportModel } from '../models/dailyReport.model.js';
import { CustomerFeedbackModel } from '../models/feedback.model.js';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { verifySessionToken } from '../utils/token.js';
import {
  generateDailyAcquisitionReport,
  getAdminAnalyticsOverview,
  getSearchConsoleReport,
  getIntegrationStatuses,
  type DatePreset,
} from '../services/platformAnalytics.service.js';

export const platformAnalyticsRouter = Router();

const eventSchema = z.object({
  eventType: z.enum([
    'PAGE_VIEW',
    'ENGAGEMENT',
    'REG_VISITED',
    'REG_STARTED',
    'REG_SUBMITTED',
    'REG_COMPLETED',
    'REG_FAILED',
    'VERIFICATION_COMPLETED',
    'LOGIN',
    'LOGOUT',
    'PRICING_VIEWED',
    'PRICING_PLAN_SELECTED',
    'BUY_NOW_CLICKED',
    'PAYMENT_INITIATED',
    'CONTACT_SUBMITTED',
    'FEEDBACK_SUBMITTED',
  ]),
  sessionId: z.string().trim().min(4).max(120),
  visitorId: z.string().trim().min(4).max(120),
  isReturning: z.boolean().optional(),
  path: z.string().trim().min(1).max(300),
  referrer: z.string().trim().max(400).optional(),
  source: z.enum(['ORGANIC', 'DIRECT', 'REFERRAL', 'SOCIAL']).optional(),
  device: z.enum(['DESKTOP', 'MOBILE', 'TABLET']).optional(),
  browser: z.string().trim().max(60).optional(),
  os: z.string().trim().max(60).optional(),
  engagementMs: z.number().min(0).max(3600000).optional(),
  roleTarget: z.string().trim().max(40).optional(),
  planId: z.string().trim().max(40).optional(),
});

const frontendErrorSchema = z.object({
  severity: z.enum(['INFO', 'WARNING', 'CRITICAL']).optional(),
  message: z.string().trim().min(1).max(600),
  stack: z.string().max(4000).optional(),
  path: z.string().trim().max(300).optional(),
});

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  category: z.enum([
    'PLATFORM',
    'SERVICE_DISCOVERY',
    'PROVIDER_EXPERIENCE',
    'BOOKING_BILLING',
    'SUPPORT',
    'OTHER',
  ]),
  comments: z.string().trim().min(3).max(2000),
  isAnonymous: z.boolean().default(false),
});

// POST /api/v1/platform-analytics/events (public first-party event ingestion, PII-free)
platformAnalyticsRouter.post('/events', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = eventSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid analytics event payload.', 400, 'VALIDATION_ERROR'));
    }

    const data = parsed.data;
    if (mongoose.connection.readyState !== 1) {
      return res.status(202).json({ success: true, stored: false });
    }

    // Deduplicate rapid duplicate PAGE_VIEW for same session + path within 15 seconds
    if (data.eventType === 'PAGE_VIEW') {
      const cutoff = new Date(Date.now() - 15000);
      const dup = await AnalyticsEventModel.exists({
        eventType: 'PAGE_VIEW',
        sessionId: data.sessionId,
        path: data.path,
        createdAt: { $gte: cutoff },
      });
      if (dup) {
        return res.status(200).json({ success: true, deduplicated: true });
      }
    }

    await AnalyticsEventModel.create(data);
    return res.status(201).json({ success: true, stored: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/platform-analytics/errors (frontend JS/render/network error ingestion)
platformAnalyticsRouter.post('/errors', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = frontendErrorSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid error payload.', 400, 'VALIDATION_ERROR'));
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(202).json({ success: true, stored: false });
    }

    const msg = parsed.data.message.trim();
    if (/^(Script error\.?|ResizeObserver loop|AbortError)/i.test(msg)) {
      return res.status(200).json({ success: true, ignored: true });
    }

    await recordMonitoringIncident({
      source: 'FRONTEND',
      category: 'JS_RUNTIME',
      severity: parsed.data.severity || 'WARNING',
      message: msg,
      stack: parsed.data.stack,
      path: parsed.data.path,
      environment: process.env.NODE_ENV || 'development',
    });

    return res.status(201).json({ success: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/platform-analytics/feedback (authenticated or anonymous customer feedback)
platformAnalyticsRouter.post('/feedback', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Please provide a valid rating (1-5), category, and comment.', 400, 'VALIDATION_ERROR'));
    }

    let userId: mongoose.Types.ObjectId | undefined;
    if (!parsed.data.isAnonymous) {
      const cookieToken = req.cookies?.lp_session as string | undefined;
      const headerToken = req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : undefined;
      const payload = (headerToken ? verifySessionToken(headerToken) : null) ||
        (cookieToken ? verifySessionToken(cookieToken) : null);
      if (payload?.sub && mongoose.Types.ObjectId.isValid(payload.sub)) {
        userId = new mongoose.Types.ObjectId(payload.sub);
      }
    }

    const doc = await CustomerFeedbackModel.create({
      rating: parsed.data.rating,
      category: parsed.data.category,
      comments: parsed.data.comments,
      isAnonymous: parsed.data.isAnonymous,
      userId,
    });

    return res.status(201).json({
      success: true,
      data: {
        _id: doc._id,
        rating: doc.rating,
        category: doc.category,
        isAnonymous: doc.isAnonymous,
        status: doc.status,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/platform-analytics/cron/daily-report (Vercel Cron or admin trigger)
platformAnalyticsRouter.get('/cron/daily-report', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.authorization;
    const authorizedByCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    if (!authorizedByCron) {
      // Fallback: require authenticated admin session
      return authenticate(req, res, () =>
        requireAdmin(req, res, async () => {
          const dateParam = typeof req.query.date === 'string' ? req.query.date : undefined;
          const result = await generateDailyAcquisitionReport(dateParam);
          res.status(200).json({ success: true, data: result });
        })
      );
    }

    const dateParam = typeof req.query.date === 'string' ? req.query.date : undefined;
    const result = await generateDailyAcquisitionReport(dateParam);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// All endpoints below require authenticated Platform Admin / Super Admin
platformAnalyticsRouter.use(authenticate, requireAdmin);

// GET /api/v1/platform-analytics/overview
platformAnalyticsRouter.get('/overview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const preset = (typeof req.query.preset === 'string' ? req.query.preset : '7d') as DatePreset;
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    const data = await getAdminAnalyticsOverview(preset, from, to);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/platform-analytics/integrations
platformAnalyticsRouter.get('/integrations', async (_req: Request, res: Response) => {
  res.status(200).json({ success: true, data: getIntegrationStatuses() });
});

// GET /api/v1/platform-analytics/seo
platformAnalyticsRouter.get('/seo', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = Math.min(90, Math.max(7, parseInt(String(req.query.days || '28'), 10) || 28));
    const data = await getSearchConsoleReport(days);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/platform-analytics/reports/daily
platformAnalyticsRouter.get('/reports/daily', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await DailyAcquisitionReportModel.find()
      .sort({ reportDate: -1 })
      .limit(90)
      .lean();
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/platform-analytics/reports/daily/generate
platformAnalyticsRouter.post('/reports/daily/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dateParam = typeof req.body?.date === 'string' ? req.body.date : undefined;
    if (dateParam && !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      return next(new AppError('Invalid date format. Expected YYYY-MM-DD.', 400, 'VALIDATION_ERROR'));
    }
    const result = await generateDailyAcquisitionReport(dateParam);
    res.status(result.created ? 201 : 200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/platform-analytics/reports/daily/:date/export
platformAnalyticsRouter.get('/reports/daily/:date/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reportDate = String(req.params.date || '');
    const report = await DailyAcquisitionReportModel.findOne({ reportDate }).lean();
    if (!report) {
      return next(new AppError('Daily report not found for the requested date.', 404, 'NOT_FOUND'));
    }

    const format = req.query.format === 'json' ? 'json' : 'csv';
    if (format === 'json') {
      return res.status(200).json({ success: true, data: report });
    }

    const headers = [
      'Report Date',
      'Timezone',
      'Total Visitors',
      'New Visitors',
      'Returning Visitors',
      'New Customer Registrations',
      'New Provider Registrations',
      'Total Conversions',
      'Successful Payments',
      'Payment Failures',
      'Verified Revenue (INR)',
      'Website Uptime (%)',
      'Important Errors',
    ];
    const row = [
      report.reportDate,
      report.timezone,
      report.totalVisitors,
      report.newVisitors,
      report.returningVisitors,
      report.newCustomerRegistrations,
      report.newProviderRegistrations,
      report.totalConversions,
      report.successfulPayments,
      report.paymentFailures,
      report.revenue,
      report.uptimePercent,
      report.importantErrors,
    ];
    const csv = `${headers.join(',')}\n${row.join(',')}\n`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="daily-acquisition-${report.reportDate}.csv"`
    );
    return res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/platform-analytics/feedback (Admin feedback management)
platformAnalyticsRouter.get('/feedback', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));

    const filter: Record<string, unknown> = {};
    if (status && ['PENDING', 'REVIEWED', 'RESOLVED'].includes(status)) filter.status = status;
    if (category) filter.category = category;
    if (search) filter.comments = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

    const [items, total, agg] = await Promise.all([
      CustomerFeedbackModel.find(filter)
        .populate('userId', 'fullName role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CustomerFeedbackModel.countDocuments(filter),
      CustomerFeedbackModel.aggregate([
        {
          $group: {
            _id: null,
            totalAll: { $sum: 1 },
            avgRating: { $avg: '$rating' },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'PENDING'] }, 1, 0] } },
            reviewed: { $sum: { $cond: [{ $eq: ['$status', 'REVIEWED'] }, 1, 0] } },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'RESOLVED'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const summary = agg[0] || {
      totalAll: 0,
      avgRating: 0,
      pending: 0,
      reviewed: 0,
      resolved: 0,
    };

    const sanitized = items.map((item) => ({
      _id: String(item._id),
      rating: item.rating,
      category: item.category,
      comments: item.comments,
      isAnonymous: item.isAnonymous,
      authorLabel:
        item.isAnonymous || !item.userId
          ? 'Anonymous User'
          : (item.userId as unknown as { fullName?: string }).fullName || 'Registered User',
      status: item.status,
      adminNotes: item.adminNotes,
      createdAt: item.createdAt,
    }));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total: summary.totalAll,
          avgRating: Number((summary.avgRating || 0).toFixed(2)),
          pending: summary.pending,
          reviewed: summary.reviewed,
          resolved: summary.resolved,
        },
        items: sanitized,
        pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/platform-analytics/feedback/:id
platformAnalyticsRouter.patch('/feedback/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid feedback ID.', 400, 'VALIDATION_ERROR'));
    }
    const bodySchema = z.object({
      status: z.enum(['PENDING', 'REVIEWED', 'RESOLVED']).optional(),
      adminNotes: z.string().trim().max(1000).optional(),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid status update.', 400, 'VALIDATION_ERROR'));
    }

    const updated = await CustomerFeedbackModel.findByIdAndUpdate(
      id,
      {
        $set: {
          ...parsed.data,
          reviewedBy: req.user?.id ? new mongoose.Types.ObjectId(req.user.id) : undefined,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return next(new AppError('Feedback entry not found.', 404, 'NOT_FOUND'));
    }

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/platform-analytics/admin/incidents/:id (admin-only error resolution status)
platformAnalyticsRouter.patch(
  '/admin/incidents/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid incident ID', 400, 'INVALID_ID'));
      }
      const schema = z.object({
        resolutionStatus: z.enum(['UNRESOLVED', 'RESOLVED']),
        resolutionNotes: z.string().trim().max(500).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid incident update', 400, 'VALIDATION_ERROR'));
      }

      const isResolved = parsed.data.resolutionStatus === 'RESOLVED';
      const updated = await MonitoringIncidentModel.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            resolutionStatus: parsed.data.resolutionStatus,
            resolvedAt: isResolved ? new Date() : undefined,
            resolvedBy: isResolved && req.user?.id ? new mongoose.Types.ObjectId(req.user.id) : undefined,
            resolutionNotes: parsed.data.resolutionNotes,
          },
        },
        { new: true }
      ).lean();

      if (!updated) {
        return next(new AppError('Incident not found', 404, 'NOT_FOUND'));
      }

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: `MONITORING_INCIDENT_${parsed.data.resolutionStatus}`,
        resource: 'MonitoringIncident',
        resourceId: String(updated._id),
        details: { message: updated.message, notes: parsed.data.resolutionNotes },
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);
