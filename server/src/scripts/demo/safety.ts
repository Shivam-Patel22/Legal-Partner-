/* eslint-disable no-console */
import { env } from '../../config/env.js';

/**
 * Enforces explicit opt-in and non-production safety before running demo seed or cleanup.
 */
export function assertDemoSeedAllowed(scriptName: string): void {
  if (process.env.ALLOW_DEMO_SEED !== 'true') {
    console.error(
      `[${scriptName}] Aborted: Set ALLOW_DEMO_SEED=true to run demo seed/cleanup.`
    );
    process.exit(1);
  }

  if (env.isProduction || process.env.NODE_ENV === 'production') {
    console.error(`[${scriptName}] Aborted: Refusing to run in production environment.`);
    process.exit(1);
  }

  const uri = (process.env.MONGODB_URI || env.MONGODB_URI || '').toLowerCase();
  if (uri.includes('prod') && !uri.includes('nonprod')) {
    console.error(
      `[${scriptName}] Aborted: Configured MONGODB_URI appears to target a production database.`
    );
    process.exit(1);
  }
}
