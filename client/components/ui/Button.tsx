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
    'bg-[#00A5EC] text-white border border-[#00A5EC] rounded-[4px] px-4 py-3 text-[14px] font-semibold leading-none shadow-[0_1px_0.5px_0_rgba(0,0,0,0.12)] hover:bg-[#008BDC] hover:border-[#008BDC] active:translate-y-[1px]',
  secondary:
    'bg-[#008BDC] text-white border border-transparent rounded-full px-5 py-2 text-[14px] font-semibold leading-none shadow-[0_1px_0.5px_0_rgba(0,0,0,0.12)] hover:bg-[#083269] active:translate-y-[1px]',
  outline:
    'bg-white text-[#333333] border border-[#DDDDDD] rounded-[4px] px-4 py-2.5 text-[14px] font-semibold leading-none hover:bg-[#CAE7FF]/35 hover:border-[#00A5EC] active:translate-y-0',
  ghost:
    'bg-transparent text-[#00A5EC] border border-transparent rounded-[4px] px-3.5 py-2 text-[14px] font-semibold leading-none hover:bg-[#CAE7FF]/35',
  destructive:
    'bg-[#DC2626] text-white border border-[#DC2626] rounded-[4px] px-4 py-2.5 text-[14px] font-semibold leading-none shadow-[0_1px_0.5px_0_rgba(0,0,0,0.12)] hover:bg-[#B91C1C] active:translate-y-[1px]',
  compact:
    'bg-white text-[#00A5EC] border border-[#DDDDDD] rounded-full px-3.5 py-1.5 text-[12px] font-semibold leading-none hover:bg-[#00A5EC] hover:text-white hover:border-[#00A5EC]',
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
