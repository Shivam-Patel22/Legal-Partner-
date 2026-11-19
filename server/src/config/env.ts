import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file if present
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

const DEV_JWT_ACCESS = 'dev_jwt_access_secret_minimum_32_characters_long_for_security';
const DEV_JWT_REFRESH = 'dev_jwt_refresh_secret_minimum_32_characters_long_for_security';
const DEV_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const rawSyntheticAuth = process.env.ENABLE_SYNTHETIC_AUTH;
const ENABLE_SYNTHETIC_AUTH =
  rawSyntheticAuth !== undefined
    ? rawSyntheticAuth === 'true' || rawSyntheticAuth === '1'
    : !isProduction;

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || (!isProduction ? DEV_JWT_ACCESS : '');
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || (!isProduction ? DEV_JWT_REFRESH : '');
const IDENTITY_ENCRYPTION_KEY = process.env.IDENTITY_ENCRYPTION_KEY || (!isProduction ? DEV_ENCRYPTION_KEY : '');

if (isProduction) {
  if (!JWT_ACCESS_SECRET || JWT_ACCESS_SECRET === DEV_JWT_ACCESS) {
    throw new Error('FATAL: JWT_ACCESS_SECRET is required in production and cannot match the dev default secret.');
  }
  if (!JWT_REFRESH_SECRET || JWT_REFRESH_SECRET === DEV_JWT_REFRESH) {
    throw new Error('FATAL: JWT_REFRESH_SECRET is required in production and cannot match the dev default secret.');
  }
  if (!IDENTITY_ENCRYPTION_KEY || IDENTITY_ENCRYPTION_KEY === DEV_ENCRYPTION_KEY) {
    throw new Error('FATAL: IDENTITY_ENCRYPTION_KEY is required in production and cannot match the dev default key.');
  }
}

export const env = {
  NODE_ENV,
  PORT: parseInt(process.env.PORT || '5000', 10),
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/legal_partner',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  IDENTITY_ENCRYPTION_KEY,
  ENABLE_SYNTHETIC_AUTH,
  isProduction,
  isTest,
};
