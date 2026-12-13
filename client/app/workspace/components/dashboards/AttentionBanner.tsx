'use client';

import { DASHBOARD_CONTENT } from '@/content/dashboard';

export interface AttentionItem {
  label: string;
  count: number;
  actionLabel: string;
  onAction: () => void;
}

export function AttentionBanner({
  items,
  emptyText,
}: {
  items: AttentionItem[];
  emptyText: string;
}) {
  const activeItems = items.filter((item) => item.count > 0);

  return (
    <section
      aria-label={DASHBOARD_CONTENT.attentionHeading}
      className="lp-card rounded-[3px] p-4 sm:p-5 space-y-3"
    >
      <h2 className="lp-font-serif text-xl sm:text-2xl font-normal text-[var(--lp-inverse)]">
        {DASHBOARD_CONTENT.attentionHeading}
      </h2>

      {activeItems.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)]">{emptyText}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 rounded-[3px] bg-[var(--lp-background)] border border-[var(--lp-border)] px-3.5 py-2.5"
            >
              <div>
                <p className="lp-font-serif text-2xl font-normal text-[var(--lp-inverse)] leading-tight">{item.count}</p>
                <p className="text-xs text-[var(--lp-text)]">{item.label}</p>
              </div>
              <button
                type="button"
                onClick={item.onAction}
                className="lp-btn-primary lp-focus shrink-0 cursor-pointer"
              >
                {item.actionLabel}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
