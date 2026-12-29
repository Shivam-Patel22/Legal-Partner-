export function canEditPlatformSettings(role?: string | null): boolean {
  return (role || '').toUpperCase() === 'SUPER_ADMIN';
}

const SENSITIVE_KEY_RE = /(secret|password|token|api.?key|private|webhook|mongo|credential)/i;

export function isSensitiveSettingKey(key?: string | null): boolean {
  return Boolean(key && SENSITIVE_KEY_RE.test(key));
}

export function validateCmsBlogInput(input: {
  title: string;
  excerpt?: string;
}): string | null {
  if (input.title.trim().length < 5) {
    return 'Blog title must be at least 5 characters.';
  }
  return null;
}

export function validateCmsFaqInput(input: {
  question: string;
  answer: string;
}): string | null {
  if (input.question.trim().length < 5) {
    return 'FAQ question must be at least 5 characters.';
  }
  if (input.answer.trim().length < 5) {
    return 'FAQ answer must be at least 5 characters.';
  }
  return null;
}

export function validateAdminPricingInput(input: {
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
}): string | null {
  if (!input.name.trim()) return 'Plan name is required.';
  const m = Number(input.monthlyPrice);
  const y = Number(input.yearlyPrice);
  if (input.monthlyPrice.trim() && (!Number.isFinite(m) || m < 0)) {
    return 'Monthly price must be 0 or greater.';
  }
  if (input.yearlyPrice.trim() && (!Number.isFinite(y) || y < 0)) {
    return 'Yearly price must be 0 or greater.';
  }
  return null;
}
