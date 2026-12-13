'use client';

interface ErrorPanelProps {
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
}

export function ErrorPanel({ message, onRetry, retrying }: ErrorPanelProps) {
  return (
    <div className="w-full bg-[var(--lp-surface)] border border-[var(--lp-primary-highlight)] rounded-[3px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[var(--lp-inverse)]">
      <div className="flex items-start gap-2.5">
        <span className="font-bold text-[var(--lp-primary-highlight)] text-sm mt-0.5">!</span>
        <div>
          <p className="text-xs font-bold text-[var(--lp-inverse)]">Dashboard Connection Issue</p>
          <p className="text-xs text-[var(--lp-primary-highlight)]">
            {message || 'Unable to establish secure connection with platform services. Database may be temporarily offline.'}
          </p>
        </div>
      </div>
      <button
        onClick={onRetry}
        disabled={retrying}
        className="lp-btn-primary lp-focus cursor-pointer self-start sm:self-auto disabled:opacity-50 shrink-0"
      >
        {retrying ? 'Retrying...' : 'Retry Connection'}
      </button>
    </div>
  );
}
