import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { runSeed } from '../src/scripts/seed.js';
import { FirmModel } from '../src/models/firm.model.js';

export async function setup(): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI);
    const firmCount = await FirmModel.countDocuments();
    await mongoose.disconnect();

    if (firmCount === 0) {
      await runSeed();
    }
  } catch {
    // If DB is offline, test suite handles mock/offline mode gracefully
  }
}
