import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireFeature, requireDatabase } from '../middleware/featureFlag.middleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { generateAuditCertificate, verifyAuditCertificate } from '../utils/auditIntegrity.js';

export const certificateRouter = Router();

certificateRouter.use(requireFeature('AUDIT_CERTIFICATE'));

// Public or Authenticated verification endpoint
// POST /api/v1/compliance/audit-certificate/verify
certificateRouter.post(
  '/audit-certificate/verify',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        return next(new AppError('Invalid certificate verification payload', 400, 'VALIDATION_ERROR'));
      }

      const verificationResult = verifyAuditCertificate(req.body);

      res.status(200).json({
        success: true,
        data: verificationResult,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Protected Certificate Generation
// GET /api/v1/compliance/audit-certificate
certificateRouter.get(
  '/audit-certificate',
  requireDatabase,
  authenticate,
  requireRole(['SUPER_ADMIN', 'PLATFORM_ADMIN', 'COMPLIANCE_OFFICER']),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resourceType = req.query.resourceType ? String(req.query.resourceType) : undefined;
      const resourceId = req.query.resourceId ? String(req.query.resourceId) : undefined;
      const fromDate = req.query.fromDate ? new Date(String(req.query.fromDate)) : undefined;
      const toDate = req.query.toDate ? new Date(String(req.query.toDate)) : undefined;

      const query: Record<string, unknown> = {};
      if (resourceType) query.resource = resourceType;
      if (resourceId) query.resourceId = resourceId;
      if (fromDate || toDate) {
        query.timestamp = {};
        if (fromDate) (query.timestamp as Record<string, unknown>).$gte = fromDate;
        if (toDate) (query.timestamp as Record<string, unknown>).$lte = toDate;
      }

      const entries = await AuditLogModel.find(query).sort({ createdAt: 1, _id: 1 }).lean();

      const certificate = generateAuditCertificate(
        entries,
        {
          resourceType,
          resourceId,
        },
        req.user!.email
      );

      // Record audit of the certificate generation
      try {
        await AuditLogModel.createAuditEntry({
          userId: req.user!.id,
          userEmail: req.user!.email,
          userRole: req.user!.role,
          action: 'AUDIT_CERTIFICATE_ISSUED',
          resource: 'COMPLIANCE_CERTIFICATE',
          resourceId: certificate.certificateId,
          details: {
            scope: certificate.scope,
            merkleRoot: certificate.merkleRoot,
            totalRecords: certificate.totalRecords,
          },
          status: 'SUCCESS',
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        });
      } catch {
        // Continue even if logging fails in background
      }

      res.status(200).json({
        success: true,
        data: certificate,
      });
    } catch (err) {
      next(err);
    }
  }
);
