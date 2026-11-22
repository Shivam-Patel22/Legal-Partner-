import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AccessRequestModel } from '../models/accessRequest.model.js';
import { logger } from '../utils/logger.js';

export async function purgeOldAccessRequests(execute = false): Promise<{ matchedCount: number; deletedCount: number }> {
  const isDirectConnection = mongoose.connection.readyState !== 1;
  if (isDirectConnection) {
    await mongoose.connect(env.MONGODB_URI);
  }

  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const filter = {
    status: { $in: ['REJECTED', 'CANCELLED'] },
    updatedAt: { $lt: ninetyDaysAgo },
  };

  const matchedCount = await AccessRequestModel.countDocuments(filter);

  let deletedCount = 0;
  if (execute) {
    const res = await AccessRequestModel.deleteMany(filter);
    deletedCount = res.deletedCount || 0;
    logger.info(`[access-requests:purge] Purged ${deletedCount} archived access requests older than 90 days.`);
  } else {
    logger.info(
      `[access-requests:purge] DRY RUN: Found ${matchedCount} access requests eligible for purging older than 90 days (pass --execute to delete).`
    );
  }

  if (isDirectConnection) {
    await mongoose.disconnect();
  }

  return { matchedCount, deletedCount };
}

if (process.argv[1]?.includes('purgeAccessRequests')) {
  const execute = process.argv.includes('--execute');
  purgeOldAccessRequests(execute)
    .then(({ matchedCount, deletedCount }) => {
      // eslint-disable-next-line no-console
      console.log(`[access-requests:purge] Matched: ${matchedCount}, Deleted: ${deletedCount} (execute=${execute})`);
      process.exit(0);
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[access-requests:purge] Error during purge:', err);
      process.exit(1);
    });
}
