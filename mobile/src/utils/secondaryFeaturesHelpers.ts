const SAFE_SLUG_RE = /^[a-z0-9-]+$/i;

export function sanitizeCmsSlug(raw?: string | string[] | null): string | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = (val || '').trim().toLowerCase();
  if (!trimmed || !SAFE_SLUG_RE.test(trimmed) || trimmed.length > 80) {
    return null;
  }
  return trimmed;
}

/**
 * Strips HTML tags and script/style blocks so CMS rich content renders safely
 * as plain native React Native text without executing untrusted markup.
 */
export function stripUntrustedHtml(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function validateConsultantApplication(input: {
  fullName: string;
  email: string;
  specialty?: string;
}): string | null {
  if (input.fullName.trim().length < 2) {
    return 'Enter your full name (at least 2 characters).';
  }
  const email = input.email.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Enter a valid email address.';
  }
  if (input.specialty && input.specialty.trim().length > 120) {
    return 'Specialty must be 120 characters or fewer.';
  }
  return null;
}

export function isWorkshopRegistered(
  registeredIds: ReadonlySet<string>,
  workshopId: string
): boolean {
  return registeredIds.has(String(workshopId));
}
