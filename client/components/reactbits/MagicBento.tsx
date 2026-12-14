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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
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
      className={`group relative overflow-hidden rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] p-5 shadow-[4px_4px_0_var(--lp-inverse)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--lp-inverse)] flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] motion-reduce:transition-none motion-reduce:transform-none ${spanClass}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 motion-reduce:hidden"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, rgba(181, 69, 42, 0.12), transparent 72%)`,
        }}
      />

      <div className="relative z-10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {item.icon && (
            <span className="w-10 h-10 rounded-xl bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-center text-[var(--lp-inverse)]">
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
