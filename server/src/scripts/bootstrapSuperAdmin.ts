import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { UserModel } from '../models/user.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { logger } from '../utils/logger.js';

function hashSyntheticPassword(password: string): string {
  return crypto.createHash('sha256').update(`synthetic_salt_${password}`).digest('hex');
}

export async function bootstrapSuperAdmin(): Promise<void> {
  const args = process.argv.slice(2);
  let email = process.env.SUPER_ADMIN_EMAIL || 'superadmin@legalpartner.local';
  let password = process.env.SUPER_ADMIN_PASSWORD || 'LegalPartnerDev2026!';
  let fullName = process.env.SUPER_ADMIN_NAME || 'Master Super Administrator';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--email' && args[i + 1]) {
      email = args[i + 1];
      i++;
    } else if (args[i] === '--password' && args[i + 1]) {
      password = args[i + 1];
      i++;
    } else if (args[i] === '--name' && args[i + 1]) {
      fullName = args[i + 1];
      i++;
    }
  }

  const normalizedEmail = email.toLowerCase().trim();
  const passwordHash = hashSyntheticPassword(password);

  try {
    logger.info('Connecting to MongoDB for Super Admin bootstrap...', {
      context: { uri: env.MONGODB_URI },
    });
    await mongoose.connect(env.MONGODB_URI);

    let superAdmin = await UserModel.findOne({ email: normalizedEmail });

    if (superAdmin) {
      superAdmin.role = 'SUPER_ADMIN';
      superAdmin.passwordHash = passwordHash;
      superAdmin.fullName = fullName;
      superAdmin.isActive = true;
      superAdmin.isSuspended = false;
      await superAdmin.save();
      logger.info(`Updated existing user as SUPER_ADMIN: ${normalizedEmail}`);
    } else {
      superAdmin = await UserModel.create({
        email: normalizedEmail,
        passwordHash,
        role: 'SUPER_ADMIN',
        fullName,
        isActive: true,
        isSuspended: false,
        mfaEnabled: true,
        department: 'Executive Governance',
      });
      logger.info(`Created new SUPER_ADMIN user: ${normalizedEmail}`);
    }

    try {
      await AuditLogModel.createAuditEntry({
        userId: superAdmin._id.toString(),
        userEmail: superAdmin.email,
        userRole: 'SUPER_ADMIN',
        action: 'BOOTSTRAP_SUPER_ADMIN',
        resource: 'SYSTEM',
        resourceId: superAdmin._id.toString(),
        details: { email: normalizedEmail, fullName, method: 'CLI_BOOTSTRAP' },
        status: 'SUCCESS',
      });
    } catch {
      // Ignore initial audit log bootstrap failure
    }

    logger.info('Super Admin bootstrap complete.');
    logger.info(`Credentials: Email: ${normalizedEmail} | Role: SUPER_ADMIN`);
  } catch (error) {
    logger.error('Failed to bootstrap Super Admin', { err: error });
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && process.argv[1].includes('bootstrapSuperAdmin')) {
  bootstrapSuperAdmin();
}
