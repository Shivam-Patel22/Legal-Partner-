import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { ConsultantProfileModel } from '../models/consultant.model.js';
import { ServiceRecommendationRunModel, type IServiceRecommendationItem } from '../models/serviceRecommendation.model.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { verifySessionToken } from '../utils/token.js';
import { AppError } from '../middleware/errorHandler.js';

export const recommendationsRouter = Router();

const NEED_KEYWORDS: Record<string, RegExp> = {
  COMPANY_SETUP: /incorporat|company|llp|startup|registration|founder/i,
  CONTRACTS: /contract|agreement|msa|nda|drafting|review|commercial/i,
  COMPLIANCE_TAX: /compliance|gst|roc|mca|tax|annual|filing|audit/i,
  IP_TRADEMARK: /trademark|copyright|patent|ip|brand/i,
  DISPUTE_LITIGATION: /dispute|litigation|arbitration|notice|recovery/i,
  EMPLOYMENT: /employment|hr|posh|esop|labour|offer/i,
  PROPERTY: /property|real estate|lease|title|rera/i,
  OTHER: /legal|advisory|consult/i,
};

function tryReadUserId(req: Request): string | undefined {
  const authHeader = req.get('authorization');
  const rawToken =
    authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : req.cookies?.lp_token;
  if (!rawToken) return undefined;
  try {
    const payload = verifySessionToken(rawToken);
    return payload?.sub;
  } catch {
    return undefined;
  }
}

// POST /api/v1/recommendations/evaluate - Guest or authenticated wizard evaluation
recommendationsRouter.post('/evaluate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      userType: z.enum(['INDIVIDUAL', 'STARTUP', 'SME', 'ENTERPRISE']),
      needArea: z.enum([
        'COMPANY_SETUP',
        'CONTRACTS',
        'COMPLIANCE_TAX',
        'IP_TRADEMARK',
        'DISPUTE_LITIGATION',
        'EMPLOYMENT',
        'PROPERTY',
        'OTHER',
      ]),
      urgency: z.enum(['EXPLORING', 'THIS_WEEK', 'IMMEDIATE']),
      budgetBand: z.enum(['UNDER_10K', '10K_TO_35K', '35K_PLUS', 'FLEXIBLE']),
      city: z.string().trim().max(100).optional(),
      notes: z.string().trim().max(1000).optional(),
      sessionKey: z.string().trim().max(128).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid wizard answers', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const userId = tryReadUserId(req);
    const { userType, needArea, urgency, budgetBand, city, notes } = parsed.data;
    const regex = NEED_KEYWORDS[needArea] || NEED_KEYWORDS.OTHER;

    const [matchingServices, matchingConsultants] = await Promise.all([
      ServiceListingModel.find({
        status: 'ACTIVE',
        $or: [{ title: regex }, { shortDescription: regex }, { fullDescription: regex }],
      })
        .select('title shortDescription price currency pricingModel')
        .limit(3)
        .lean(),
      ConsultantProfileModel.find({
        status: 'APPROVED',
        $or: [{ expertise: regex }, { bio: regex }],
      })
        .select('name expertise hourlyRate yearsOfExperience')
        .limit(2)
        .lean(),
    ]);

    const recommendations: IServiceRecommendationItem[] = [];

    for (const svc of matchingServices) {
      recommendations.push({
        kind: 'SERVICE',
        serviceId: svc._id as mongoose.Types.ObjectId,
        title: svc.title,
        subtitle: svc.shortDescription,
        suggestedAction: 'BOOK_SERVICE',
        explanation: `Matched your ${needArea.replace(/_/g, ' ').toLowerCase()} need for a ${userType.toLowerCase()} profile${city ? ` in ${city}` : ''}.`,
        estimatedPrice: svc.price,
        currency: svc.currency || 'INR',
      });
    }

    for (const cons of matchingConsultants) {
      recommendations.push({
        kind: 'CONSULTANT',
        consultantId: cons._id as mongoose.Types.ObjectId,
        title: `1-on-1 Consultation with ${cons.name}`,
        subtitle: `${Array.isArray(cons.expertise) ? cons.expertise.join(', ') : cons.expertise} · ${cons.yearsOfExperience} yrs exp`,
        suggestedAction: 'BOOK_CONSULTATION',
        explanation:
          urgency === 'IMMEDIATE'
            ? 'Recommended for immediate clarity before committing to a full engagement.'
            : 'Verified legal consultant aligned with your subject area.',
        estimatedPrice: cons.hourlyRate,
        currency: 'INR',
      });
    }

    // Always provide a clear guided fallback/next-step action
    if (needArea === 'COMPLIANCE_TAX' && userType !== 'INDIVIDUAL') {
      recommendations.push({
        kind: 'ACTION',
        title: 'Set Up Your Business Compliance Calendar',
        subtitle: 'Track ROC, GST, and statutory deadlines with automated reminders',
        suggestedAction: 'OPEN_COMPLIANCE_CALENDAR',
        explanation: 'Recurring compliance deadlines are best managed with your customized Compliance Calendar.',
      });
    }

    recommendations.push({
      kind: 'ACTION',
      title: 'Post a Custom Legal Requirement',
      subtitle: 'Receive structured scope & milestone proposals from verified professionals',
      suggestedAction: 'POST_REQUIREMENT',
      explanation: `Best when you want tailored scope & ${budgetBand.replace(/_/g, ' ').toLowerCase()} fee alignment${notes ? ' based on your notes' : ''}.`,
    });

    const run = await ServiceRecommendationRunModel.create({
      userId: userId && mongoose.Types.ObjectId.isValid(userId) ? userId : undefined,
      sessionKey: parsed.data.sessionKey,
      answers: { userType, needArea, urgency, budgetBand, city, notes },
      recommendations,
      savedByUser: Boolean(userId),
    });

    res.status(201).json({ success: true, data: run });
  } catch (err) {
    next(err);
  }
});

recommendationsRouter.get('/my', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const runs = await ServiceRecommendationRunModel.find({
      userId: req.user!.id,
      savedByUser: true,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({ success: true, data: runs });
  } catch (err) {
    next(err);
  }
});

recommendationsRouter.post('/:runId/save', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.runId)) {
      return next(new AppError('Invalid recommendation run ID', 400, 'INVALID_ID'));
    }
    const run = await ServiceRecommendationRunModel.findByIdAndUpdate(
      req.params.runId,
      { $set: { userId: req.user!.id, savedByUser: true } },
      { new: true }
    );
    if (!run) {
      return next(new AppError('Recommendation run not found', 404, 'NOT_FOUND'));
    }
    res.json({ success: true, data: run });
  } catch (err) {
    next(err);
  }
});

recommendationsRouter.patch('/:runId/convert', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.runId)) {
      return next(new AppError('Invalid recommendation run ID', 400, 'INVALID_ID'));
    }
    const schema = z.object({
      convertedAction: z.enum(['BOOKED', 'REQUIREMENT_POSTED', 'CONSULTATION_BOOKED']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid conversion action', 400, 'VALIDATION_ERROR'));
    }
    const run = await ServiceRecommendationRunModel.findByIdAndUpdate(
      req.params.runId,
      { $set: { convertedAction: parsed.data.convertedAction } },
      { new: true }
    );
    if (!run) {
      return next(new AppError('Recommendation run not found', 404, 'NOT_FOUND'));
    }
    res.json({ success: true, data: run });
  } catch (err) {
    next(err);
  }
});
