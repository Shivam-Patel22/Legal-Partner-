/* eslint-disable no-console */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ensureDefaultCategoriesSeeded } from '../services/marketplaceSeed.service.js';
import { assertDemoSeedAllowed } from './demo/safety.js';
import {
  seedDemoUsers,
  seedDemoCompanies,
  seedDemoServices,
  seedDemoBookingsQuotationsAndComms,
} from './demo/seedDemoData.js';

async function run() {
  assertDemoSeedAllowed('seed:marketplace');
  await connectDB();
  await ensureDefaultCategoriesSeeded();

  const { byEmail: userByEmail, count: users } = await seedDemoUsers();
  const { bySlug: companyBySlug, count: companies } = await seedDemoCompanies(userByEmail);
  const { bySlug: serviceBySlug, count: services } = await seedDemoServices(companyBySlug);
  const commCounts = await seedDemoBookingsQuotationsAndComms(userByEmail, serviceBySlug);

  console.log('\n[seed:marketplace] Summary:', {
    users,
    companies,
    services,
    ...commCounts,
  });

  console.log('\n=== DEMO LOGIN CREDENTIALS ===');
  console.log('Admin:      admin@legalpartner.example.com     / Admin123!');
  console.log('Customer:   customer@legalpartner.example.com  / Demo123!');
  console.log('Provider 1: provider1@legalpartner.example.com / Demo123! (Apex Legal Associates)');
  console.log('Provider 2: provider2@legalpartner.example.com / Demo123! (Meridian Law Partners)');
  console.log('Provider 3: provider3@legalpartner.example.com / Demo123! (Crestline Corporate Legal)\n');

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[seed:marketplace] Failed:', err);
  process.exit(1);
});
