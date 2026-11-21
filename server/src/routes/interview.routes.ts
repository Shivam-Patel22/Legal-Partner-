import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { InterviewModel } from '../models/interview.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { AppError } from '../middleware/errorHandler.js';

export const interviewRouter = Router();

function safeObjectId(id?: string): mongoose.Types.ObjectId {
  if (id && mongoose.Types.ObjectId.isValid(id)) {
    return new mongoose.Types.ObjectId(id);
  }
  return new mongoose.Types.ObjectId();
}

const scheduleInterviewSchema = z.object({
  candidateRef: z.string().min(2, 'Candidate Reference is required'),
  mandateTitle: z.string().min(2, 'Mandate title is required'),
  mandateId: z.string().optional(),
  firmName: z.string().min(2, 'Firm name is required'),
  firmId: z.string().optional(),
  stage: z.enum([
    'PRELIMINARY_SCREENING',
    'PRACTICE_LEADER_INTERVIEW',
    'PARTNERSHIP_COMMITTEE_DINNER',
    'FINAL_MANAGEMENT_BOARD',
    'OFFER_DISCUSSION',
    'COMPLETED',
    'CANCELLED',
  ]).default('PRELIMINARY_SCREENING'),
  format: z.enum(['IN_PERSON', 'VIDEO', 'PHONE', 'DINNER']).default('VIDEO'),
  location: z.string().min(2, 'Location or video link is required'),
  scheduledAt: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Valid scheduledAt date is required',
  }),
  durationMinutes: z.number().int().min(15).max(480).default(60),
  interviewerNames: z.array(z.string()).min(1, 'At least one interviewer name is required'),
  notes: z.string().optional(),
  force: z.boolean().optional(),
});

const feedbackSchema = z.object({
  technicalScore: z.number().int().min(1).max(5),
  culturalScore: z.number().int().min(1).max(5),
  portabilityScore: z.number().int().min(1).max(5),
  recommendation: z.enum(['STRONG_HIRE', 'HIRE', 'HOLD', 'NO_HIRE']),
  comments: z.string().min(5, 'Feedback comments must be at least 5 characters'),
});

// GET /api/v1/interviews
interviewRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      return res.status(200).json({ success: true, data: [] });
    }

    const filter: Record<string, unknown> = {};

    // Role-based data scoping
    if (req.user?.role === 'FIRM_USER') {
      if (req.user.firmId) {
        filter.firmId = safeObjectId(req.user.firmId);
      } else {
        return res.status(200).json({ success: true, data: [] });
      }
    } else if (req.user?.role === 'CANDIDATE') {
      if (req.user.candidateRef || req.user.candidateId) {
        filter.candidateRef = req.user.candidateRef || req.user.candidateId;
      } else {
        return res.status(200).json({ success: true, data: [] });
      }
    }

    if (req.query.status && typeof req.query.status === 'string') {
      filter.status = req.query.status;
    }

    if (req.query.stage && typeof req.query.stage === 'string') {
      filter.stage = req.query.stage;
    }

    const interviews = await InterviewModel.find(filter).sort({ scheduledAt: 1 }).lean();

    const data = interviews.map((item) => ({
      id: item._id.toString(),
      mandateId: item.mandateId?.toString(),
      mandateTitle: item.mandateTitle,
      candidateRef: item.candidateRef,
      firmId: item.firmId?.toString(),
      firmName: item.firmName,
      stage: item.stage,
      format: item.format,
      location: item.location,
      scheduledAt: item.scheduledAt.toISOString(),
      durationMinutes: item.durationMinutes,
      interviewerNames: item.interviewerNames,
      status: item.status,
      bilateralNDAsSealed: item.bilateralNDAsSealed,
      notes: item.notes || '',
      feedback: item.feedback
        ? {
            submittedBy: item.feedback.submittedBy,
            submittedAt: item.feedback.submittedAt.toISOString(),
            technicalScore: item.feedback.technicalScore,
            culturalScore: item.feedback.culturalScore,
            portabilityScore: item.feedback.portabilityScore,
            recommendation: item.feedback.recommendation,
            comments: item.feedback.comments,
          }
        : null,
      createdAt: item.createdAt,
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/interviews
interviewRouter.post(
  '/',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = scheduleInterviewSchema.parse(req.body);
      const scheduledDate = new Date(parsed.scheduledAt);
      const scheduledEndDate = new Date(scheduledDate.getTime() + parsed.durationMinutes * 60 * 1000);

      // Check candidate calendar overlap
      const conflictingInterview = await InterviewModel.findOne({
        candidateRef: parsed.candidateRef,
        status: { $in: ['SCHEDULED', 'CONFIRMED'] },
        scheduledAt: {
          $gte: new Date(scheduledDate.getTime() - 480 * 60 * 1000),
          $lte: scheduledEndDate,
        },
      }).lean();

      if (conflictingInterview && !parsed.force) {
        const conflictStart = new Date(conflictingInterview.scheduledAt);
        const conflictEnd = new Date(conflictStart.getTime() + conflictingInterview.durationMinutes * 60 * 1000);
        const hasOverlap = scheduledDate < conflictEnd && scheduledEndDate > conflictStart;

        if (hasOverlap) {
          throw new AppError(
            `Schedule Conflict: Candidate ${parsed.candidateRef} already has an interview scheduled with ${conflictingInterview.firmName} from ${conflictStart.toLocaleTimeString()} to ${conflictEnd.toLocaleTimeString()}. Use force=true to override.`,
            409
          );
        }
      }

      const interview = await InterviewModel.create({
        mandateId: parsed.mandateId && mongoose.Types.ObjectId.isValid(parsed.mandateId) ? new mongoose.Types.ObjectId(parsed.mandateId) : undefined,
        mandateTitle: parsed.mandateTitle,
        candidateRef: parsed.candidateRef,
        firmId: parsed.firmId && mongoose.Types.ObjectId.isValid(parsed.firmId) ? new mongoose.Types.ObjectId(parsed.firmId) : undefined,
        firmName: parsed.firmName,
        stage: parsed.stage,
        format: parsed.format,
        location: parsed.location,
        scheduledAt: scheduledDate,
        durationMinutes: parsed.durationMinutes,
        interviewerNames: parsed.interviewerNames,
        status: 'SCHEDULED',
        bilateralNDAsSealed: true,
        notes: parsed.notes,
        createdBy: safeObjectId(req.user!.id),
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'INTERVIEW_SCHEDULED',
        resource: 'INTERVIEW',
        resourceId: interview._id.toString(),
        details: {
          candidateRef: interview.candidateRef,
          firmName: interview.firmName,
          stage: interview.stage,
          scheduledAt: interview.scheduledAt.toISOString(),
        },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      return res.status(201).json({
        success: true,
        data: {
          id: interview._id.toString(),
          mandateTitle: interview.mandateTitle,
          candidateRef: interview.candidateRef,
          firmName: interview.firmName,
          stage: interview.stage,
          format: interview.format,
          location: interview.location,
          scheduledAt: interview.scheduledAt.toISOString(),
          durationMinutes: interview.durationMinutes,
          interviewerNames: interview.interviewerNames,
          status: interview.status,
          bilateralNDAsSealed: interview.bilateralNDAsSealed,
          notes: interview.notes || '',
          feedback: null,
          createdAt: interview.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/interviews/:id
interviewRouter.patch(
  '/:id',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { status, scheduledAt, location, notes } = req.body;

      const interview = await InterviewModel.findById(id);
      if (!interview) {
        throw new AppError('Interview not found', 404);
      }

      if (status) interview.status = status;
      if (scheduledAt) interview.scheduledAt = new Date(scheduledAt);
      if (location) interview.location = location;
      if (notes !== undefined) interview.notes = notes;

      await interview.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'INTERVIEW_UPDATED',
        resource: 'INTERVIEW',
        resourceId: interview._id.toString(),
        details: { status, scheduledAt, location },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      return res.status(200).json({ success: true, data: interview });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/interviews/:id/feedback
interviewRouter.post(
  '/:id/feedback',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT', 'FIRM_USER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const parsed = feedbackSchema.parse(req.body);

      const interview = await InterviewModel.findById(id);
      if (!interview) {
        throw new AppError('Interview not found', 404);
      }

      interview.feedback = {
        submittedBy: req.user!.fullName || req.user!.email,
        submittedAt: new Date(),
        technicalScore: parsed.technicalScore,
        culturalScore: parsed.culturalScore,
        portabilityScore: parsed.portabilityScore,
        recommendation: parsed.recommendation,
        comments: parsed.comments,
      };
      interview.status = 'COMPLETED';

      await interview.save();

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'INTERVIEW_FEEDBACK_LOGGED',
        resource: 'INTERVIEW',
        resourceId: interview._id.toString(),
        details: {
          candidateRef: interview.candidateRef,
          recommendation: parsed.recommendation,
          technicalScore: parsed.technicalScore,
        },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      return res.status(200).json({ success: true, data: interview });
    } catch (err) {
      next(err);
    }
  }
);
