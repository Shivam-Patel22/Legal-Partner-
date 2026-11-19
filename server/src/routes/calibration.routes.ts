import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { computeCalibrationAnalytics } from '../services/calibration.service.js';

export const calibrationRouter = Router();

calibrationRouter.use(requireFeature('PORTABILITY_CALIBRATION'));
calibrationRouter.use(requireDatabase);
calibrationRouter.use(authenticate);

// GET /api/v1/analytics/calibration
calibrationRouter.get(
  '/',
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'ACCOUNT_MANAGER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const analytics = await computeCalibrationAnalytics();
      res.status(200).json({
        success: true,
        data: analytics,
      });
    } catch (err) {
      next(err);
    }
  }
);
