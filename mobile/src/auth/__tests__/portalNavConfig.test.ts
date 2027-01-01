import { describe, it, expect } from 'vitest';
import {
  CUSTOMER_NAV_ITEMS,
  PROVIDER_NAV_ITEMS,
} from '../../components/navigation/portalNavConfig';

describe('Portal Navigation Drawer Configuration (Phase 9.3.4)', () => {
  it('defines Customer Portal drawer items with unique IDs and authorized routes only', () => {
    const ids = CUSTOMER_NAV_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(CUSTOMER_NAV_ITEMS.length).toBeGreaterThanOrEqual(10);

    for (const item of CUSTOMER_NAV_ITEMS) {
      expect(item.href.startsWith('/(admin)')).toBe(false);
      expect(item.href.startsWith('/(provider)')).toBe(false);
      expect(item.href.startsWith('/(app)')).toBe(false);
      expect(item.label.trim().length).toBeGreaterThan(0);
    }

    expect(ids).toContain('overview');
    expect(ids).toContain('bookings');
    expect(ids).toContain('quotations');
    expect(ids).toContain('consultations');
    expect(ids).toContain('clinics');
    expect(ids).toContain('team');
    expect(ids).toContain('engagements');
    expect(ids).toContain('compliance');
    expect(ids).toContain('invoices');
    expect(ids).toContain('documents');
    expect(ids).toContain('messages');
    expect(ids).toContain('notifications');
    expect(ids).toContain('reviews');
    expect(ids).toContain('applications');
    expect(ids).toContain('services');
    expect(ids).toContain('account');
  });

  it('defines Provider Console drawer items with unique IDs and authorized routes only', () => {
    const ids = PROVIDER_NAV_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PROVIDER_NAV_ITEMS.length).toBeGreaterThanOrEqual(12);

    for (const item of PROVIDER_NAV_ITEMS) {
      expect(item.href.startsWith('/(admin)')).toBe(false);
      expect(item.href.startsWith('/(customer)')).toBe(false);
      expect(item.href.startsWith('/(app)')).toBe(false);
      expect(item.label.trim().length).toBeGreaterThan(0);
    }

    expect(ids).toContain('overview');
    expect(ids).toContain('company');
    expect(ids).toContain('services');
    expect(ids).toContain('bookings');
    expect(ids).toContain('clinics');
    expect(ids).toContain('team');
    expect(ids).toContain('engagements');
    expect(ids).toContain('invoices');
    expect(ids).toContain('practice');
    expect(ids).toContain('jobs');
    expect(ids).toContain('subscription');
    expect(ids).toContain('pricing');
    expect(ids).toContain('messages');
    expect(ids).toContain('notifications');
    expect(ids).toContain('reviews');
    expect(ids).toContain('account');
  });
});
