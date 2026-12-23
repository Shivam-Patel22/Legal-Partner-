/* eslint-disable no-console */
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { DEFAULT_PLAN_FEATURES } from '../config/subscriptionFeatures.js';
import {
  SubscriptionTransactionModel,
  UserSubscriptionModel,
} from '../models/subscriptionPayment.model.js';
import { UserModel } from '../models/user.model.js';
import { hashPasswordSync } from '../utils/crypto.js';

type ScenarioKey = 'FREE' | 'ACTIVE_PAID' | 'EXPIRED' | 'CANCELLED' | 'PENDING_PAYMENT';

interface ScenarioSpec {
  key: ScenarioKey;
  email: string;
  fullName: string;
  description: string;
}

const SCENARIOS: readonly ScenarioSpec[] = [
  {
    key: 'FREE',
    email: 'sub-test.free@synthetic.local',
    fullName: '[TEST] Free Subscription User',
    description: 'No paid subscription record (baseline Starter entitlement)',
  },
  {
    key: 'ACTIVE_PAID',
    email: 'sub-test.active@synthetic.local',
    fullName: '[TEST] Active Paid Subscription User',
    description: 'ACTIVE Professional yearly subscription + SUCCESS synthetic transaction',
  },
  {
    key: 'EXPIRED',
    email: 'sub-test.expired@synthetic.local',
    fullName: '[TEST] Expired Subscription User',
    description: 'EXPIRED Firm subscription (ended 30 days ago)',
  },
  {
    key: 'CANCELLED',
    email: 'sub-test.cancelled@synthetic.local',
    fullName: '[TEST] Cancelled Subscription User',
    description: 'CANCELLED Starter subscription + CANCELLED synthetic transaction',
  },
  {
    key: 'PENDING_PAYMENT',
    email: 'sub-test.pending@synthetic.local',
    fullName: '[TEST] Pending Payment User',
    description: 'No active subscription + PENDING synthetic payment transaction',
  },
];

async function run(): Promise<void> {
  if (env.NODE_ENV === 'production') {
    console.error('REFUSED: Cannot run subscription test seed script when NODE_ENV=production.');
    process.exit(1);
  }

  const testPassword = (process.env.TEST_ACCOUNT_PASSWORD || 'LegalPartnerDev2026!').trim();
  const passwordHash = hashPasswordSync(testPassword);

  await connectDB();

  try {
    const now = new Date();
    const oneYearAgo = new Date(now);
    oneYearAgo.setUTCFullYear(oneYearAgo.getUTCFullYear() - 1);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const oneYearAhead = new Date(now);
    oneYearAhead.setUTCFullYear(oneYearAhead.getUTCFullYear() + 1);

    const summary: Array<{ scenario: ScenarioKey; email: string; details: string }> = [];

    for (const spec of SCENARIOS) {
      // Idempotently ensure synthetic test user exists; never touch real users
      let user = await UserModel.findOne({ email: spec.email });
      if (!user) {
        user = await UserModel.create({
          email: spec.email,
          passwordHash,
          fullName: spec.fullName,
          role: 'PROVIDER_ADMIN',
          companyName: '[TEST] Subscription Test Practice',
          isActive: true,
          isSuspended: false,
        });
      }

      const userId = user._id as mongoose.Types.ObjectId;

      if (spec.key === 'FREE') {
        await UserSubscriptionModel.deleteOne({ userId });
      } else if (spec.key === 'ACTIVE_PAID') {
        const txId = 'SYNTH-SUB-TXN-ACTIVE-001';
        await SubscriptionTransactionModel.updateOne(
          { transactionId: txId },
          {
            $setOnInsert: {
              transactionId: txId,
              userId,
              planId: 'professional',
              planKey: 'professional',
              planName: 'Professional',
              billingCycle: 'yearly',
              amount: 14990,
              taxRate: 0,
              taxAmount: 0,
              totalAmount: 14990,
              currency: 'INR',
              gateway: 'SYNTHETIC_TEST',
              status: 'SUCCESS',
              paymentMethod: 'TEST_SEED',
              subscriptionStartDate: now,
              subscriptionEndDate: oneYearAhead,
              verifiedAt: now,
              paidAt: now,
            },
          },
          { upsert: true }
        );
        await UserSubscriptionModel.findOneAndUpdate(
          { userId },
          {
            $set: {
              planKey: 'professional',
              planName: 'Professional',
              billingCycle: 'yearly',
              status: 'ACTIVE',
              startDate: now,
              endDate: oneYearAhead,
              lastTransactionId: txId,
              entitlements: [...DEFAULT_PLAN_FEATURES.professional],
            },
          },
          { upsert: true, new: true }
        );
      } else if (spec.key === 'EXPIRED') {
        const txId = 'SYNTH-SUB-TXN-EXPIRED-001';
        await SubscriptionTransactionModel.updateOne(
          { transactionId: txId },
          {
            $setOnInsert: {
              transactionId: txId,
              userId,
              planId: 'business',
              planKey: 'business',
              planName: 'Firm',
              billingCycle: 'yearly',
              amount: 29990,
              taxRate: 0,
              taxAmount: 0,
              totalAmount: 29990,
              currency: 'INR',
              gateway: 'SYNTHETIC_TEST',
              status: 'SUCCESS',
              paymentMethod: 'TEST_SEED',
              subscriptionStartDate: oneYearAgo,
              subscriptionEndDate: thirtyDaysAgo,
              verifiedAt: oneYearAgo,
              paidAt: oneYearAgo,
            },
          },
          { upsert: true }
        );
        await UserSubscriptionModel.findOneAndUpdate(
          { userId },
          {
            $set: {
              planKey: 'business',
              planName: 'Firm',
              billingCycle: 'yearly',
              status: 'EXPIRED',
              startDate: oneYearAgo,
              endDate: thirtyDaysAgo,
              lastTransactionId: txId,
              entitlements: [...DEFAULT_PLAN_FEATURES.firm],
            },
          },
          { upsert: true, new: true }
        );
      } else if (spec.key === 'CANCELLED') {
        const txId = 'SYNTH-SUB-TXN-CANCELLED-001';
        await SubscriptionTransactionModel.updateOne(
          { transactionId: txId },
          {
            $setOnInsert: {
              transactionId: txId,
              userId,
              planId: 'starter',
              planKey: 'starter',
              planName: 'Starter',
              billingCycle: 'monthly',
              amount: 799,
              taxRate: 0,
              taxAmount: 0,
              totalAmount: 799,
              currency: 'INR',
              gateway: 'SYNTHETIC_TEST',
              status: 'CANCELLED',
              failureReason: 'Payment was cancelled before completion.',
              cancelledAt: now,
            },
          },
          { upsert: true }
        );
        await UserSubscriptionModel.findOneAndUpdate(
          { userId },
          {
            $set: {
              planKey: 'starter',
              planName: 'Starter',
              billingCycle: 'monthly',
              status: 'CANCELLED',
              startDate: thirtyDaysAgo,
              endDate: now,
              lastTransactionId: txId,
              entitlements: [...DEFAULT_PLAN_FEATURES.starter],
            },
          },
          { upsert: true, new: true }
        );
      } else if (spec.key === 'PENDING_PAYMENT') {
        const txId = 'SYNTH-SUB-TXN-PENDING-001';
        await UserSubscriptionModel.deleteOne({ userId });
        await SubscriptionTransactionModel.updateOne(
          { transactionId: txId },
          {
            $setOnInsert: {
              transactionId: txId,
              userId,
              planId: 'professional',
              planKey: 'professional',
              planName: 'Professional',
              billingCycle: 'monthly',
              amount: 1499,
              taxRate: 0,
              taxAmount: 0,
              totalAmount: 1499,
              currency: 'INR',
              gateway: 'SYNTHETIC_TEST',
              status: 'PENDING',
            },
          },
          { upsert: true }
        );
      }

      summary.push({ scenario: spec.key, email: spec.email, details: spec.description });
    }

    console.log('\n=== SUBSCRIPTION TEST ACCOUNTS SEEDED (STAGING/DEV ONLY) ===');
    for (const row of summary) {
      console.log(`- [${row.scenario}] ${row.email} — ${row.details}`);
    }
    console.log('Password source: TEST_ACCOUNT_PASSWORD env (hashed with existing hashPasswordSync).\n');
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('Subscription test seeding failed:', err);
  process.exit(1);
});
