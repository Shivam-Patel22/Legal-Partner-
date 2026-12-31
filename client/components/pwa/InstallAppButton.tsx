'use client';

import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePwaInstall, BrowserInstallHint } from './PwaProvider';

interface InstallAppButtonProps {
  className?: string;
  fullWidth?: boolean;
  onActionComplete?: () => void;
}

function getManualInstructions(hint: BrowserInstallHint): { title: string; steps: string[] } {
  switch (hint) {
    case 'safari-ios':
      return {
        title: 'Install on iPhone or iPad',
        steps: [
          'Tap the Share button in Safari.',
          'Scroll down and select "Add to Home Screen".',
          'Tap "Add" to place My Legal Team on your home screen.',
        ],
      };
    case 'safari-mac':
      return {
        title: 'Install on macOS Safari',
        steps: [
          'Open the "File" menu in the Safari menu bar.',
          'Select "Add to Dock...".',
          'Click "Add" to open My Legal Team directly from your Dock.',
        ],
      };
    case 'firefox':
      return {
        title: 'Install from Firefox',
        steps: [
          'Firefox desktop does not support automatic web app installation.',
          'On Android Firefox, open the menu and select "Install" or "Add to Home screen".',
          'On desktop, bookmark My Legal Team or open it in Chrome or Edge to install as an app.',
        ],
      };
    case 'chrome-edge':
      return {
        title: 'Install My Legal Team',
        steps: [
          'Click the install icon in your browser address bar (right side).',
          'Or open the browser menu (⋮ / ⋯) and select "Install My Legal Team" / "Apps → Install this site as an app".',
          'Confirm to launch My Legal Team from your desktop or apps menu.',
        ],
      };
    default:
      return {
        title: 'Install My Legal Team',
        steps: [
          'Open your browser menu and look for "Install app" or "Add to Home screen".',
          'For best desktop installation support, use Google Chrome or Microsoft Edge.',
        ],
      };
  }
}

export function InstallAppButton({
  className = '',
  fullWidth = false,
  onActionComplete,
}: InstallAppButtonProps) {
  const { isInstalled, isStandalone, isInstalling, browserHint, install } = usePwaInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  // Hide when already installed or running in standalone display mode
  if (isInstalled || isStandalone) {
    return null;
  }

  const handleClick = async () => {
    const result = await install();
    if (result === 'accepted') {
      onActionComplete?.();
      return;
    }
    if (result === 'unavailable') {
      setShowInstructions(true);
    }
  };

  const instructions = getManualInstructions(browserHint);

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={isInstalling}
        aria-label="Install My Legal Team app"
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DCD8D1] bg-[#FFFFFF] text-[#080808] px-4 py-2 text-[13px] font-semibold whitespace-nowrap hover:border-[#080808] hover:bg-[#EFEBE5] active:translate-y-[1px] disabled:opacity-60 transition-all focus-visible:outline-2 focus-visible:outline-[#438E91] ${
          fullWidth ? 'w-full py-2.5 text-[14px]' : ''
        } ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{isInstalling ? 'Installing...' : 'Install App'}</span>
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mlt-pwa-install-title"
          onClick={() => setShowInstructions(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 shadow-[0_16px_40px_-12px_rgba(8,8,8,0.18)] text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192.png"
                  alt="My Legal Team"
                  className="w-10 h-10 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] p-1 object-contain"
                />
                <h2
                  id="mlt-pwa-install-title"
                  className="text-[18px] font-bold text-[#080808] leading-tight"
                >
                  {instructions.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Close installation instructions"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#DCD8D1] text-[#414141] hover:bg-[#EFEBE5] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 my-4 text-[14px] leading-relaxed text-[#414141] list-decimal list-inside">
              {instructions.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="inline-flex items-center justify-center rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2 text-[14px] font-semibold hover:bg-[#242424] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
