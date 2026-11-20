'use client';

interface ErrorPanelProps {
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
}

export function ErrorPanel({ message, onRetry, retrying }: ErrorPanelProps) {
  return (
    <div className="w-full bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-900">
      <div className="flex items-start gap-2.5">
        <span className="font-bold text-red-700 text-sm mt-0.5">!</span>
        <div>
          <p className="text-xs font-semibold">Dashboard Connection Issue</p>
          <p className="text-[11px] text-red-700">
            {message || 'Unable to establish secure connection with platform services. Database may be temporarily offline.'}
          </p>
        </div>
      </div>
      <button
        onClick={onRetry}
        disabled={retrying}
        className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold transition cursor-pointer self-start sm:self-auto disabled:opacity-50 shrink-0"
      >
        {retrying ? 'Retrying...' : 'Retry Connection'}
      </button>
    </div>
  );
}
