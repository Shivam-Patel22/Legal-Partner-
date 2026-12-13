'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface ErrorPanelProps {
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
}

export function ErrorPanel({ message, onRetry, retrying }: ErrorPanelProps) {
  return (
    <Card className="w-full border-[var(--lp-primary-highlight)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="w-6 h-6 rounded-full bg-[var(--lp-primary-highlight)] text-[var(--lp-on-inverse)] font-bold text-xs flex items-center justify-center shrink-0">
          !
        </span>
        <div>
          <p className="text-xs font-bold text-[var(--lp-inverse)]">Dashboard Connection Issue</p>
          <p className="text-xs text-[var(--lp-primary-highlight)]">
            {message || 'Unable to establish secure connection with platform services. Database may be temporarily offline.'}
          </p>
        </div>
      </div>
      <Button variant="destructive" onClick={onRetry} loading={retrying} className="self-start sm:self-auto shrink-0">
        {retrying ? 'Retrying...' : 'Retry Connection'}
      </Button>
    </Card>
  );
}
