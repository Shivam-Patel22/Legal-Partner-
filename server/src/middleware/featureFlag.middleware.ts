import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export type FeatureFlagKey = keyof typeof env.features;

export function requireFeature(featureKey: FeatureFlagKey) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    if (!env.features[featureKey]) {
      return next(new AppError(`Feature ${featureKey} is disabled.`, 404, 'NOT_FOUND'));
    }
    next();
  };
}

export function requireDatabase(_req: Request, _res: Response, next: NextFunction) {
  if (mongoose.connection.readyState !== 1) {
    return next(
      new AppError(
        'Database connection unavailable. Real persistent storage is required for this operation.',
        503,
        'SERVICE_UNAVAILABLE'
      )
    );
  }
  next();
}
