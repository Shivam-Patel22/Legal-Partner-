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
    'bg-[#080808] text-white border border-[#080808] dark:bg-[var(--lp-accent)] dark:border-[var(--lp-accent)] rounded-full px-5 py-2.5 text-[14px] font-semibold leading-none shadow-[var(--lp-shadow-sm)] hover:bg-[#222222] hover:border-[#222222] dark:hover:bg-[var(--lp-primary-highlight)] active:translate-y-[1px]',
  secondary:
    'bg-[var(--lp-accent)] text-white border border-transparent rounded-full px-5 py-2.5 text-[14px] font-semibold leading-none shadow-[var(--lp-shadow-sm)] hover:bg-[var(--lp-primary-highlight)] active:translate-y-[1px]',
  outline:
    'bg-transparent text-[var(--lp-inverse)] border border-[var(--lp-inverse)] dark:border-[var(--lp-border-neutral)] rounded-full px-5 py-2.5 text-[14px] font-semibold leading-none hover:bg-[#EFEBE5] dark:hover:bg-[var(--lp-surface)] active:translate-y-0',
  ghost:
    'bg-transparent text-[var(--lp-inverse)] border border-transparent rounded-full px-4 py-2 text-[14px] font-semibold leading-none hover:bg-[#EFEBE5] dark:hover:bg-[var(--lp-surface)]',
  destructive:
    'bg-[#DC2626] text-white border border-[#DC2626] rounded-full px-5 py-2.5 text-[14px] font-semibold leading-none shadow-[var(--lp-shadow-sm)] hover:bg-[#B91C1C] active:translate-y-[1px]',
  compact:
    'bg-transparent text-[var(--lp-inverse)] border border-[var(--lp-border-neutral)] rounded-full px-3.5 py-1.5 text-[12px] font-semibold leading-none hover:bg-[#080808] hover:text-white hover:border-[#080808] dark:hover:bg-[var(--lp-accent)] dark:hover:border-[var(--lp-accent)]',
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
