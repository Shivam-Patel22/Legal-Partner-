import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { UserModel } from '../models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { BookingModel, QuotationModel } from '../models/booking.model.js';

async function run() {
  if (env.isProduction && !process.argv.includes('--force-nonprod')) {
    console.error('[seed:marketplace:cleanup] Refusing to run in production environment.');
    process.exit(1);
  }

  await connectDB();

  const demoUsers = await UserModel.find({ email: /@demo\.legalpartner\.local$/i }).select('_id').lean();
  const demoUserIds = demoUsers.map((u) => u._id);

  const demoCompanies = await CompanyModel.find({ slug: /-demo$/i }).select('_id').lean();
  const demoCompanyIds = demoCompanies.map((c) => c._id);

  const [bookingsRes, quotesRes, servicesRes, membershipsRes, companiesRes, usersRes] = await Promise.all([
    BookingModel.deleteMany({ bookingCode: /^LP-DEMO-BK-/ }),
    QuotationModel.deleteMany({ companyId: { $in: demoCompanyIds } }),
    ServiceListingModel.deleteMany({ slug: /-demo$/i }),
    CompanyMembershipModel.deleteMany({ companyId: { $in: demoCompanyIds } }),
    CompanyModel.deleteMany({ _id: { $in: demoCompanyIds } }),
    UserModel.deleteMany({ _id: { $in: demoUserIds } }),
  ]);

  console.log('[seed:marketplace:cleanup] Removed demo records:', {
    users: usersRes.deletedCount,
    companies: companiesRes.deletedCount,
    memberships: membershipsRes.deletedCount,
    services: servicesRes.deletedCount,
    bookings: bookingsRes.deletedCount,
    quotations: quotesRes.deletedCount,
  });

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[seed:marketplace:cleanup] Error:', err);
  process.exit(1);
});
