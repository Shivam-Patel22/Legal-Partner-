export const MAX_DOC_BYTES = 2 * 1024 * 1024; // 2 MB (matches server/src/routes/documents.routes.ts)
export const MAX_LOGO_DATA_URL_LENGTH = 250_000; // Matches server/src/routes/companies.routes.ts logoUrl max

export const ALLOWED_DOC_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
export const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
export const MAX_PROFILE_PHOTO_DATA_URL_LENGTH = 250_000;
export const MAX_SERVICE_IMAGE_DATA_URL_LENGTH = 350_000;

export function normalizeImageMime(mimeType?: string | null, fileName?: string | null): string {
  const lower = (mimeType || '').trim().toLowerCase();
  if (lower === 'image/jpg') return 'image/jpeg';
  if (lower) return lower;
  const name = (fileName || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.webp')) return 'image/webp';
  return '';
}

export function validateResumeFile(params: {
  name: string;
  mimeType?: string | null;
  size?: number | null;
}): { ok: true; mimeType: string } | { ok: false; error: string } {
  const rawMime = (params.mimeType || '').trim().toLowerCase();
  const lowerName = (params.name || '').toLowerCase();
  let mime = rawMime;
  if (!mime) {
    if (lowerName.endsWith('.pdf')) mime = 'application/pdf';
    else if (lowerName.endsWith('.doc')) mime = 'application/msword';
    else if (lowerName.endsWith('.docx')) {
      mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
  }
  if (!ALLOWED_RESUME_MIME_TYPES.has(mime)) {
    return {
      ok: false,
      error: 'Resumes must be PDF, DOC, or DOCX files.',
    };
  }
  if (typeof params.size === 'number') {
    if (params.size <= 0) return { ok: false, error: 'Selected resume file is empty.' };
    if (params.size > MAX_DOC_BYTES) {
      return { ok: false, error: 'Resume file size must not exceed 2 MB.' };
    }
  }
  return { ok: true, mimeType: mime };
}

export function validateImageDataUrl(params: {
  mimeType?: string | null;
  dataUrl: string;
  maxLength: number;
  label: string;
}): { ok: true } | { ok: false; error: string } {
  const mime = normalizeImageMime(params.mimeType);
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    return { ok: false, error: `${params.label} must be a PNG, JPG, or WebP image.` };
  }
  if (params.dataUrl.length > params.maxLength) {
    return {
      ok: false,
      error: `Selected ${params.label.toLowerCase()} is too large after compression. Please pick a smaller image.`,
    };
  }
  return { ok: true };
}

export function validateDocumentFile(params: {
  name: string;
  mimeType?: string | null;
  size?: number | null;
}): { ok: true } | { ok: false; error: string } {
  const mime = normalizeImageMime(params.mimeType, params.name) || (params.mimeType || '').trim().toLowerCase();
  if (!ALLOWED_DOC_MIME_TYPES.has(mime)) {
    return {
      ok: false,
      error: 'Unsupported file type. Allowed: PDF, PNG, JPG, TXT, DOC, DOCX.',
    };
  }
  if (typeof params.size === 'number') {
    if (params.size <= 0) {
      return { ok: false, error: 'Selected file is empty.' };
    }
    if (params.size > MAX_DOC_BYTES) {
      return { ok: false, error: 'File size must not exceed 2 MB.' };
    }
  }
  return { ok: true };
}

export function validateLogoDataUrl(params: {
  mimeType?: string | null;
  dataUrl: string;
}): { ok: true } | { ok: false; error: string } {
  const mime = normalizeImageMime(params.mimeType);
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    return { ok: false, error: 'Company logo must be a PNG or JPG image.' };
  }
  if (params.dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
    return {
      ok: false,
      error: 'Selected logo is too large after compression. Please pick a smaller image.',
    };
  }
  return { ok: true };
}

export function isValidTenDigitPhone(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed === '' || /^\d{10}$/.test(trimmed);
}

export function formatFileSize(bytes?: number | null): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
