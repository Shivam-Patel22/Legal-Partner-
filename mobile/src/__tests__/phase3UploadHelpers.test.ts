import { describe, it, expect } from 'vitest';
import {
  MAX_DOC_BYTES,
  MAX_LOGO_DATA_URL_LENGTH,
  formatFileSize,
  isValidTenDigitPhone,
  normalizeImageMime,
  validateDocumentFile,
  validateLogoDataUrl,
} from '../utils/uploadHelpers';

describe('Phase 3.1 Mobile Upload & Validation Helpers', () => {
  it('accepts supported PDF, PNG, JPG, and DOCX documents within 2 MB', () => {
    expect(validateDocumentFile({ name: 'bar.pdf', mimeType: 'application/pdf', size: 1024 })).toEqual({ ok: true });
    expect(validateDocumentFile({ name: 'id.png', mimeType: 'image/png', size: 500_000 })).toEqual({ ok: true });
    expect(validateDocumentFile({ name: 'cert.jpg', mimeType: 'image/jpeg', size: MAX_DOC_BYTES })).toEqual({ ok: true });
    expect(
      validateDocumentFile({
        name: 'reg.docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 10_000,
      })
    ).toEqual({ ok: true });
  });

  it('rejects unsupported file types, empty files, and oversized documents', () => {
    expect(validateDocumentFile({ name: 'script.exe', mimeType: 'application/x-msdownload', size: 100 }).ok).toBe(false);
    expect(validateDocumentFile({ name: 'empty.pdf', mimeType: 'application/pdf', size: 0 }).ok).toBe(false);
    expect(validateDocumentFile({ name: 'huge.pdf', mimeType: 'application/pdf', size: MAX_DOC_BYTES + 1 }).ok).toBe(false);
  });

  it('validates PNG/JPG company logo data URLs against backend max length', () => {
    expect(validateLogoDataUrl({ mimeType: 'image/png', dataUrl: 'data:image/png;base64,AAAA' })).toEqual({ ok: true });
    expect(validateLogoDataUrl({ mimeType: 'image/gif', dataUrl: 'data:image/gif;base64,AAAA' }).ok).toBe(false);
    expect(
      validateLogoDataUrl({
        mimeType: 'image/jpeg',
        dataUrl: `data:image/jpeg;base64,${'A'.repeat(MAX_LOGO_DATA_URL_LENGTH)}`,
      }).ok
    ).toBe(false);
    expect(normalizeImageMime('image/jpg')).toBe('image/jpeg');
  });

  it('enforces exact 10-digit business phone validation matching backend schema', () => {
    expect(isValidTenDigitPhone('')).toBe(true);
    expect(isValidTenDigitPhone('9876543210')).toBe(true);
    expect(isValidTenDigitPhone('98765')).toBe(false);
    expect(isValidTenDigitPhone('987654321012')).toBe(false);
    expect(isValidTenDigitPhone('+91 9876543210')).toBe(false);
  });

  it('formats file sizes cleanly for display', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(1024 * 1024 * 1.5)).toBe('1.50 MB');
  });
});
