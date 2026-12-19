'use client';

import { useRef, useState, type ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * React Bits Spotlight Card adapted to Legal Partner's warm-paper editorial cards.
 * Renders a subtle cursor-following radial highlight without neon or layout shifts.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(0, 165, 236, 0.09)',
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((prev) => ({ ...prev, active: false }))}
      className={`relative overflow-hidden rounded-xl border border-[#D5DCE4] bg-[#FAFBFD] dark:border-[#27364A] dark:bg-[var(--lp-card)] shadow-[var(--lp-shadow-md)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C2CCD8] dark:hover:border-[#334155] hover:shadow-[0_1px_24px_0_rgba(136,166,255,0.18)] motion-reduce:transition-none motion-reduce:transform-none ${className}`.trim()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 motion-reduce:hidden"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}
