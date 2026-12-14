'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';

export interface PillNavItem {
  label: string;
  href: string;
}

interface PillNavProps {
  items: PillNavItem[];
  activeHref: string;
  className?: string;
}

/**
 * React Bits Pill Nav adapted to Legal Partner's warm-paper & deep-navy palette.
 */
export function PillNav({ items, activeHref, className = '' }: PillNavProps) {
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();
  const currentTarget = hoveredHref || activeHref;

  return (
    <div
      onMouseLeave={() => setHoveredHref(null)}
      className={`inline-flex items-center gap-1 p-1 rounded-full border border-[var(--lp-border)] bg-[var(--lp-surface)]/75 ${className}`.trim()}
    >
      {items.map((item) => {
        const isActive = currentTarget === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onMouseEnter={() => setHoveredHref(item.href)}
            className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] ${
              isActive ? 'text-[var(--lp-on-inverse)]' : 'text-[var(--lp-inverse)]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={prefersReduced ? undefined : 'lp-pill-nav-indicator'}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[var(--lp-inverse)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
