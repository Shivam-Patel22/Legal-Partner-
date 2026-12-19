'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StatusBadge } from '@/components/ui/Card';

export interface MagicBentoItem {
  id: string;
  title: string;
  description: string;
  href: string;
  badge?: string;
  icon?: ReactNode;
}

/**
 * React Bits Magic Bento adapted for Legal Partner service categories.
 * Uses a responsive bento layout with subtle pointer-following edge glow.
 */
export function MagicBento({ items }: { items: MagicBentoItem[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5">
      {items.map((item, idx) => {
        // First two flagship categories span 3 columns on desktop (2-up), next 3 span 2 columns (3-up), etc.
        const spanClass =
          idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
        return <BentoTile key={item.id} item={item} spanClass={spanClass} />;
      })}
    </div>
  );
}

function BentoTile({ item, spanClass }: { item: MagicBentoItem; spanClass: string }) {
  const tileRef = useRef<HTMLAnchorElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = tileRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <Link
      ref={tileRef}
      href={item.href}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((prev) => ({ ...prev, active: false }))}
      className={`group relative overflow-hidden rounded-[10px] border border-[#DCE3EB] bg-[#FAFBFD] dark:border-[#27364A] dark:bg-[var(--lp-card)] p-6 shadow-[var(--lp-shadow-md)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C6D1DE] dark:hover:border-[#334155] hover:shadow-[0_1px_24px_0_rgba(136,166,255,0.18)] flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-[#00A5EC] motion-reduce:transition-none motion-reduce:transform-none ${spanClass}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 motion-reduce:hidden"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, rgba(0, 165, 236, 0.1), transparent 72%)`,
        }}
      />

      <div className="relative z-10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {item.icon && (
            <span className="w-10 h-10 rounded-xl bg-[#CAE7FF]/60 text-[#083269] dark:bg-[#079DD5]/20 dark:text-[#38BDF8] flex items-center justify-center">
              {item.icon}
            </span>
          )}
          {item.badge && <StatusBadge tone="neutral">{item.badge}</StatusBadge>}
        </div>
        <h3 className="text-base font-bold text-[var(--lp-inverse)]">{item.title}</h3>
        <p className="text-sm text-[var(--lp-text)] line-clamp-2">{item.description}</p>
      </div>

      <span className="relative z-10 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-primary-highlight)] group-hover:translate-x-0.5 transition-transform">
        Explore Services <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
