import { describe, it, expect } from 'vitest';
import {
  extractAdminList,
  formatAdminCurrency,
  formatDateShort,
  formatDateTime,
  formatPlanPrice,
  getServiceModerationActions,
} from '../utils/adminDataFormatters';

describe('Phase 7.0.2 — Admin data formatters', () => {
  it('formats currency and plan prices safely', () => {
    expect(formatAdminCurrency(15000)).toBe('₹15,000');
    expect(formatAdminCurrency(null)).toBe('Unavailable');
    expect(formatAdminCurrency(250, 'USD')).toBe('USD 250');

    expect(formatPlanPrice(0)).toBe('₹0');
    expect(formatPlanPrice('2999')).toBe('₹2,999');
    expect(formatPlanPrice('Custom Quote')).toBe('Custom Quote');
    expect(formatPlanPrice(undefined)).toBe('Price unavailable');
  });

  it('formats dates safely for valid and invalid values', () => {
    expect(formatDateShort(null)).toBe('—');
    expect(formatDateShort('bad-date')).toBe('—');
    expect(formatDateShort('2026-12-28T10:00:00.000Z')).toContain('2026');
    expect(formatDateTime('2026-12-28T10:00:00.000Z')).toContain('2026');
  });

  it('extracts arrays from varied backend list envelopes', () => {
    expect(extractAdminList([1, 2])).toEqual([1, 2]);
    expect(extractAdminList({ items: [{ id: 1 }] })).toEqual([{ id: 1 }]);
    expect(extractAdminList({ roles: ['ADMIN'] })).toEqual(['ADMIN']);
    expect(extractAdminList({ plans: ['starter'] })).toEqual(['starter']);
    expect(extractAdminList(null)).toEqual([]);
  });

  it('derives service moderation actions from status', () => {
    expect(getServiceModerationActions('services', 'PENDING_APPROVAL')).toEqual({
      canApprove: true,
      canReject: true,
      canPause: false,
      canReactivate: false,
    });
    expect(getServiceModerationActions('services', 'ACTIVE').canPause).toBe(true);
    expect(getServiceModerationActions('services', 'PAUSED').canReactivate).toBe(true);
  });
});
