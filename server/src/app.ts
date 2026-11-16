import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { logger } from './utils/logger.js';
import { v1Router } from './routes/index.js';
import { errorHandler, AppError } from './middleware/errorHandler.js';

export const app = express();

// Reuse one MongoDB connection promise across requests in the same runtime.
// If the connection fails, clear the promise so a later request can retry.
let dbConnection: Promise<unknown> | null = null;

app.use(async (_req: Request, _res: Response, next: NextFunction) => {
  try {
    if (!dbConnection) {
      dbConnection = connectDB();
    }

    await dbConnection;
    next();
  } catch (error) {
    dbConnection = null;
    logger.error('Database connection unavailable', { err: error });

    next(
      new AppError(
        'Database connection unavailable',
        503,
        'DATABASE_UNAVAILABLE'
      )
    );
  }
});

// Security HTTP headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: [env.CLIENT_ORIGIN],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  })
);

// Body and cookie parsing with strict size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Request ID attribution
app.use((req: Request, res: Response, next: NextFunction) => {
  const reqId = (req.headers['x-request-id'] as string) || randomUUID();
  req.headers['x-request-id'] = reqId;
  res.setHeader('X-Request-Id', reqId);
  next();
});

// Versioned API routes
app.use('/api/v1', v1Router);

// 404 fallback for unmapped routes
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Endpoint not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
});

// Central error handler
app.use(errorHandler);
export default app;
