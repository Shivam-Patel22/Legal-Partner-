/* eslint-disable no-console */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { UserModel } from '../models/user.model.js';
import { CompanyModel, CompanyMembershipModel } from '../models/company.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { BookingModel, QuotationModel } from '../models/booking.model.js';
import { ConversationModel } from '../models/conversation.model.js';
import { MessageModel } from '../models/message.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { assertDemoSeedAllowed } from './demo/safety.js';
import { DEMO_EMAIL_REGEX, DEMO_SLUG_REGEX, DEMO_BOOKING_REGEX } from './demo/seedDemoData.js';

async function run() {
  assertDemoSeedAllowed('seed:marketplace:cleanup');
  await connectDB();

  const demoUsers = await UserModel.find({ email: DEMO_EMAIL_REGEX }).select('_id').lean();
  const demoUserIds = demoUsers.map((u) => u._id);

  const demoCompanies = await CompanyModel.find({ slug: DEMO_SLUG_REGEX }).select('_id').lean();
  const demoCompanyIds = demoCompanies.map((c) => c._id);

  const demoBookings = await BookingModel.find({ bookingCode: DEMO_BOOKING_REGEX }).select('_id conversationId').lean();
  const demoConvIds = demoBookings.map((b) => b.conversationId).filter(Boolean);

  const [messagesRes, convsRes, notifsRes, bookingsRes, quotesRes, servicesRes, membershipsRes, companiesRes, usersRes] =
    await Promise.all([
      MessageModel.deleteMany({ conversationId: { $in: demoConvIds } }),
      ConversationModel.deleteMany({ _id: { $in: demoConvIds } }),
      NotificationModel.deleteMany({ userId: { $in: demoUserIds }, title: /^\[DEMO\]/ }),
      BookingModel.deleteMany({ bookingCode: DEMO_BOOKING_REGEX }),
      QuotationModel.deleteMany({ companyId: { $in: demoCompanyIds } }),
      ServiceListingModel.deleteMany({ slug: DEMO_SLUG_REGEX }),
      CompanyMembershipModel.deleteMany({ companyId: { $in: demoCompanyIds } }),
      CompanyModel.deleteMany({ _id: { $in: demoCompanyIds } }),
      UserModel.deleteMany({ _id: { $in: demoUserIds } }),
    ]);

  console.log('[seed:marketplace:cleanup] Removed demo records only:', {
    users: usersRes.deletedCount,
    companies: companiesRes.deletedCount,
    memberships: membershipsRes.deletedCount,
    services: servicesRes.deletedCount,
    bookings: bookingsRes.deletedCount,
    quotations: quotesRes.deletedCount,
    conversations: convsRes.deletedCount,
    messages: messagesRes.deletedCount,
    notifications: notifsRes.deletedCount,
  });

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[seed:marketplace:cleanup] Error:', err);
  process.exit(1);
});
