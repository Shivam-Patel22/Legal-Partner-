import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

export const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response) => {
  const dbStateNumber = mongoose.connection.readyState;
  const isHealthy = dbStateNumber === 1;

  const databaseState: 'connected' | 'disconnected' = isHealthy ? 'connected' : 'disconnected';

  res.status(200).json({
    success: true,
    data: {
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: databaseState,
      environment: process.env.NODE_ENV || 'development',
      service: 'legal-partner-api',
    },
  });
});
