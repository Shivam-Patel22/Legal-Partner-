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

function classifyUnexpectedError(err: Error & { status?: number; code?: unknown; type?: string }): {
  statusCode: number;
  errorCode: string;
  message: string;
} | null {
  if (err.name === 'ValidationError') {
    return {
      statusCode: 400,
      errorCode: 'VALIDATION_ERROR',
      message: 'Submitted data failed validation.',
    };
  }
  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      errorCode: 'INVALID_ID',
      message: 'Invalid identifier format.',
    };
  }
  if (err.code === 11000) {
    return {
      statusCode: 409,
      errorCode: 'DUPLICATE_RECORD',
      message: 'A record with these unique details already exists.',
    };
  }
  if (err instanceof SyntaxError && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return {
      statusCode: 400,
      errorCode: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    };
  }
  return null;
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const classified = err instanceof AppError ? null : classifyUnexpectedError(err);
  const statusCode = err instanceof AppError ? err.statusCode : classified?.statusCode ?? 500;
  const errorCode = err instanceof AppError ? err.code : classified?.errorCode ?? 'INTERNAL_SERVER_ERROR';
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

  const safeMessage =
    err instanceof AppError
      ? err.message
      : classified
      ? classified.message
      : env.isProduction && statusCode === 500
      ? 'An unexpected error occurred. Please contact support.'
      : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message: safeMessage,
      details: err instanceof AppError ? err.details : undefined,
    },
  });
}
