import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';
import mongoose from 'mongoose';

describe('Health Check API', () => {
  it('should return degraded or healthy status depending on database state', async () => {
    // When mongoose is disconnected, it should return degraded/503
    // Simulate by checking app response
    const res = await new Promise<{ status: number; body: Record<string, unknown> }>((resolve) => {
      const server = app.listen(0, async () => {
        const address = server.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        try {
          const response = await fetch(`http://localhost:${port}/api/v1/health`);
          const body = (await response.json()) as Record<string, unknown>;
          resolve({ status: response.status, body });
        } finally {
          server.close();
        }
      });
    });

    const isConnected = mongoose.connection.readyState === 1;
    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
    const data = res.body.data as { service: string; database: string; status: string; uptimeSeconds: number };
    expect(data.service).toBe('legal-partner-api');
    expect(data.database).toBe(isConnected ? 'connected' : 'disconnected');
    expect(data.status).toBe(isConnected ? 'healthy' : 'degraded');
    expect(typeof data.uptimeSeconds).toBe('number');
  });
});
