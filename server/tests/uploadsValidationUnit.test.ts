import { describe, expect, it } from 'vitest';
import { isValidServiceImageValue } from '../src/routes/services.routes.js';

const TINY_PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';
const TINY_JPEG_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQ';
const TINY_WEBP_DATA_URL = 'data:image/webp;base64,UklGRhIAAABXRUJQ';

describe('Phase 7.2.4 — Service Image Validation (DB-independent)', () => {
  it('accepts valid HTTPS URLs and valid PNG/JPEG/WebP data URLs', () => {
    expect(isValidServiceImageValue('https://cdn.mylegalteam.cv/service.png')).toBe(true);
    expect(isValidServiceImageValue(TINY_PNG_DATA_URL)).toBe(true);
    expect(isValidServiceImageValue(TINY_JPEG_DATA_URL)).toBe(true);
    expect(isValidServiceImageValue(TINY_WEBP_DATA_URL)).toBe(true);
  });

  it('rejects SVG, HTML, spoofed MIME types, javascript: URLs, and oversized payloads', () => {
    expect(isValidServiceImageValue('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isValidServiceImageValue('data:text/html;base64,PGh0bWw+')).toBe(false);
    expect(isValidServiceImageValue('data:image/png;base64,PGh0bWw+')).toBe(false); // HTML disguised as PNG
    expect(isValidServiceImageValue('javascript:alert(1)')).toBe(false);
    expect(isValidServiceImageValue('http://insecure.example/img.png')).toBe(false);
    expect(isValidServiceImageValue(`data:image/png;base64,${'A'.repeat(360_000)}`)).toBe(false);
  });
});
