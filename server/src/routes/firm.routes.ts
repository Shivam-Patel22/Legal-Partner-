import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { FirmModel } from '../models/firm.model.js';
import { MandateModel } from '../models/mandate.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { AppError } from '../middleware/errorHandler.js';

export const firmRouter = Router();

const createFirmSchema = z.object({
  name: z.string().min(2, 'Firm name must be at least 2 characters').max(200),
  tier: z.string().min(1, 'Tier is required'),
  headquarters: z.string().min(2, 'Primary location / headquarters is required'),
  locations: z.array(z.string()).optional(),
  practiceStrengths: z.array(z.string()).min(1, 'At least one practice strength is required'),
  partnerCompensationModel: z
    .enum(['LOCKSTEP', 'MODIFIED_LOCKSTEP', 'EAT_WHAT_YOU_KILL', 'MERIT_BASED'])
    .default('MODIFIED_LOCKSTEP'),
  partnerCount: z.number().int().min(0).optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  website: z.string().url().optional().or(z.literal('')),
  cultureNotes: z.string().optional(),
});

// GET /api/v1/firms
firmRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      return res.status(200).json({ success: true, data: [] });
    }

    const firms = await FirmModel.find({ isActive: true }).sort({ name: 1 }).lean();

    // Aggregate active mandates per firm
    const mandateCounts = await MandateModel.aggregate([
      { $match: { status: { $ne: 'CLOSED' } } },
      { $group: { _id: '$firmId', count: { $sum: 1 } } },
    ]);

    const countMap = new Map<string, number>();
    for (const item of mandateCounts) {
      if (item._id) {
        countMap.set(item._id.toString(), item.count);
      }
    }

    const data = firms.map((f) => ({
      id: f._id.toString(),
      name: f.name,
      tier: f.tier,
      headquarters: f.headquarters,
      locations: f.locations && f.locations.length > 0 ? f.locations : [f.headquarters],
      practiceStrengths: f.practiceStrengths || [],
      partnerCompensationModel: f.partnerCompensationModel,
      partnerCount: f.partnerCount ?? 0,
      activeMandatesCount: countMap.get(f._id.toString()) || 0,
      contactEmail: f.contactEmail || '',
      website: f.website || '',
      cultureNotes: f.cultureNotes || '',
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/firms
firmRouter.post(
  '/',
  authenticate,
  requireRole('PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createFirmSchema.parse(req.body);

      const existingFirm = await FirmModel.findOne({
        name: { $regex: new RegExp(`^${parsed.name.trim()}$`, 'i') },
      }).lean();

      if (existingFirm) {
        throw new AppError('A law firm with this name already exists.', 409);
      }

      const locations = parsed.locations && parsed.locations.length > 0
        ? parsed.locations
        : [parsed.headquarters];

      const firm = await FirmModel.create({
        name: parsed.name.trim(),
        tier: parsed.tier.trim(),
        headquarters: parsed.headquarters.trim(),
        locations,
        practiceStrengths: parsed.practiceStrengths,
        partnerCompensationModel: parsed.partnerCompensationModel,
        partnerCount: parsed.partnerCount,
        contactEmail: parsed.contactEmail || undefined,
        website: parsed.website || undefined,
        cultureNotes: parsed.cultureNotes || undefined,
        isActive: true,
      });

      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'FIRM_REGISTERED',
        resource: 'FIRM',
        resourceId: firm._id.toString(),
        details: {
          name: firm.name,
          tier: firm.tier,
          headquarters: firm.headquarters,
          partnerCount: firm.partnerCount,
        },
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      return res.status(201).json({
        success: true,
        data: {
          id: firm._id.toString(),
          name: firm.name,
          tier: firm.tier,
          headquarters: firm.headquarters,
          locations: firm.locations,
          practiceStrengths: firm.practiceStrengths,
          partnerCompensationModel: firm.partnerCompensationModel,
          partnerCount: firm.partnerCount ?? 0,
          activeMandatesCount: 0,
          contactEmail: firm.contactEmail || '',
          website: firm.website || '',
          cultureNotes: firm.cultureNotes || '',
          createdAt: firm.createdAt,
          updatedAt: firm.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);
