import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';
import mongoose from 'mongoose';

describe('Root & Health Check API', () => {
  it('GET / should return proper JSON API status response with database connectivity', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const response = await fetch(`http://localhost:${port}/`);
      expect(response.status).toBe(200);
      const body = (await response.json()) as {
        success: boolean;
        message: string;
        status: string;
        timestamp: string;
        database: string;
      };

      const isConnected = mongoose.connection.readyState === 1;

      expect(body.success).toBe(true);
      expect(body.message).toBe('Legal Partner API is running.');
      expect(body.status).toBe('healthy');
      expect(typeof body.timestamp).toBe('string');
      expect(!isNaN(Date.parse(body.timestamp))).toBe(true);
      expect(body.database).toBe(isConnected ? 'connected' : 'disconnected');
    } finally {
      server.close();
    }
  });

  it('GET /health should return dedicated health-check response with database state', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const response = await fetch(`http://localhost:${port}/health`);
      expect(response.status).toBe(200);
      const body = (await response.json()) as {
        success: boolean;
        status: string;
        database: string;
        timestamp: string;
        data?: { status: string; database: string };
      };

      const isConnected = mongoose.connection.readyState === 1;

      expect(body.success).toBe(true);
      expect(body.status).toBe(isConnected ? 'healthy' : 'degraded');
      expect(body.database).toBe(isConnected ? 'connected' : 'disconnected');
      expect(typeof body.timestamp).toBe('string');
      if (body.data) {
        expect(body.data.status).toBe(isConnected ? 'healthy' : 'degraded');
        expect(body.data.database).toBe(isConnected ? 'connected' : 'disconnected');
      }
    } finally {
      server.close();
    }
  });

  it('GET /api/v1/health should preserve existing health response format', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const response = await fetch(`http://localhost:${port}/api/v1/health`);
      expect(response.status).toBe(200);
      const body = (await response.json()) as {
        success: boolean;
        data: {
          service: string;
          database: string;
          status: string;
          uptimeSeconds: number;
        };
      };

      const isConnected = mongoose.connection.readyState === 1;

      expect(body.success).toBe(true);
      expect(body.data).toBeDefined();
      expect(body.data.service).toBe('legal-partner-api');
      expect(body.data.database).toBe(isConnected ? 'connected' : 'disconnected');
      expect(body.data.status).toBe(isConnected ? 'healthy' : 'degraded');
      expect(typeof body.data.uptimeSeconds).toBe('number');
    } finally {
      server.close();
    }
  });

  it('Unmapped routes should return 404 NOT_FOUND', async () => {
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;

    try {
      const response = await fetch(`http://localhost:${port}/unknown-path-${Date.now()}`);
      expect(response.status).toBe(404);
      const body = (await response.json()) as {
        success: boolean;
        error: { code: string; message: string };
      };
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('NOT_FOUND');
    } finally {
      server.close();
    }
  });
});
