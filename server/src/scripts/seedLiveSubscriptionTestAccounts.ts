/* eslint-disable no-console */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import {
  DEFAULT_PLAN_FEATURES,
  type CanonicalPlanKey,
} from '../config/subscriptionFeatures.js';
import { CompanyMembershipModel, CompanyModel } from '../models/company.model.js';
import { UserSubscriptionModel } from '../models/subscriptionPayment.model.js';
import { UserModel } from '../models/user.model.js';
import { hashPasswordSync } from '../utils/crypto.js';

interface LiveTestSpec {
  email: string;
  fullName: string;
  companyName: string;
  companySlug: string;
  planKey: string;
  canonicalPlan: CanonicalPlanKey;
  planName: string;
}

const LIVE_TEST_ACCOUNTS: readonly LiveTestSpec[] = [
  {
    email: 'test.starter@mylegalteam.cv',
    fullName: '[TEST] Starter Account',
    companyName: '[TEST] Starter Legal Practice',
    companySlug: 'synth-live-test-starter',
    planKey: 'starter',
    canonicalPlan: 'starter',
    planName: 'Starter',
  },
  {
    email: 'test.professional@mylegalteam.cv',
    fullName: '[TEST] Professional Account',
    companyName: '[TEST] Professional Legal Practice',
    companySlug: 'synth-live-test-professional',
    planKey: 'professional',
    canonicalPlan: 'professional',
    planName: 'Professional',
  },
  {
    email: 'test.firm@mylegalteam.cv',
    fullName: '[TEST] Firm Account',
    companyName: '[TEST] Firm Legal Associates',
    companySlug: 'synth-live-test-firm',
    planKey: 'business',
    canonicalPlan: 'firm',
    planName: 'Firm',
  },
  {
    email: 'test.enterprise@mylegalteam.cv',
    fullName: '[TEST] Enterprise Account',
    companyName: '[TEST] Enterprise Legal Corp',
    companySlug: 'synth-live-test-enterprise',
    planKey: 'enterprise',
    canonicalPlan: 'enterprise',
    planName: 'Enterprise',
  },
];

async function run(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const isCleanup = args.has('--cleanup');
  const isConfirmedProd = args.has('--confirm-production-test-accounts');

  if (process.env.NODE_ENV === 'production' && !isConfirmedProd) {
    console.error(
      'REFUSED: Pass --confirm-production-test-accounts explicitly to run against production MongoDB.'
    );
    process.exit(1);
  }

  await connectDB();

  try {
    if (isCleanup) {
      for (const spec of LIVE_TEST_ACCOUNTS) {
        const user = await UserModel.findOne({ email: spec.email });
        const company = await CompanyModel.findOne({ slug: spec.companySlug });
        if (user) {
          await UserSubscriptionModel.deleteOne({ userId: user._id });
          await CompanyMembershipModel.deleteMany({ userId: user._id });
          await UserModel.deleteOne({ _id: user._id });
        }
        if (company) {
          await CompanyModel.deleteOne({ _id: company._id });
        }
        console.log(`CLEANED: ${spec.email}`);
      }
      return;
    }

    const password = (process.env.LIVE_TEST_ACCOUNT_PASSWORD || '1234567890').trim();
    const passwordHash = hashPasswordSync(password);
    const now = new Date();
    const oneYearAhead = new Date(now);
    oneYearAhead.setUTCFullYear(oneYearAhead.getUTCFullYear() + 1);

    for (const spec of LIVE_TEST_ACCOUNTS) {
      let user = await UserModel.findOne({ email: spec.email });
      let action = 'UPDATED';

      if (user) {
        // Safety: refuse to overwrite a genuine non-test account
        if (user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN') {
          console.error(`SKIPPED (admin safety guard): ${spec.email}`);
          continue;
        }
        user.passwordHash = passwordHash;
        user.isActive = true;
        user.isSuspended = false;
        user.tokenVersion = (user.tokenVersion ?? 0) + 1;
        await user.save();
      } else {
        action = 'CREATED';
        user = await UserModel.create({
          email: spec.email,
          passwordHash,
          fullName: spec.fullName,
          role: 'PROVIDER_ADMIN',
          companyName: spec.companyName,
          isActive: true,
          isSuspended: false,
        });
      }

      let company = await CompanyModel.findOne({ slug: spec.companySlug });
      if (!company) {
        company = await CompanyModel.create({
          ownerId: user._id,
          name: spec.companyName,
          slug: spec.companySlug,
          legalEntityType: 'Law Firm / LLP',
          headquarters: 'Mumbai',
          contactEmail: spec.email,
          authorizedRepresentative: {
            name: spec.fullName,
            title: 'Test Representative',
            email: spec.email,
          },
          verificationStatus: 'VERIFIED',
          isActive: true,
        });
      }

      if (!user.companyId) {
        user.companyId = company._id as mongoose.Types.ObjectId;
        await user.save();
      }

      const membership = await CompanyMembershipModel.findOne({
        companyId: company._id,
        userId: user._id,
      });
      if (!membership) {
        await CompanyMembershipModel.create({
          companyId: company._id,
          userId: user._id,
          role: 'OWNER',
          status: 'ACTIVE',
        });
      }

      // Synthetic subscription only — NO payment gateway transaction or revenue record created
      await UserSubscriptionModel.findOneAndUpdate(
        { userId: user._id },
        {
          $set: {
            companyId: company._id,
            planKey: spec.planKey,
            planName: spec.planName,
            billingCycle: 'yearly',
            status: 'ACTIVE',
            startDate: now,
            endDate: oneYearAhead,
            lastTransactionId: `SYNTHETIC-LIVE-TEST-${spec.canonicalPlan.toUpperCase()}`,
            entitlements: [...DEFAULT_PLAN_FEATURES[spec.canonicalPlan]],
          },
        },
        { upsert: true, new: true }
      );

      console.log(`${action}: ${spec.email} | Plan: ${spec.planName} | Status: ACTIVE`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('Live subscription test account script failed:', err);
  process.exit(1);
});
