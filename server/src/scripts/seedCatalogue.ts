/* eslint-disable no-console */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ensureDefaultCatalogueSeeded } from '../services/marketplaceSeed.service.js';
import { ServiceCatalogueModel } from '../models/serviceCatalogue.model.js';

async function run() {
  await connectDB();
  await ensureDefaultCatalogueSeeded();
  const count = await ServiceCatalogueModel.countDocuments({ status: 'ACTIVE' });
  console.log(`[seed:catalogue] Active global catalogue services: ${count}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[seed:catalogue] Error:', err);
  process.exit(1);
});
