'use client';

import { useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

interface SpecularButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  className?: string;
}

/**
 * React Bits Specular Button adapted to Legal Partner's deep-navy & warm-paper tokens.
 * Tracks pointer position for a subtle edge-light sheen on public primary CTAs.
 */
export function SpecularButton({
  children,
  icon,
  trailingIcon,
  className = '',
  disabled,
  ...props
}: SpecularButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y, active: true });
  };

  return (
    <button
      ref={btnRef}
      disabled={disabled}
      onMouseMove={handleMove}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] border border-[var(--lp-inverse)] px-6 py-3 text-xs font-bold tracking-wide shadow-[3px_3px_0_var(--lp-primary-highlight)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--lp-primary-highlight)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] focus-visible:outline-offset-2 disabled:opacity-55 motion-reduce:transition-none motion-reduce:transform-none ${className}`.trim()}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200 motion-reduce:hidden"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(120px circle at ${coords.x}% ${coords.y}%, rgba(248, 244, 234, 0.24), transparent 70%)`,
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {icon}
        {children}
        {trailingIcon}
      </span>
    </button>
  );
}
