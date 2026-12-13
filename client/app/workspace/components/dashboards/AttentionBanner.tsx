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
      className="bg-white rounded-lg border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-3"
    >
      <h2 className="font-serif text-base sm:text-lg font-semibold text-[#14213D]">
        {DASHBOARD_CONTENT.attentionHeading}
      </h2>

      {activeItems.length === 0 ? (
        <p className="text-xs text-[#64748B]">{emptyText}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5"
            >
              <div>
                <p className="text-lg font-bold text-[#14213D] leading-tight">{item.count}</p>
                <p className="text-xs text-[#475569]">{item.label}</p>
              </div>
              <button
                type="button"
                onClick={item.onAction}
                className="px-2.5 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition shrink-0 cursor-pointer"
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
