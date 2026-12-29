import { describe, expect, it } from 'vitest';
import {
  isWorkshopRegistered,
  sanitizeCmsSlug,
  stripUntrustedHtml,
  validateConsultantApplication,
} from '../utils/secondaryFeaturesHelpers';

describe('Phase 7.0.3 — Secondary feature consolidation helpers', () => {
  it('sanitizes dynamic CMS slugs safely and rejects unsafe strings', () => {
    expect(sanitizeCmsSlug(' About-Us ')).toBe('about-us');
    expect(sanitizeCmsSlug(['privacy-policy'])).toBe('privacy-policy');
    expect(sanitizeCmsSlug('../secret')).toBeNull();
    expect(sanitizeCmsSlug('bad/slug?x=1')).toBeNull();
    expect(sanitizeCmsSlug('')).toBeNull();
  });

  it('strips untrusted HTML and script blocks for safe native rendering', () => {
    const raw = '<script>alert(1)</script><p>Hello&nbsp;<b>World</b></p><p>Second &amp; final</p>';
    expect(stripUntrustedHtml(raw)).toBe('Hello World\n\nSecond & final');
    expect(stripUntrustedHtml(null)).toBe('');
  });

  it('validates consultant applications and workshop registration lookup', () => {
    expect(validateConsultantApplication({ fullName: 'A', email: 'a@b.com' })).toContain('full name');
    expect(validateConsultantApplication({ fullName: 'Priya Nair', email: 'not-an-email' })).toContain('valid email');
    expect(validateConsultantApplication({ fullName: 'Priya Nair', email: 'priya@firm.in', specialty: 'Corporate' })).toBeNull();

    const set = new Set(['ws-1', 'ws-2']);
    expect(isWorkshopRegistered(set, 'ws-1')).toBe(true);
    expect(isWorkshopRegistered(set, 'ws-9')).toBe(false);
  });
});
