import { describe, expect, it } from 'vitest';
import {
  canEditPlatformSettings,
  isSensitiveSettingKey,
  validateAdminPricingInput,
  validateCmsBlogInput,
  validateCmsFaqInput,
} from '../utils/adminParityValidators';

describe('Phase 7.0.2.1 — Admin feature parity validators & permission gates', () => {
  it('restricts Platform Settings editing strictly to SUPER_ADMIN', () => {
    expect(canEditPlatformSettings('SUPER_ADMIN')).toBe(true);
    expect(canEditPlatformSettings('PLATFORM_ADMIN')).toBe(false);
    expect(canEditPlatformSettings('PROVIDER')).toBe(false);
    expect(canEditPlatformSettings('CUSTOMER')).toBe(false);
    expect(canEditPlatformSettings(null)).toBe(false);
  });

  it('masks sensitive configuration keys from editing/display', () => {
    expect(isSensitiveSettingKey('RAZORPAY_WEBHOOK_SECRET')).toBe(true);
    expect(isSensitiveSettingKey('BREVO_API_KEY')).toBe(true);
    expect(isSensitiveSettingKey('mongo_uri')).toBe(true);
    expect(isSensitiveSettingKey('SUPPORT_EMAIL')).toBe(false);
    expect(isSensitiveSettingKey('PLATFORM_NAME')).toBe(false);
  });

  it('validates CMS blog, CMS FAQ, and pricing plan inputs', () => {
    expect(validateCmsBlogInput({ title: 'Hi' })).toContain('at least 5');
    expect(validateCmsBlogInput({ title: 'Corporate Law Update 2026' })).toBeNull();

    expect(validateCmsFaqInput({ question: 'Why?', answer: 'Because valid' })).toContain('question');
    expect(validateCmsFaqInput({ question: 'How to book?', answer: 'Ok' })).toContain('answer');
    expect(validateCmsFaqInput({ question: 'How to book?', answer: 'Select any verified service.' })).toBeNull();

    expect(validateAdminPricingInput({ name: '', monthlyPrice: '100', yearlyPrice: '1000' })).toContain('required');
    expect(validateAdminPricingInput({ name: 'Business', monthlyPrice: '-1', yearlyPrice: '1000' })).toContain('Monthly');
    expect(validateAdminPricingInput({ name: 'Business', monthlyPrice: '1999', yearlyPrice: '-5' })).toContain('Yearly');
    expect(validateAdminPricingInput({ name: 'Business', monthlyPrice: '1999', yearlyPrice: '19990' })).toBeNull();
  });
});
