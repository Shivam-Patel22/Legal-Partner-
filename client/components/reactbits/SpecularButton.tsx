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
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full bg-[#080808] text-white border border-[#080808] dark:bg-[var(--lp-accent)] dark:border-[var(--lp-accent)] px-5 py-2.5 text-[14px] font-semibold leading-none shadow-[var(--lp-shadow-sm)] transition-all duration-150 hover:bg-[#222222] hover:border-[#222222] dark:hover:bg-[var(--lp-primary-highlight)] active:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] focus-visible:outline-offset-2 disabled:opacity-55 motion-reduce:transition-none motion-reduce:transform-none ${className}`.trim()}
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
