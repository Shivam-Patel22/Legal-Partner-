'use client';

import { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionText,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="py-10 px-4 text-center flex flex-col items-center justify-center my-auto w-full">
      <div className="w-12 h-12 rounded-full bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-inverse)] flex items-center justify-center mb-3 shrink-0 shadow-[2px_2px_0_var(--lp-inverse)]">
        {icon || (
          <svg className="w-5 h-5 text-[var(--lp-inverse)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        )}
      </div>
      <h4 className="lp-font-serif text-xl font-normal text-[var(--lp-inverse)]">{title}</h4>
      <p className="text-xs text-[var(--lp-muted)] max-w-sm mt-1 leading-relaxed">{description}</p>
      {actionText && onAction && (
        <Button variant="primary" onClick={onAction} className="mt-4">
          {actionText}
        </Button>
      )}
    </div>
  );
}
