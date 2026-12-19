import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { subscribeClient } from '../services/realtime.service.js';

export const realtimeRouter = Router();

realtimeRouter.get('/stream', authenticate, (req: Request, res: Response) => {
  const user = req.user!;
  const rooms: string[] = [`user:${user.id}`];

  if (user.companyId) {
    rooms.push(`company:${user.companyId}`);
  }
  if (user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN') {
    rooms.push('admin');
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const unsubscribe = subscribeClient(rooms, res);

  res.write(
    `event: connected\ndata: ${JSON.stringify({
      ok: true,
      rooms: rooms.length,
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  // ponytail: 25s SSE heartbeat keeps proxies alive; on Vercel serverless short-lived streams fall back to focus/reconnect sync
  const heartbeat = setInterval(() => {
    if (!res.writableEnded && !res.destroyed) {
      res.write(': ping\n\n');
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});
