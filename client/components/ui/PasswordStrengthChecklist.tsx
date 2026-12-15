'use client';

import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';

export interface PasswordRuleResult {
  key: 'minLength' | 'uppercase' | 'lowercase' | 'number' | 'special';
  label: string;
  met: boolean;
}

export type PasswordStrengthLevel = 'Very Weak' | 'Weak' | 'Good' | 'Strong';

export interface PasswordEvaluation {
  rules: PasswordRuleResult[];
  allMet: boolean;
  isCommonWeak: boolean;
  level: PasswordStrengthLevel;
  segments: 1 | 2 | 3 | 4;
}

const COMMON_WEAK_SET = new Set([
  'password123!',
  'password1234!',
  'admin123456!',
  'welcome123!',
  'qwerty12345!',
  'letmein1234!',
  'legalpartner123!',
]);

const WEAK_PATTERN_RE = /(password|qwerty|12345|admin123|letmein|welcome|(.)\2{3,})/i;

export function evaluatePassword(password: string, minLength = 10): PasswordEvaluation {
  const rules: PasswordRuleResult[] = [
    { key: 'minLength', label: `Minimum ${minLength} characters`, met: password.length >= minLength },
    { key: 'uppercase', label: 'At least one uppercase letter (A–Z)', met: /[A-Z]/.test(password) },
    { key: 'lowercase', label: 'At least one lowercase letter (a–z)', met: /[a-z]/.test(password) },
    { key: 'number', label: 'At least one number (0–9)', met: /[0-9]/.test(password) },
    {
      key: 'special',
      label: 'At least one special character (e.g., @, #, $, %, !)',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const metCount = rules.filter((r) => r.met).length;
  const allMet = metCount === rules.length;
  const lower = password.toLowerCase();
  const isCommonWeak =
    password.length > 0 && (COMMON_WEAK_SET.has(lower) || WEAK_PATTERN_RE.test(password));

  let level: PasswordStrengthLevel = 'Very Weak';
  let segments: 1 | 2 | 3 | 4 = 1;

  if (!password || metCount <= 1 || password.length < 6) {
    level = 'Very Weak';
    segments = 1;
  } else if (isCommonWeak || metCount <= 3) {
    level = 'Weak';
    segments = 2;
  } else if (!allMet) {
    level = 'Good';
    segments = 3;
  } else if (password.length >= minLength + 2 || (password.match(/[^A-Za-z0-9]/g)?.length ?? 0) >= 2) {
    level = 'Strong';
    segments = 4;
  } else {
    level = 'Good';
    segments = 3;
  }

  return { rules, allMet, isCommonWeak, level, segments };
}

const STRENGTH_COLOR_MAP: Record<
  PasswordStrengthLevel,
  { bar: string; text: string }
> = {
  'Very Weak': { bar: 'bg-rose-600', text: 'text-rose-700' },
  Weak: { bar: 'bg-orange-500', text: 'text-orange-700' },
  Good: { bar: 'bg-amber-500', text: 'text-amber-700' },
  Strong: { bar: 'bg-emerald-600', text: 'text-emerald-700' },
};

interface PasswordStrengthChecklistProps {
  password: string;
  confirmPassword?: string;
  visible?: boolean;
  minLength?: number;
}

export function PasswordStrengthChecklist({
  password,
  confirmPassword,
  visible = true,
  minLength = 10,
}: PasswordStrengthChecklistProps) {
  if (!visible) return null;

  const evalResult = evaluatePassword(password, minLength);
  const colors = STRENGTH_COLOR_MAP[evalResult.level];
  const hasConfirm = confirmPassword !== undefined && confirmPassword.length > 0;
  const passwordsMatch = hasConfirm && password === confirmPassword;

  return (
    <div
      aria-live="polite"
      className="mt-2 p-3 rounded-lg border border-[var(--lp-border,#E2E8F0)] bg-[var(--lp-surface,#F8FAFC)] space-y-2.5 text-xs transition-all duration-200"
    >
      <ul className="space-y-1">
        {evalResult.rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-2 transition-colors duration-200 ${
              rule.met ? 'text-emerald-700 font-medium' : 'text-[var(--lp-muted,#64748B)]'
            }`}
          >
            {rule.met ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 transition-transform duration-200 scale-105" aria-hidden="true" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-[var(--lp-muted,#64748B)]/70 shrink-0" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>

      {evalResult.isCommonWeak && (
        <p className="flex items-center gap-1.5 text-[11px] text-rose-700 font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Avoid common words or repeated characters.
        </p>
      )}

      {/* 4-segment strength bar */}
      <div className="space-y-1 pt-1 border-t border-[var(--lp-border,#E2E8F0)]/60">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[var(--lp-muted,#64748B)] font-medium">Password strength</span>
          <span className={`font-bold ${password ? colors.text : 'text-[var(--lp-muted,#64748B)]'}`}>
            {password ? evalResult.level : 'Enter password'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5" role="progressbar" aria-valuenow={password ? evalResult.segments : 0} aria-valuemin={0} aria-valuemax={4}>
          {[1, 2, 3, 4].map((seg) => (
            <div
              key={seg}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                password && seg <= evalResult.segments ? colors.bar : 'bg-[var(--lp-border,#E2E8F0)]'
              }`}
            />
          ))}
        </div>
      </div>

      {evalResult.allMet && !evalResult.isCommonWeak && (
        <p className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          All password requirements satisfied.
        </p>
      )}

      {hasConfirm && (
        <p
          className={`flex items-center gap-1.5 text-[11px] font-semibold pt-1 border-t border-[var(--lp-border)]/60 ${
            passwordsMatch ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {passwordsMatch ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Passwords match
            </>
          ) : (
            <>
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Passwords do not match
            </>
          )}
        </p>
      )}
    </div>
  );
}
