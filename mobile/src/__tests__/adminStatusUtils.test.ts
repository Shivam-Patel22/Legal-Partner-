import { describe, it, expect } from 'vitest';
import {
  canApproveOrReject,
  getProviderActions,
  getStatusTone,
  mapStatusToneToBadgeTone,
  normalizeStatus,
} from '../utils/adminStatusUtils';

describe('Phase 7.0.2 — Admin status utilities', () => {
  it('normalizes status strings and assigns semantic tones', () => {
    expect(normalizeStatus('  verified  ')).toBe('VERIFIED');
    expect(normalizeStatus(null)).toBe('PENDING');

    expect(getStatusTone('VERIFIED')).toBe('success');
    expect(getStatusTone('PAID')).toBe('success');
    expect(getStatusTone('REJECTED')).toBe('danger');
    expect(getStatusTone('VOID')).toBe('danger');
    expect(getStatusTone('IN_PROGRESS')).toBe('info');
    expect(getStatusTone('PENDING')).toBe('warning');
    expect(mapStatusToneToBadgeTone('danger')).toBe('error');
  });

  it('gates approval and provider actions accurately', () => {
    expect(canApproveOrReject('PENDING')).toBe(true);
    expect(canApproveOrReject('SUBMITTED')).toBe(true);
    expect(canApproveOrReject('VERIFIED')).toBe(false);

    expect(getProviderActions('PENDING')).toEqual({ canVerify: true, canReject: true });
    expect(getProviderActions('VERIFIED')).toEqual({ canVerify: false, canReject: false });
    expect(getProviderActions('REJECTED')).toEqual({ canVerify: false, canReject: false });
  });
});
