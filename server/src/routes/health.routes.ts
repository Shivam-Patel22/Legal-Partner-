import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';

export const healthRouter = Router();

// GET / - Root API status
healthRouter.get('/', async (_req: Request, res: Response) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch {
      // Ignored: reported accurately as disconnected below
    }
  }

  const isConnected = mongoose.connection.readyState === 1;

  res.status(200).json({
    success: true,
    message: 'Legal Partner API is running.',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: isConnected ? 'connected' : 'disconnected',
  });
});

// GET /health - Dedicated Health Check
healthRouter.get('/health', async (_req: Request, res: Response) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch {
      // Ignored: reported accurately as disconnected below
    }
  }

  const dbStateNumber = mongoose.connection.readyState;
  const isHealthy = dbStateNumber === 1;

  const databaseState: 'connected' | 'disconnected' = isHealthy ? 'connected' : 'disconnected';

  res.status(200).json({
    success: true,
    status: isHealthy ? 'healthy' : 'degraded',
    database: databaseState,
    timestamp: new Date().toISOString(),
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
