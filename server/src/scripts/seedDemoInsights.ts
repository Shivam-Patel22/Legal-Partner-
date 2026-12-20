import { connectDB } from '../config/db.js';
import { ensureDemoInsightsSeeded } from '../services/cmsDemoSeed.service.js';
import { logger } from '../utils/logger.js';

async function run() {
  await connectDB();
  const res = await ensureDemoInsightsSeeded();
  logger.info('Demo insights seed completed', { context: res });
  process.exit(0);
}

run().catch((err) => {
  logger.error('Failed to seed demo insights', { err });
  process.exit(1);
});
