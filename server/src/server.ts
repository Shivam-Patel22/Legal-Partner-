import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { generateDailyAcquisitionReport } from './services/platformAnalytics.service.js';

// Vercel's Express runtime uses the exported application as the request handler.
export { app };
export default app;

// Start server when executed directly, skip listening when running in Vercel serverless environment
if (!process.env.VERCEL) {
  const bootStart = Date.now();
  const HOST = '0.0.0.0';
  app.listen(env.PORT, HOST, () => {
    logger.info('Legal Partner API server started', {
      context: {
        host: HOST,
        port: env.PORT,
        env: env.NODE_ENV,
        startupMs: Date.now() - bootStart,
        healthCheck: `http://localhost:${env.PORT}/api/v1/health`,
      },
    });
  });

  // Idempotent daily acquisition report scheduler (checks hourly in persistent server mode)
  const ONE_HOUR_MS = 60 * 60 * 1000;
  setInterval(() => {
    void generateDailyAcquisitionReport().catch(() => {});
  }, ONE_HOUR_MS).unref();
}
