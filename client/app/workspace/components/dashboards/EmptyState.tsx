'use client';

import { ReactNode } from 'react';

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
    <div className="py-8 px-4 text-center flex flex-col items-center justify-center my-auto w-full">
      <div className="w-10 h-10 rounded-full bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-inverse)] flex items-center justify-center mb-2.5 shrink-0">
        {icon || (
          <svg className="w-5 h-5 text-[var(--lp-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        )}
      </div>
      <h4 className="text-sm font-bold text-[var(--lp-inverse)]">{title}</h4>
      <p className="text-xs text-[var(--lp-muted)] max-w-sm mt-0.5 leading-relaxed">{description}</p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="mt-3 lp-btn-primary lp-focus cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
