
import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { logger } from './utils/logger.js';
import { v1Router } from './routes/index.js';
import { healthRouter } from './routes/health.routes.js';
import { errorHandler, AppError } from './middleware/errorHandler.js';
import { recordMonitoringIncident } from './services/monitoring.service.js';

export const app = express();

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
    // Local development
    'http://localhost:3000',
    'http://127.0.0.1:3000',

    // Existing Vercel frontend deployments
    'https://legal-partner-frontend.vercel.app',
    'https://legal-partner.vercel.app',

    // Legal Partner production domains
    'https://mylegalteam.cv',
    'https://www.mylegalteam.cv',

    // Additional origins from environment configuration
    ...configuredOrigins,
  ])
).filter(Boolean);

export const isAllowedOrigin = (origin: string | undefined): boolean => {
  if (!origin) return true;

  if (allowedOrigins.includes(origin)) return true;

  // Allow official Legal Partner Vercel frontend deployments
  if (/^https:\/\/legal-partner(-frontend)?(-[a-z0-9-]+)?\.vercel\.app$/.test(origin)) {
    return true;
  }

  // In non-production environments, allow local development LAN origins and emulators
  if (!env.isProduction) {
    if (
      /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(
        origin
      )
    ) {
      return true;
    }
  }

  return false;
};

// CORS configuration
// MUST run before DB checks so all responses, including 503s, carry CORS headers.
const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Request-Id',
    'X-Active-Role',
    'Idempotency-Key',
  ],
  exposedHeaders: ['X-Request-Id', 'X-Effective-Role'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// CSRF defense-in-depth for SameSite=None cookies: reject untrusted browser Origins on state-changing requests
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin)) {
      res.status(403).json({
        success: false,
        error: { code: 'CSRF_ORIGIN_MISMATCH', message: 'Cross-site request origin not permitted.' },
      });
      return;
    }
  }
  next();
});

// Capture raw body for payment webhook HMAC verification
app.use(
  ['/api/v1/payments/razorpay/webhook', '/api/v1/payments/webhook'],
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  })
);

// Allow 4 MB JSON payloads specifically for base64 document, consultant registration, resume, and CMS media uploads
app.use('/api/v1/documents', express.json({ limit: '4mb' }));
app.use('/api/v1/consultants', express.json({ limit: '4mb' }));
app.use('/api/v1/cms/careers', express.json({ limit: '4mb' }));
app.use('/api/v1/cms-admin/media', express.json({ limit: '4mb' }));

// Body and cookie parsing with strict size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Request ID attribution
app.use((req: Request, res: Response, next: NextFunction) => {
  const reqId = (req.headers['x-request-id'] as string) || randomUUID();

  req.headers['x-request-id'] = reqId;
  res.setHeader('X-Request-Id', reqId);

  const startNs = process.hrtime.bigint();
  const origJson = res.json.bind(res);
  res.json = ((body?: unknown) => {
    if (!res.headersSent) {
      const durMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      res.setHeader('Server-Timing', `total;dur=${durMs.toFixed(1)}`);
    }
    return origJson(body);
  }) as typeof res.json;

  next();
});

// Reuse one MongoDB connection promise across requests in the same runtime.
// If the connection fails, clear the promise so a later request can retry.
let dbConnection: Promise<unknown> | null = null;

app.use(async (req: Request, _res: Response, next: NextFunction) => {
  // 1. OPTIONS requests do not wait for MongoDB
  if (req.method === 'OPTIONS') {
    return next();
  }

  // 2. Root status and Health check routes do not block on MongoDB
  const isBypassingDbWait =
    req.path === '/' ||
    req.path === '/health' ||
    req.path === '/api/v1' ||
    req.path === '/api/v1/' ||
    req.path === '/api/v1/health' ||
    req.originalUrl?.includes('/health') ||
    req.path?.includes('/health');

  if (isBypassingDbWait) {
    if (mongoose.connection.readyState !== 1) {
      if (!dbConnection) {
        dbConnection = connectDB().catch((err) => {
          dbConnection = null;
          logger.error('Database connection unavailable', { err });
          throw err;
        });
      }

      try {
        await Promise.race([
          dbConnection,
          new Promise((r) => setTimeout(r, 2500)),
        ]);
      } catch {
        // Reported gracefully in status body
      }
    }

    return next();
  }

  // 3. Check / establish DB connection
  try {
    if (mongoose.connection.readyState !== 1) {
      if (!dbConnection) {
        dbConnection = connectDB().catch((err) => {
          dbConnection = null;
          throw err;
        });
      }

      await dbConnection;
    }

    next();
  } catch (error) {
    dbConnection = null;

    logger.error('Database connection unavailable', { err: error });

    // Allow /auth/login through to synthetic-user fallback
    // when DB is down AND synthetic auth is enabled.
    const isLogin =
      req.path?.includes('/auth/login') ||
      req.originalUrl?.includes('/auth/login');

    if (isLogin && env.ENABLE_SYNTHETIC_AUTH) {
      return next();
    }

    next(
      new AppError(
        'Database connection unavailable',
        503,
        'DATABASE_UNAVAILABLE'
      )
    );
  }
});

// Root status and Health check endpoints
app.use('/', healthRouter);

// Lightweight API latency & 5xx error monitoring (non-blocking, skips test mode & analytics ingestion)
const SLOW_REQUEST_THRESHOLD_MS = 1500;
app.use((req: Request, res: Response, next: NextFunction) => {
  if (env.isTest || req.path.startsWith('/api/v1/platform-analytics')) {
    return next();
  }
  const startedAt = Date.now();
  res.on('finish', () => {
    const elapsed = Date.now() - startedAt;
    if (elapsed >= SLOW_REQUEST_THRESHOLD_MS && !req.path.endsWith('/realtime/stream')) {
      logger.warn('Slow API request detected', {
        requestId: req.headers['x-request-id'] as string | undefined,
        context: {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: elapsed,
        },
      });
    }
    if (mongoose.connection.readyState !== 1) return;
    if (res.statusCode >= 500) {
      void recordMonitoringIncident({
        source: 'BACKEND',
        category: 'BACKEND_HTTP_5XX',
        severity: 'CRITICAL',
        message: `HTTP ${res.statusCode} on ${req.method} ${req.path}`,
        path: req.path,
        method: req.method,
        statusCode: res.statusCode,
        responseTimeMs: elapsed,
        requestId: req.headers['x-request-id'] as string | undefined,
        environment: env.NODE_ENV,
      }).catch(() => {});
    } else if (
      (req.path === '/api/v1/health' || req.path === '/health') &&
      res.statusCode >= 400
    ) {
      void recordMonitoringIncident({
        source: 'UPTIME',
        category: 'UPTIME_CHECK',
        severity: 'CRITICAL',
        message: `Health check HTTP ${res.statusCode}`,
        path: req.path,
        method: req.method,
        statusCode: res.statusCode,
        responseTimeMs: elapsed,
        isUp: false,
        environment: env.NODE_ENV,
      }).catch(() => {});
    }
  });
  next();
});

// Versioned API routes
app.use('/api/v1', v1Router);

// 404 fallback for unmapped routes
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(
    new AppError(
      `Endpoint not found: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
});

// Central error handler
app.use(errorHandler);

export default app;
