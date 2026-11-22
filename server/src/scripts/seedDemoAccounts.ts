import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { UserModel, UserRole } from '../models/user.model.js';
import { hashPasswordSync } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';

export interface DemoAccountSeed {
  email: string;
  role: UserRole;
  fullName: string;
  department: string;
}

export const CANONICAL_DEMO_USERS: DemoAccountSeed[] = [
  {
    email: 'superadmin@synthetic.legalpartner.local',
    role: 'SUPER_ADMIN',
    fullName: 'Master Super Administrator (Root Governance)',
    department: 'Root Governance',
  },
  {
    email: 'admin@synthetic.legalpartner.local',
    role: 'PLATFORM_ADMIN',
    fullName: 'Admin User (Synthetic)',
    department: 'Platform Administration',
  },
  {
    email: 'recruiter@synthetic.legalpartner.local',
    role: 'RECRUITER',
    fullName: 'Rahul Sharma (Synthetic Recruiter)',
    department: 'Lateral Partner Practice',
  },
  {
    email: 'senior.consultant@synthetic.legalpartner.local',
    role: 'SENIOR_CONSULTANT',
    fullName: 'Alistair Finch (Senior Consultant)',
    department: 'Executive Search',
  },
  {
    email: 'consultant@synthetic.legalpartner.local',
    role: 'CONSULTANT',
    fullName: 'Devika Rao (Consultant)',
    department: 'Associate & Counsel Practice',
  },
  {
    email: 'analyst@synthetic.legalpartner.local',
    role: 'RESEARCH_ANALYST',
    fullName: 'Ananya Roy (Synthetic Analyst)',
    department: 'Market Intelligence',
  },
  {
    email: 'account.manager@synthetic.legalpartner.local',
    role: 'ACCOUNT_MANAGER',
    fullName: 'Vikram Mehta (Synthetic AM)',
    department: 'Institutional Client Services',
  },
  {
    email: 'managing.partner@synthetic.apexfirm.local',
    role: 'FIRM_USER',
    fullName: 'Suresh Singhania (Synthetic Partner)',
    department: 'Firm Hiring Committee',
  },
  {
    email: 'candidate@synthetic.lawyer.local',
    role: 'CANDIDATE',
    fullName: 'Corporate Partner Candidate (Synthetic)',
    department: 'M&A Practice',
  },
  {
    email: 'compliance@synthetic.legalpartner.local',
    role: 'COMPLIANCE_OFFICER',
    fullName: 'Pooja Iyer (Synthetic Compliance)',
    department: 'Ethics & Regulatory Affairs',
  },
];

export async function seedDemoAccounts(): Promise<{ upsertedCount: number }> {
  const isDirectConnection = mongoose.connection.readyState !== 1;
  if (isDirectConnection) {
    await mongoose.connect(env.MONGODB_URI);
  }

  const password = env.DEMO_ACCOUNT_PASSWORD || 'LegalPartnerDev2026!';
  const passwordHash = hashPasswordSync(password);

  let upsertedCount = 0;
  for (const demoUser of CANONICAL_DEMO_USERS) {
    await UserModel.findOneAndUpdate(
      { email: demoUser.email },
      {
        $set: {
          email: demoUser.email,
          role: demoUser.role,
          fullName: demoUser.fullName,
          department: demoUser.department,
          passwordHash,
          isActive: true,
          isSuspended: false,
          mfaEnabled: true,
        },
      },
      { upsert: true, new: true }
    );
    upsertedCount++;
  }

  logger.info(`Successfully seeded/updated ${upsertedCount} demo accounts with canonical password hash.`);

  if (isDirectConnection) {
    await mongoose.disconnect();
  }

  return { upsertedCount };
}

// Auto-run if executed directly as a script
if (process.argv[1]?.includes('seedDemoAccounts')) {
  seedDemoAccounts()
    .then(({ upsertedCount }) => {
      // eslint-disable-next-line no-console
      console.log(`[seed:demo] Completed: ${upsertedCount} demo users provisioned.`);
      process.exit(0);
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[seed:demo] Error provisioning demo accounts:', err);
      process.exit(1);
    });
}
