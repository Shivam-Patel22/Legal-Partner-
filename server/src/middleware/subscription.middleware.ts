import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler.js';
import { CmsPricingPlanModel } from '../models/cms.model.js';
import { UserSubscriptionModel } from '../models/subscriptionPayment.model.js';
import {
  DEFAULT_PLAN_FEATURES,
  DEFAULT_PLAN_LIMITS,
  getRequiredPlanForFeature,
  hasFeature,
  normalizePlanKey,
  type CanonicalPlanKey,
} from '../config/subscriptionFeatures.js';

const ADMIN_BYPASS_ROLES = new Set(['SUPER_ADMIN', 'PLATFORM_ADMIN']);

export interface ResolvedUserSubscription {
  isActive: boolean;
  isExpired: boolean;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED' | 'NONE';
  source: 'PAYMENT' | 'ADMIN_GRANT' | 'DEFAULT';
  planKey: CanonicalPlanKey | null;
  rawPlanKey: string | null;
  planName: string;
  startDate: Date | null;
  endDate: Date | null;
  enabledFeatures: string[];
  limits: Record<string, number | null>;
}

/**
 * Resolves the authenticated user's effective subscription status and live plan entitlements.
 * Admin platform roles automatically bypass tier locks for oversight and verification.
 */
export async function getUserSubscription(
  userId: string,
  userRole?: string
): Promise<ResolvedUserSubscription> {
  if (userRole && ADMIN_BYPASS_ROLES.has(userRole)) {
    return {
      isActive: true,
      isExpired: false,
      status: 'ACTIVE',
      source: 'DEFAULT',
      planKey: 'enterprise',
      rawPlanKey: 'enterprise',
      planName: 'Platform Admin',
      startDate: null,
      endDate: null,
      enabledFeatures: [...DEFAULT_PLAN_FEATURES.enterprise],
      limits: { ...DEFAULT_PLAN_LIMITS.enterprise },
    };
  }

  const sub = await UserSubscriptionModel.findOne({ userId }).lean();
  if (!sub) {
    // Baseline Starter features for authenticated providers without an expired paid plan
    return {
      isActive: true,
      isExpired: false,
      status: 'NONE',
      source: 'DEFAULT',
      planKey: 'starter',
      rawPlanKey: 'starter',
      planName: 'Starter',
      startDate: null,
      endDate: null,
      enabledFeatures: [...DEFAULT_PLAN_FEATURES.starter],
      limits: { ...DEFAULT_PLAN_LIMITS.starter },
    };
  }

  const isExpired = Boolean(sub.endDate && new Date(sub.endDate).getTime() < Date.now());
  if (sub.status !== 'ACTIVE' || isExpired) {
    return {
      isActive: false,
      isExpired,
      status: isExpired ? 'EXPIRED' : sub.status,
      source: sub.source === 'ADMIN_GRANT' ? 'ADMIN_GRANT' : 'PAYMENT',
      planKey: 'starter',
      rawPlanKey: sub.planKey,
      planName: sub.planName,
      startDate: sub.startDate || null,
      endDate: sub.endDate || null,
      enabledFeatures: [...DEFAULT_PLAN_FEATURES.starter],
      limits: { ...DEFAULT_PLAN_LIMITS.starter },
    };
  }

  const canonical = normalizePlanKey(sub.planKey) || 'starter';
  const planDoc = await CmsPricingPlanModel.findOne({ planKey: sub.planKey })
    .select('enabledFeatures limits name')
    .lean();

  const planFeatures =
    Array.isArray(planDoc?.enabledFeatures) && planDoc.enabledFeatures.length > 0
      ? planDoc.enabledFeatures
      : DEFAULT_PLAN_FEATURES[canonical];

  const limits =
    planDoc?.limits && typeof planDoc.limits === 'object'
      ? (planDoc.limits as Record<string, number | null>)
      : DEFAULT_PLAN_LIMITS[canonical];

  return {
    isActive: true,
    isExpired: false,
    status: 'ACTIVE',
    source: sub.source === 'ADMIN_GRANT' ? 'ADMIN_GRANT' : 'PAYMENT',
    planKey: canonical,
    rawPlanKey: sub.planKey,
    planName: planDoc?.name || sub.planName,
    startDate: sub.startDate || null,
    endDate: sub.endDate || null,
    enabledFeatures: planFeatures,
    limits,
  };
}

export function checkSubscriptionStatus(sub: ResolvedUserSubscription): 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED' | 'NONE' {
  return sub.status;
}

/**
 * Backend authorization middleware enforcing subscription feature entitlements.
 * Never rely on frontend-only feature hiding.
 */
export function requireFeature(featureKey: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user?.id) {
        return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
      }

      const sub = await getUserSubscription(req.user.id, req.user.role);
      if (!hasFeature(sub.enabledFeatures, featureKey)) {
        const requiredPlan = getRequiredPlanForFeature(featureKey);
        return next(
          new AppError(
            `This feature requires the ${requiredPlan.toUpperCase()} subscription plan or higher.`,
            403,
            'SUBSCRIPTION_FEATURE_LOCKED',
            {
              featureKey,
              currentPlan: sub.planKey,
              subscriptionStatus: sub.status,
              requiredPlan,
            }
          )
        );
      }

      (req as Request & { subscription?: ResolvedUserSubscription }).subscription = sub;
      next();
    } catch (err) {
      next(err);
    }
  };
}
