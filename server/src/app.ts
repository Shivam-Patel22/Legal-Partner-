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

// Security HTTP headers with cross-origin resource policy enabled for web client
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Explicitly permitted client origins
const configuredOrigins = env.CLIENT_ORIGIN
  ? env.CLIENT_ORIGIN.split(',').map((o) => o.trim())
  : [];

const allowedOrigins = Array.from(
  new Set([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://legal-partner-frontend.vercel.app',
    'https://legal-partner.vercel.app',
    ...configuredOrigins,
  ])
).filter(Boolean);

export const isAllowedOrigin = (origin: string | undefined): boolean => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  // Allow official Legal Partner Vercel frontend deployments (production and preview branches)
  if (/^https:\/\/legal-partner(-frontend)?(-[a-z0-9-]+)?\.vercel\.app$/.test(origin)) {
    return true;
  }
  return false;
};

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  })
);

app.options('*', cors());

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
