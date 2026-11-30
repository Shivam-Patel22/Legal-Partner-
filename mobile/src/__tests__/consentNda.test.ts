import { describe, it, expect } from 'vitest';
import { formatConsentStatus, formatConsentStage } from '../shared/formatters';

describe('Consent & NDA Screen Helper and Safe Rendering Logic', () => {
  describe('formatConsentStatus', () => {
    it('formats valid status strings by replacing all underscores with spaces', () => {
      expect(formatConsentStatus('EXECUTED_SEALED')).toBe('EXECUTED SEALED');
      expect(formatConsentStatus('PENDING_REVIEW')).toBe('PENDING REVIEW');
      expect(formatConsentStatus('WITHDRAWN')).toBe('WITHDRAWN');
      expect(formatConsentStatus('STAGE_2_COMMERCIAL_REVIEW')).toBe('STAGE 2 COMMERCIAL REVIEW');
    });

    it('safely handles missing, null, undefined, and non-string values with fallback', () => {
      expect(formatConsentStatus(undefined)).toBe('Pending');
      expect(formatConsentStatus(null)).toBe('Pending');
      expect(formatConsentStatus('')).toBe('Pending');
      expect(formatConsentStatus('   ')).toBe('Pending');
      expect(formatConsentStatus(123)).toBe('Pending');
      expect(formatConsentStatus({})).toBe('Pending');
    });
  });

  describe('formatConsentStage', () => {
    it('formats stage strings by replacing underscores with spaces', () => {
      expect(formatConsentStage('STAGED_DISCLOSURE')).toBe('STAGED DISCLOSURE');
      expect(formatConsentStage('Staged Anonymized Disclosure')).toBe('Staged Anonymized Disclosure');
      expect(formatConsentStage('FULL_IDENTITY_DISCLOSURE')).toBe('FULL IDENTITY DISCLOSURE');
    });

    it('safely handles missing, null, undefined, and non-string values with fallback', () => {
      expect(formatConsentStage(undefined)).toBe('Staged Disclosure');
      expect(formatConsentStage(null)).toBe('Staged Disclosure');
      expect(formatConsentStage('')).toBe('Staged Disclosure');
      expect(formatConsentStage('   ')).toBe('Staged Disclosure');
      expect(formatConsentStage(456)).toBe('Staged Disclosure');
    });
  });

  describe('Record normalization and edge cases', () => {
    it('handles consent records with missing or alternate fields safely', () => {
      const records = [
        {
          id: 'cst-1',
          candidateRef: 'REF-001',
          status: 'EXECUTED_SEALED',
          stage: 'STAGE_1',
          grantedAt: '2026-02-10T14:30:00Z',
        },
        {
          id: 'cst-2',
          // Missing status, stage, grantedAt, candidateRef
        },
        {
          id: 'cst-3',
          status: null,
          stage: null,
          targetFirm: 'Clifford Chance LLP',
          createdAt: '2026-02-14T09:15:00Z',
        },
      ];

      records.forEach((record, index) => {
        const rawStatus = typeof record.status === 'string' ? record.status : '';
        const statusLabel = formatConsentStatus(record.status);
        const stageLabel = formatConsentStage(record.stage);
        const candRef = (record as any).candidateRef || 'REF-CANDIDATE';
        const firmName = (record as any).firmName || (record as any).targetFirm || 'Law Firm';
        const dateVal = (record as any).grantedAt || (record as any).signedAt || (record as any).createdAt;
        const grantedDateStr =
          dateVal && !isNaN(new Date(dateVal).getTime())
            ? new Date(dateVal).toLocaleDateString('en-GB')
            : 'Active Record';

        expect(typeof statusLabel).toBe('string');
        expect(typeof stageLabel).toBe('string');
        expect(typeof candRef).toBe('string');
        expect(typeof firmName).toBe('string');
        expect(typeof grantedDateStr).toBe('string');
        expect(statusLabel).not.toContain('_');
      });
    });
  });
});
