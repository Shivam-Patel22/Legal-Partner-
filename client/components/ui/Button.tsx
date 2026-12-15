'use client';

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useDelayedLoading } from '@/lib/useDelayedLoading';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'compact';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] border border-[var(--lp-inverse)] rounded-full px-5 py-2.5 text-xs font-bold tracking-wide shadow-[3px_3px_0_var(--lp-inverse)] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--lp-inverse)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  secondary:
    'bg-[var(--lp-surface)] text-[var(--lp-inverse)] border border-[var(--lp-border)] rounded-full px-5 py-2.5 text-xs font-bold tracking-wide shadow-[2px_2px_0_var(--lp-inverse)] hover:bg-[var(--lp-on-inverse)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--lp-inverse)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
  outline:
    'bg-transparent text-[var(--lp-inverse)] border border-[var(--lp-border)] rounded-full px-4 py-2 text-xs font-bold hover:bg-[var(--lp-surface)] hover:-translate-y-0.5 active:translate-y-0',
  ghost:
    'bg-transparent text-[var(--lp-inverse)] border border-transparent rounded-full px-3.5 py-2 text-xs font-semibold hover:bg-[var(--lp-surface)]',
  destructive:
    'bg-[var(--lp-primary-highlight)] text-[var(--lp-on-inverse)] border border-[var(--lp-inverse)] rounded-full px-4 py-2 text-xs font-bold shadow-[2px_2px_0_var(--lp-inverse)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--lp-inverse)] active:translate-y-[1px] active:shadow-none',
  compact:
    'bg-[var(--lp-surface)] text-[var(--lp-inverse)] border border-[var(--lp-border)] rounded-full px-3 py-1.5 text-[11px] font-bold hover:bg-[var(--lp-inverse)] hover:text-[var(--lp-on-inverse)]',
};

export function Button({
  variant = 'primary',
  loading = false,
  loadingText,
  icon,
  trailingIcon,
  children,
  className = '',
  disabled,
  onClick,
  ...props
}: ButtonProps) {
  const [asyncPending, setAsyncPending] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isBusy = Boolean(loading || asyncPending);
  const showLoader = useDelayedLoading(isBusy, 2000);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (isBusy || disabled) {
      e.preventDefault();
      return;
    }
    if (!onClick) return;
    const result = onClick(e) as unknown;
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      setAsyncPending(true);
      Promise.resolve(result).finally(() => {
        if (isMountedRef.current) {
          setAsyncPending(false);
        }
      });
    }
  };

  return (
    <button
      disabled={disabled || isBusy}
      aria-busy={isBusy || undefined}
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] focus-visible:outline-offset-2 disabled:opacity-55 disabled:pointer-events-none motion-reduce:transition-none motion-reduce:transform-none ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...props}
    >
      {showLoader ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" /> : icon}
      {showLoader && loadingText ? loadingText : children}
      {trailingIcon}
    </button>
  );
}

export function IconButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center w-9 h-9 rounded-full border border-[var(--lp-border)] bg-[var(--lp-background)] text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)] hover:scale-105 active:scale-95 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] focus-visible:outline-offset-2 disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
