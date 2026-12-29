import { describe, expect, it } from 'vitest';
import {
  MAX_DOC_BYTES,
  MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
  MAX_SERVICE_IMAGE_DATA_URL_LENGTH,
  normalizeImageMime,
  validateImageDataUrl,
  validateResumeFile,
} from '../utils/uploadHelpers';

describe('Phase 7.2.4 — Native Resume, Service Image & Profile Photo Validation', () => {
  it('accepts valid PDF, DOC, and DOCX resumes within 2 MB', () => {
    expect(validateResumeFile({ name: 'cv.pdf', mimeType: 'application/pdf', size: 1024 })).toEqual({
      ok: true,
      mimeType: 'application/pdf',
    });
    expect(validateResumeFile({ name: 'cv.doc', mimeType: null, size: 2048 })).toEqual({
      ok: true,
      mimeType: 'application/msword',
    });
    expect(validateResumeFile({ name: 'cv.docx', mimeType: '', size: 4096 })).toEqual({
      ok: true,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
  });

  it('rejects unsupported resume formats, empty files, and oversized resumes', () => {
    expect(validateResumeFile({ name: 'malware.exe', mimeType: 'application/x-msdownload', size: 100 }).ok).toBe(false);
    expect(validateResumeFile({ name: 'photo.png', mimeType: 'image/png', size: 100 }).ok).toBe(false);
    expect(validateResumeFile({ name: 'empty.pdf', mimeType: 'application/pdf', size: 0 }).ok).toBe(false);
    expect(validateResumeFile({ name: 'huge.pdf', mimeType: 'application/pdf', size: MAX_DOC_BYTES + 1 }).ok).toBe(false);
  });

  it('validates PNG, JPG, and WebP profile photos and service images safely', () => {
    expect(normalizeImageMime('image/jpg')).toBe('image/jpeg');
    expect(normalizeImageMime('', 'banner.webp')).toBe('image/webp');

    expect(
      validateImageDataUrl({
        mimeType: 'image/webp',
        dataUrl: 'data:image/webp;base64,UklGRhIAAABXRUJQ',
        maxLength: MAX_SERVICE_IMAGE_DATA_URL_LENGTH,
        label: 'Service image',
      }).ok
    ).toBe(true);

    expect(
      validateImageDataUrl({
        mimeType: 'image/svg+xml',
        dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=',
        maxLength: MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
        label: 'Profile photo',
      }).ok
    ).toBe(false);

    expect(
      validateImageDataUrl({
        mimeType: 'image/heic',
        dataUrl: 'data:image/heic;base64,AAAA',
        maxLength: MAX_SERVICE_IMAGE_DATA_URL_LENGTH,
        label: 'Service image',
      }).ok
    ).toBe(false);

    expect(
      validateImageDataUrl({
        mimeType: 'image/png',
        dataUrl: `data:image/png;base64,${'A'.repeat(MAX_PROFILE_PHOTO_DATA_URL_LENGTH + 1)}`,
        maxLength: MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
        label: 'Profile photo',
      }).ok
    ).toBe(false);
  });
});
