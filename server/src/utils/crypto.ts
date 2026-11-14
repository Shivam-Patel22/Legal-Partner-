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
