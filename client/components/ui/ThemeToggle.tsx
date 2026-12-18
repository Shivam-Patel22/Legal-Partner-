'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from './ThemeProvider';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({ compact = false, className = '' }: ThemeToggleProps) {
  const { theme, cycleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted ? theme : 'light';
  const nextLabel =
    current === 'light' ? 'Dark' : current === 'dark' ? 'System' : 'Light';
  const currentLabel =
    current === 'light' ? 'Light' : current === 'dark' ? 'Dark' : 'System';

  const Icon = current === 'dark' ? Moon : current === 'system' ? Monitor : Sun;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={`Theme: ${currentLabel}. Switch to ${nextLabel} mode`}
      title={`Theme: ${currentLabel} (click for ${nextLabel})`}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--lp-border-neutral)] bg-[var(--lp-background)] text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] ${
        compact ? 'w-9 h-9 p-0' : 'h-9 px-2.5 text-xs font-semibold'
      } ${className}`.trim()}
    >
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      {!compact && <span>{currentLabel}</span>}
    </button>
  );
}
