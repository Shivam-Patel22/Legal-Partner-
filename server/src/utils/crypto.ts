import crypto from 'node:crypto';
import { env } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard 96-bit IV for AES-GCM

function getEncryptionKey(): Buffer {
  const hexKey = env.IDENTITY_ENCRYPTION_KEY;
  if (!hexKey || hexKey.length !== 64) {
    throw new Error('IDENTITY_ENCRYPTION_KEY must be a 64-character (32-byte) hex string');
  }
  return Buffer.from(hexKey, 'hex');
}

export interface EncryptedPayload {
  encryptedData: string;
  iv: string;
  authTag: string;
}

export function encryptIdentity(data: Record<string, unknown>): EncryptedPayload {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const plaintext = JSON.stringify(data);
  let ciphertext = cipher.update(plaintext, 'utf8', 'base64');
  ciphertext += cipher.final('base64');

  const authTag = cipher.getAuthTag();

  return {
    encryptedData: ciphertext,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

export function decryptIdentity(payload: EncryptedPayload): Record<string, unknown> {
  const key = getEncryptionKey();
  const iv = Buffer.from(payload.iv, 'hex');
  const authTag = Buffer.from(payload.authTag, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let plaintext = decipher.update(payload.encryptedData, 'base64', 'utf8');
  plaintext += decipher.final('utf8');

  return JSON.parse(plaintext);
}

export function encryptString(text: string): EncryptedPayload {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let ciphertext = cipher.update(text, 'utf8', 'base64');
  ciphertext += cipher.final('base64');
  const authTag = cipher.getAuthTag();

  return {
    encryptedData: ciphertext,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

export function decryptString(payload: EncryptedPayload): string {
  const key = getEncryptionKey();
  const iv = Buffer.from(payload.iv, 'hex');
  const authTag = Buffer.from(payload.authTag, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let plaintext = decipher.update(payload.encryptedData, 'base64', 'utf8');
  plaintext += decipher.final('utf8');

  return plaintext;
}

const SCRYPT_KEY_LEN = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEY_LEN, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

export function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, SCRYPT_KEY_LEN);
  return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (!storedHash) {
    return { valid: false, needsRehash: false };
  }

  // Support legacy static-salt SHA-256 format for seamless migration
  if (!storedHash.includes(':')) {
    const legacyHash = crypto
      .createHash('sha256')
      .update(`synthetic_salt_${password}`)
      .digest('hex');
    const legacyBuffer = Buffer.from(legacyHash, 'utf8');
    const storedBuffer = Buffer.from(storedHash, 'utf8');
    const valid =
      legacyBuffer.length === storedBuffer.length &&
      crypto.timingSafeEqual(legacyBuffer, storedBuffer);
    return { valid, needsRehash: valid };
  }

  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash) {
    return { valid: false, needsRehash: false };
  }

  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEY_LEN, (err, derivedKey) => {
      if (err) return reject(err);
      const hashBuffer = Buffer.from(hash, 'hex');
      const valid =
        hashBuffer.length === derivedKey.length &&
        crypto.timingSafeEqual(hashBuffer, derivedKey);
      resolve({ valid, needsRehash: false });
    });
  });
}
