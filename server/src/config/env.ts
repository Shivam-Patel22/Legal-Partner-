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
const DEV_AUDIT_CERT_SECRET = 'dev_audit_certificate_secret_key_minimum_32_chars';

function parseFeatureFlag(name: string): boolean {
  const val = process.env[name];
  if (val !== undefined) {
    return val === 'true' || val === '1';
  }
  return !isProduction; // default ON in dev & test, default OFF in production
}

const features = {
  get PORTABILITY_CALIBRATION(): boolean {
    const feat = process.env.FEATURE_PORTABILITY_CALIBRATION;
    const direct = process.env.PORTABILITY_CALIBRATION;
    if (feat !== undefined) return feat !== 'false' && feat !== '0';
    if (direct !== undefined) return direct !== 'false' && direct !== '0';
    return true; // Core platform differentiator enabled by default across all environments
  },
  FIRM_READINESS: parseFeatureFlag('FEATURE_FIRM_READINESS'),
  CLEARANCE_PACK: parseFeatureFlag('FEATURE_CLEARANCE_PACK'),
  AUDIT_CERTIFICATE: parseFeatureFlag('FEATURE_AUDIT_CERTIFICATE'),
  DPDP_CONSENT_LEDGER: parseFeatureFlag('FEATURE_DPDP_CONSENT_LEDGER'),
  CANDIDATE_VALUE: parseFeatureFlag('FEATURE_CANDIDATE_VALUE'),
  TEAM_LIFTOUT: parseFeatureFlag('FEATURE_TEAM_LIFTOUT') || parseFeatureFlag('FEATURE_TEAM_LIFT_OUT'),
  TEAM_LIFT_OUT: parseFeatureFlag('FEATURE_TEAM_LIFT_OUT') || parseFeatureFlag('FEATURE_TEAM_LIFTOUT'),
  BENCH_MAP: parseFeatureFlag('FEATURE_BENCH_MAP'),
  AI_READINESS: parseFeatureFlag('FEATURE_AI_READINESS') || parseFeatureFlag('FEATURE_AI_READINESS_TAGS'),
  AI_READINESS_TAGS: parseFeatureFlag('FEATURE_AI_READINESS_TAGS') || parseFeatureFlag('FEATURE_AI_READINESS'),
  get ROLE_HOMES(): boolean {
    return process.env.FEATURE_ROLE_HOMES !== 'false' && process.env.FEATURE_ROLE_HOMES !== '0';
  },
  get ACCOUNT_DELETION(): boolean {
    return parseFeatureFlag('FEATURE_ACCOUNT_DELETION');
  },
  get NATIVE_PUSH_NOTIFICATIONS(): boolean {
    return parseFeatureFlag('FEATURE_NATIVE_PUSH_NOTIFICATIONS');
  },
};

const rawSyntheticAuth = process.env.ENABLE_SYNTHETIC_AUTH;
const ENABLE_SYNTHETIC_AUTH =
  rawSyntheticAuth !== undefined
    ? rawSyntheticAuth === 'true' || rawSyntheticAuth === '1'
    : true;

const ENABLE_DEMO_ACCOUNTS = parseFeatureFlag('ENABLE_DEMO_ACCOUNTS');
const TEST_OTP_ENABLED = process.env.TEST_OTP_ENABLED === 'true';
const ALLOW_TEMP_PROD_TEST_OTP = process.env.ALLOW_TEMP_PROD_TEST_OTP === 'true';
const DEMO_SHOW_ADMIN_CREDENTIALS = parseFeatureFlag('DEMO_SHOW_ADMIN_CREDENTIALS');
const DEMO_ACCOUNT_PASSWORD =
  process.env.DEMO_ACCOUNT_PASSWORD || (!isProduction ? 'LegalPartnerDev2026!' : '');

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || (!isProduction ? DEV_JWT_ACCESS : '');
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || (!isProduction ? DEV_JWT_REFRESH : '');
const IDENTITY_ENCRYPTION_KEY = process.env.IDENTITY_ENCRYPTION_KEY || (!isProduction ? DEV_ENCRYPTION_KEY : '');
const AUDIT_CERT_SECRET = process.env.AUDIT_CERT_SECRET || (!isProduction ? DEV_AUDIT_CERT_SECRET : '');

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
  if (features.AUDIT_CERTIFICATE && (!AUDIT_CERT_SECRET || AUDIT_CERT_SECRET === DEV_AUDIT_CERT_SECRET)) {
    throw new Error('FATAL: AUDIT_CERT_SECRET is required in production when FEATURE_AUDIT_CERTIFICATE is enabled.');
  }
  if (ENABLE_DEMO_ACCOUNTS && !DEMO_ACCOUNT_PASSWORD) {
    throw new Error('FATAL: DEMO_ACCOUNT_PASSWORD is required in production when ENABLE_DEMO_ACCOUNTS is enabled.');
  }
  if (TEST_OTP_ENABLED && !ALLOW_TEMP_PROD_TEST_OTP) {
    throw new Error(
      'FATAL: TEST_OTP_ENABLED cannot be enabled when NODE_ENV=production without explicit ALLOW_TEMP_PROD_TEST_OTP=true.'
    );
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
  AUDIT_CERT_SECRET,
  ENABLE_SYNTHETIC_AUTH,
  ENABLE_DEMO_ACCOUNTS,
  DEMO_SHOW_ADMIN_CREDENTIALS,
  DEMO_ACCOUNT_PASSWORD,
  features,
  get consultantCommissionRate(): number {
    const raw = Number.parseFloat(process.env.CONSULTANT_COMMISSION_RATE || '0.20');
    return Number.isFinite(raw) && raw >= 0 && raw <= 0.5 ? raw : 0.20;
  },
  razorpay: {
    get mode(): 'test' | 'live' {
      return process.env.RAZORPAY_MODE?.trim().toLowerCase() === 'live' ? 'live' : 'test';
    },
    get testKeyId(): string {
      return (process.env.RAZORPAY_TEST_KEY_ID || '').trim();
    },
    get testKeySecret(): string {
      return (process.env.RAZORPAY_TEST_KEY_SECRET || '').trim();
    },
    get liveKeyId(): string {
      return (process.env.RAZORPAY_LIVE_KEY_ID || '').trim();
    },
    get liveKeySecret(): string {
      return (process.env.RAZORPAY_LIVE_KEY_SECRET || '').trim();
    },
    get legacyKeyId(): string {
      return (process.env.RAZORPAY_KEY_ID || '').trim();
    },
    get legacyKeySecret(): string {
      return (process.env.RAZORPAY_KEY_SECRET || '').trim();
    },
    get webhookSecret(): string {
      return (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    },
  },
  isProduction,
  isTest,
};
