import { describe, it, expect } from 'vitest';
import {
  formatGmtDate,
  formatCurrencyPounds,
  getEvidenceBadgeMeta,
} from '../formatters';

describe('Shared Formatters', () => {
  it('formats dates cleanly in British GMT notation', () => {
    const formatted = formatGmtDate('2026-11-22T14:30:00Z');
    expect(formatted).toContain('2026');
    expect(formatted).toContain('Nov');
  });

  it('formats GBP currency values into readable millions and thousands', () => {
    expect(formatCurrencyPounds(4_500_000)).toBe('£4.5M');
    expect(formatCurrencyPounds(450_000)).toBe('£450K');
    expect(formatCurrencyPounds(500)).toBe('£500');
  });

  it('maps evidence levels to appropriate visual badges and tones', () => {
    expect(getEvidenceBadgeMeta('verified')).toEqual({ label: 'VERIFIED', tone: 'success' });
    expect(getEvidenceBadgeMeta('firm-reported')).toEqual({ label: 'FIRM-REPORTED', tone: 'info' });
    expect(getEvidenceBadgeMeta('candidate-reported')).toEqual({ label: 'CANDIDATE-REPORTED', tone: 'warning' });
    expect(getEvidenceBadgeMeta('estimated')).toEqual({ label: 'ESTIMATED', tone: 'neutral' });
  });
});
