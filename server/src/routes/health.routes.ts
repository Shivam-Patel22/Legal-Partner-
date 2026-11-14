import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

export const healthRouter = Router();

const DB_STATE_MAP: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

healthRouter.get('/health', (_req: Request, res: Response) => {
  const dbStateNumber = mongoose.connection.readyState;
  const dbStatus = DB_STATE_MAP[dbStateNumber] || 'unknown';
  const isHealthy = dbStateNumber === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbStatus,
      environment: process.env.NODE_ENV || 'development',
      service: 'legal-partner-api',
    },
  });
});
