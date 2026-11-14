import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const errorCode = err instanceof AppError ? err.code : 'INTERNAL_SERVER_ERROR';
  const requestId = (req.headers['x-request-id'] as string) || undefined;

  logger.error('Request failed with error', {
    requestId,
    context: {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      errorCode,
    },
    err,
  });

  const responsePayload: {
    success: false;
    error: {
      code: string;
      message: string;
      details?: unknown;
    };
  } = {
    success: false,
    error: {
      code: errorCode,
      message:
        env.isProduction && statusCode === 500
          ? 'An unexpected error occurred. Please contact support.'
          : err.message,
      details: err instanceof AppError ? err.details : undefined,
    },
  };

  res.status(statusCode).json(responsePayload);
}
