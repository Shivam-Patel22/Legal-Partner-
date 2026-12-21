#!/usr/bin/env node
/**
 * Safe Platform Admin email migration script.
 * Preserves _id, role, passwordHash, permissions, and account data.
 * Increments tokenVersion to revoke old sessions after email change.
 *
 * Usage:
 *   MONGODB_URI="<uri>" node server/scripts/migrate-admin-email.mjs --to hsmash715@gmail.com [--from admin@legalpartner.example.com] [--dry-run]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_ROOT = path.resolve(__dirname, '..', 'backups');
const SCRYPT_KEY_LEN = 64;

function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, SCRYPT_KEY_LEN);
  return `${salt}:${derivedKey.toString('hex')}`;
}

const args = process.argv.slice(2);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
};

const toEmail = (getArg('--to') || '').trim().toLowerCase();
const fromEmail = (getArg('--from') || '').trim().toLowerCase();
const newPassword = process.env.NEW_ADMIN_PASSWORD || '';
const dryRun = args.includes('--dry-run');
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/legal_partner';

if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
  console.error('Usage: node server/scripts/migrate-admin-email.mjs --to <new-email> [--from <old-email>] [--dry-run]');
  process.exit(1);
}
if (newPassword && newPassword.length < 10) {
  console.error('NEW_ADMIN_PASSWORD must be at least 10 characters long.');
  process.exit(1);
}

async function run() {
  await mongoose.connect(uri);
  const users = mongoose.connection.db.collection('users');

  const admins = await users
    .find({ role: { $in: ['PLATFORM_ADMIN', 'SUPER_ADMIN'] } }, { projection: { passwordHash: 0 } })
    .toArray();
  console.log('Found admin accounts:', admins.map((a) => ({ id: String(a._id), email: a.email, role: a.role, isActive: a.isActive })));

  const target = fromEmail
    ? await users.findOne({ email: fromEmail })
    : await users.findOne({ role: 'PLATFORM_ADMIN' });

  if (!target) {
    console.error('No matching admin account found. Specify --from <current-admin-email>.');
    await mongoose.disconnect();
    process.exit(1);
  }

  if (target.email === toEmail && !newPassword) {
    console.log(`Admin account ${target._id} already uses ${toEmail}. No changes needed.`);
    await mongoose.disconnect();
    return;
  }

  const conflict = await users.findOne({ email: toEmail, _id: { $ne: target._id } }, { projection: { passwordHash: 0 } });
  if (conflict) {
    console.error('CONFLICT: Target email already belongs to another account:', {
      id: String(conflict._id),
      email: conflict.email,
      role: conflict.role,
      isActive: conflict.isActive,
    });
    await mongoose.disconnect();
    process.exit(2);
  }

  if (dryRun) {
    console.log('[DRY RUN] Would update:', {
      id: String(target._id),
      role: target.role,
      from: target.email,
      to: toEmail,
      passwordUpdated: Boolean(newPassword),
      tokenVersionIncrement: 1,
    });
    await mongoose.disconnect();
    return;
  }

  fs.mkdirSync(BACKUP_ROOT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(BACKUP_ROOT, `admin-email-backup-${stamp}.json`);
  const safeBackup = { ...target };
  delete safeBackup.passwordHash;
  fs.writeFileSync(backupFile, JSON.stringify({ backedUpAt: new Date().toISOString(), previous: safeBackup }, null, 2), 'utf8');
  console.log(`Backup written to ${backupFile}`);

  const setFields = { email: toEmail, updatedAt: new Date() };
  if (newPassword) {
    setFields.passwordHash = hashPasswordScrypt(newPassword);
  }

  const result = await users.updateOne(
    { _id: target._id },
    {
      $set: setFields,
      $inc: { tokenVersion: 1 },
    }
  );

  console.log('Migration result:', {
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
    retainedId: String(target._id),
    role: target.role,
    previousEmail: target.email,
    newEmail: toEmail,
    passwordUpdated: Boolean(newPassword),
  });

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
