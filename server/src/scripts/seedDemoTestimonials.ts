import { connectDB } from '../config/db.js';
import { ensureDemoTestimonialsSeeded } from '../services/cmsDemoSeed.service.js';
import { logger } from '../utils/logger.js';

async function run() {
  await connectDB();
  const res = await ensureDemoTestimonialsSeeded();
  logger.info('Demo testimonials seed completed', { context: res });
  process.exit(0);
}

run().catch((err) => {
  logger.error('Failed to seed demo testimonials', { err });
  process.exit(1);
});
