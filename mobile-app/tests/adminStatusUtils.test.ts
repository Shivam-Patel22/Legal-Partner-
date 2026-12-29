import { describe, expect, it } from 'vitest';
import {
  canApproveOrReject,
  getProviderActions,
  getStatusTone,
  normalizeStatus,
} from '../components/admin/statusUtils';

describe('admin statusUtils', () => {
  it('normalizes casing and falls back to PENDING when empty', () => {
    expect(normalizeStatus('approved')).toBe('APPROVED');
    expect(normalizeStatus('  rejected  ')).toBe('REJECTED');
    expect(normalizeStatus(undefined)).toBe('PENDING');
    expect(normalizeStatus('')).toBe('PENDING');
  });

  it('maps statuses to semantic tones', () => {
    expect(getStatusTone('APPROVED')).toBe('success');
    expect(getStatusTone('VERIFIED')).toBe('success');
    expect(getStatusTone('ACTIVE')).toBe('success');
    expect(getStatusTone('REJECTED')).toBe('danger');
    expect(getStatusTone('SUSPENDED')).toBe('danger');
    expect(getStatusTone('INACTIVE')).toBe('danger');
    expect(getStatusTone('PENDING')).toBe('warning');
    expect(getStatusTone('UNDER_REVIEW')).toBe('info');
    expect(getStatusTone('SUBMITTED')).toBe('info');
  });

  it('allows Approve/Reject only for pending or under-review statuses', () => {
    expect(canApproveOrReject('PENDING')).toBe(true);
    expect(canApproveOrReject('pending')).toBe(true);
    expect(canApproveOrReject('UNDER_REVIEW')).toBe(true);
    expect(canApproveOrReject('SUBMITTED')).toBe(true);
    expect(canApproveOrReject('PENDING_APPROVAL')).toBe(true);

    expect(canApproveOrReject('APPROVED')).toBe(false);
    expect(canApproveOrReject('approved')).toBe(false);
    expect(canApproveOrReject('VERIFIED')).toBe(false);
    expect(canApproveOrReject('ACTIVE')).toBe(false);
    expect(canApproveOrReject('REJECTED')).toBe(false);
    expect(canApproveOrReject('rejected')).toBe(false);
  });

  it('hides Verify/Reject for already VERIFIED or REJECTED providers', () => {
    expect(getProviderActions('VERIFIED')).toEqual({ canVerify: false, canReject: false });
    expect(getProviderActions('REJECTED')).toEqual({ canVerify: false, canReject: false });
    expect(getProviderActions('SUSPENDED')).toEqual({ canVerify: false, canReject: false });

    expect(getProviderActions('PENDING')).toEqual({ canVerify: true, canReject: true });
    expect(getProviderActions('UNDER_REVIEW')).toEqual({ canVerify: true, canReject: true });
    expect(getProviderActions('SUBMITTED')).toEqual({ canVerify: true, canReject: true });
  });
});
