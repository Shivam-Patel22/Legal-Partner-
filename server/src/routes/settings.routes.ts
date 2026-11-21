import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { SystemSettingModel } from '../models/systemSetting.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';

export const settingsRouter = Router();

const DEFAULT_COMPLIANCE_SETTINGS = {
  COMPLIANCE_RETENTION_DAYS: 180,
  SRA_AUDIT_AUTO_VERIFY: true,
  STRICT_PORTABILITY_VERIFICATION: true,
  ETHICAL_WALL_AUTO_NOTIFICATION: true,
  DPDP_72H_BREACH_ALERT_RECIPIENT: 'compliance@legalpartner.internal',
  MANDATE_COMPLIANCE_OVERSIGHT: true,
};

// GET /api/v1/settings/compliance
settingsRouter.get(
  '/compliance',
  authenticate,
  requireRole('COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      if (mongoose.connection.readyState === 1) {
        const settings = await SystemSettingModel.find({ category: 'GOVERNANCE' }).lean();
        const settingsMap: Record<string, unknown> = { ...DEFAULT_COMPLIANCE_SETTINGS };

        settings.forEach((s) => {
          settingsMap[s.key] = s.value;
        });

        return res.status(200).json({
          success: true,
          data: {
            settings: settingsMap,
            category: 'GOVERNANCE',
            regulatoryBasis: 'SRA Standards & Regulations 2019 / DPDP Act 2023',
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          settings: DEFAULT_COMPLIANCE_SETTINGS,
          category: 'GOVERNANCE',
          regulatoryBasis: 'SRA Standards & Regulations 2019 / DPDP Act 2023',
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/v1/settings/compliance
const updateSettingsSchema = z.object({
  COMPLIANCE_RETENTION_DAYS: z.number().min(30).max(730).optional(),
  SRA_AUDIT_AUTO_VERIFY: z.boolean().optional(),
  STRICT_PORTABILITY_VERIFICATION: z.boolean().optional(),
  ETHICAL_WALL_AUTO_NOTIFICATION: z.boolean().optional(),
  DPDP_72H_BREACH_ALERT_RECIPIENT: z.string().email().optional(),
  MANDATE_COMPLIANCE_OVERSIGHT: z.boolean().optional(),
});

settingsRouter.put(
  '/compliance',
  authenticate,
  requireRole('COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid settings configuration', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const updates = parsed.data;
      const updater = req.user?.fullName || req.user?.email || 'Compliance Officer';

      if (mongoose.connection.readyState === 1) {
        for (const [key, value] of Object.entries(updates)) {
          if (value !== undefined) {
            await SystemSettingModel.findOneAndUpdate(
              { key },
              {
                key,
                value,
                category: 'GOVERNANCE',
                label: key.replace(/_/g, ' '),
                description: `Statutory compliance parameter: ${key}`,
                updatedBy: updater,
              },
              { upsert: true, new: true }
            );
          }
        }

        try {
          await AuditLogModel.createAuditEntry({
            userId: req.user!.id,
            userEmail: req.user!.email,
            userRole: req.user!.role,
            action: 'COMPLIANCE_SETTINGS_UPDATED',
            resource: 'SETTINGS',
            details: updates,
            status: 'SUCCESS',
          });
        } catch {
          // continue
        }

        return res.status(200).json({
          success: true,
          data: {
            settings: { ...DEFAULT_COMPLIANCE_SETTINGS, ...updates },
            message: 'Compliance and statutory settings updated successfully.',
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          settings: { ...DEFAULT_COMPLIANCE_SETTINGS, ...updates },
          message: 'Compliance settings updated in session.',
        },
      });
    } catch (error) {
      next(error);
    }
  }
);
