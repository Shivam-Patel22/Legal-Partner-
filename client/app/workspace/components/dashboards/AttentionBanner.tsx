'use client';

import { DASHBOARD_CONTENT } from '@/content/dashboard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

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
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-[var(--lp-border)] pb-3">
        <h2 className="lp-font-serif text-2xl font-normal text-[var(--lp-inverse)]">
          {DASHBOARD_CONTENT.attentionHeading}
        </h2>
        <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--lp-muted)]">
          {activeItems.length} Active Items
        </span>
      </div>

      {activeItems.length === 0 ? (
        <p className="text-sm text-[var(--lp-muted)]">{emptyText}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 rounded-xl bg-[var(--lp-background)] border border-[var(--lp-border)] px-4 py-3"
            >
              <div>
                <p className="lp-font-serif text-3xl font-normal text-[var(--lp-inverse)] leading-none">
                  {item.count}
                </p>
                <p className="text-xs font-medium text-[var(--lp-text)] mt-1">{item.label}</p>
              </div>
              <Button variant="primary" onClick={item.onAction} className="shrink-0">
                {item.actionLabel}
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
