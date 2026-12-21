#!/usr/bin/env node
/**
 * Safe manual MongoDB backup & restore utility for My Legal Team.
 * Stores backups in server/backups/ (outside public directories, gitignored).
 *
 * Usage:
 *   node server/scripts/db-backup.mjs backup
 *   node server/scripts/db-backup.mjs restore <backup-folder-name>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_ROOT = path.resolve(__dirname, '..', 'backups');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/legal_partner';

async function runBackup() {
  await mongoose.connect(MONGODB_URI);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const targetDir = path.join(BACKUP_ROOT, `backup-${stamp}`);
  fs.mkdirSync(targetDir, { recursive: true });

  const collections = await mongoose.connection.db.listCollections().toArray();
  const manifest = { createdAt: new Date().toISOString(), collections: {} };

  for (const col of collections) {
    const docs = await mongoose.connection.db.collection(col.name).find({}).toArray();
    fs.writeFileSync(path.join(targetDir, `${col.name}.json`), JSON.stringify(docs, null, 2), 'utf8');
    manifest.collections[col.name] = docs.length;
  }

  fs.writeFileSync(path.join(targetDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Backup completed: ${targetDir}`);
  console.log('Collections:', manifest.collections);
  await mongoose.disconnect();
}

async function runRestore(folderName) {
  if (!folderName || folderName.includes('..') || folderName.includes('/') || folderName.includes('\\')) {
    throw new Error('Provide a valid backup folder name inside server/backups/');
  }
  const sourceDir = path.join(BACKUP_ROOT, folderName);
  const manifestPath = path.join(sourceDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Manifest not found at ${manifestPath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  await mongoose.connect(MONGODB_URI);

  for (const colName of Object.keys(manifest.collections || {})) {
    const filePath = path.join(sourceDir, `${colName}.json`);
    if (!fs.existsSync(filePath)) continue;
    const docs = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (Array.isArray(docs) && docs.length > 0) {
      const col = mongoose.connection.db.collection(colName);
      await col.deleteMany({});
      await col.insertMany(docs);
    }
    console.log(`Restored ${colName}: ${docs.length} documents`);
  }
  await mongoose.disconnect();
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'backup') {
  runBackup().catch((err) => {
    console.error('Backup failed:', err);
    process.exit(1);
  });
} else if (cmd === 'restore') {
  runRestore(arg).catch((err) => {
    console.error('Restore failed:', err);
    process.exit(1);
  });
} else {
  console.log('Usage: node server/scripts/db-backup.mjs <backup|restore> [folderName]');
}
