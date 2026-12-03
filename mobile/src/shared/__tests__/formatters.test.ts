import { describe, it, expect } from 'vitest';
import {
  formatGmtDate,
  formatCurrencyPounds,
  getEvidenceBadgeMeta,
  findMatchingCaseId,
  matchesCandidateContext,
  normalizeRouteParam,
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

  it('locates exact case ID or case number for the matching candidate and never picks an unrelated case', () => {
    const cases = [
      { _id: 'chk-1', referenceCode: 'CC-2026-MUM-001', candidateRef: 'LP-MUM-MA-001' },
      { _id: 'chk-2', referenceCode: 'CC-2026-DEL-002', candidateRef: 'LP-DEL-BF-002' },
      { _id: 'chk-3', referenceCode: 'CC-2026-DEL-003', candidateRef: 'LP-DEL-BF-002' },
    ];

    expect(
      findMatchingCaseId(cases, { caseId: 'chk-2', caseNumber: 'CC-2026-DEL-002', candidateRef: 'LP-DEL-BF-002' })
    ).toBe('chk-2');

    // Matches by caseNumber when caseId is absent (e.g. URL/refresh with caseNumber)
    expect(
      findMatchingCaseId(cases, { caseNumber: 'CC-2026-DEL-003', candidateRef: 'LP-DEL-BF-002' })
    ).toBe('chk-3');

    // Rejects mismatched candidate even if caseNumber belongs to another candidate
    expect(
      findMatchingCaseId(cases, { caseNumber: 'CC-2026-MUM-001', candidateRef: 'LP-DEL-BF-002' })
    ).toBeNull();

    // Missing/non-existent caseNumber returns null rather than selecting cases[0]
    expect(
      findMatchingCaseId(cases, { caseNumber: 'CASE-DOES-NOT-EXIST', candidateRef: 'LP-MUM-MA-001' })
    ).toBeNull();

    // Multiple cases for same candidate without caseId/caseNumber does not guess blindly
    expect(
      findMatchingCaseId(cases, { candidateRef: 'LP-DEL-BF-002' })
    ).toBeNull();

    // Single unambiguous case for a candidate opens cleanly
    expect(
      findMatchingCaseId(cases, { candidateRef: 'LP-MUM-MA-001' })
    ).toBe('chk-1');

    expect(matchesCandidateContext(cases[0], { candidateRef: 'lp-mum-ma-001' })).toBe(true);
    expect(normalizeRouteParam([' CC-2026-MUM-001 ', 'extra'])).toBe('CC-2026-MUM-001');
    expect(normalizeRouteParam('   ')).toBeUndefined();
  });
});
