'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type BrowserInstallHint = 'chrome-edge' | 'safari-ios' | 'safari-mac' | 'firefox' | 'other';

interface PwaContextValue {
  canPrompt: boolean;
  isInstalled: boolean;
  isStandalone: boolean;
  isInstalling: boolean;
  browserHint: BrowserInstallHint;
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function detectBrowserInstallHint(userAgent: string): BrowserInstallHint {
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isSafari = /safari/.test(ua) && !/chrome|crios|edg|edgios|opr|firefox|fxios/.test(ua);
  if (isIos && isSafari) return 'safari-ios';
  if (isSafari) return 'safari-mac';
  if (/firefox|fxios/.test(ua)) return 'firefox';
  if (/chrome|edg|chromium/.test(ua)) return 'chrome-edge';
  return 'other';
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return mediaMatch || iosStandalone;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [browserHint, setBrowserHint] = useState<BrowserInstallHint>('chrome-edge');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setBrowserHint(detectBrowserInstallHint(window.navigator.userAgent || ''));
    const standalone = detectStandaloneMode();
    setIsStandalone(standalone);
    if (standalone) {
      setIsInstalled(true);
    }

    // Listen for display-mode changes (e.g., launched as installed app)
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      setIsStandalone(e.matches);
      if (e.matches) setIsInstalled(true);
    };
    mql?.addEventListener?.('change', onDisplayModeChange);

    // Capture browser-supported install prompt
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      setCanPrompt(true);
    };

    const onAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanPrompt(false);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // Register minimal, safe service worker (no sensitive/API caching)
    if (
      'serviceWorker' in window.navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
    ) {
      window.navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Gracefully ignore registration errors in restricted browsers/private mode
        });
    }

    return () => {
      mql?.removeEventListener?.('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPromptRef.current;
    if (!promptEvent) {
      return 'unavailable';
    }

    setIsInstalling(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      deferredPromptRef.current = null;
      setCanPrompt(false);
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      deferredPromptRef.current = null;
      setCanPrompt(false);
      return 'unavailable';
    } finally {
      setIsInstalling(false);
    }
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      canPrompt,
      isInstalled,
      isStandalone,
      isInstalling,
      browserHint,
      install,
    }),
    [canPrompt, isInstalled, isStandalone, isInstalling, browserHint, install]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwaInstall(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    return {
      canPrompt: false,
      isInstalled: false,
      isStandalone: false,
      isInstalling: false,
      browserHint: 'other',
      install: async () => 'unavailable',
    };
  }
  return ctx;
}
