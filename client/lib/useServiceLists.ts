'use client';

import { useCallback, useEffect, useState } from 'react';

export interface StoredServiceRef {
  id: string;
  slug: string;
  title: string;
  categoryName?: string;
  providerName?: string;
  verified?: boolean;
  pricingModel?: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency?: string;
  timeline?: string;
  location?: string;
  shortDescription?: string;
}

const SAVED_KEY = 'lp_saved_services';
const COMPARE_KEY = 'lp_compare_services';
const RECENT_KEY = 'lp_recent_services';
const MAX_COMPARE = 3;
const MAX_RECENT = 6;

function readList(key: string): StoredServiceRef[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key: string, items: StoredServiceRef[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('lp-service-lists-change'));
  } catch {
    // Ignore storage quota errors
  }
}

export function useServiceLists() {
  const [saved, setSaved] = useState<StoredServiceRef[]>([]);
  const [compare, setCompare] = useState<StoredServiceRef[]>([]);
  const [recent, setRecent] = useState<StoredServiceRef[]>([]);

  const sync = useCallback(() => {
    setSaved(readList(SAVED_KEY));
    setCompare(readList(COMPARE_KEY));
    setRecent(readList(RECENT_KEY));
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener('lp-service-lists-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('lp-service-lists-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, [sync]);

  const toggleSave = useCallback((item: StoredServiceRef) => {
    const current = readList(SAVED_KEY);
    const exists = current.some((s) => s.slug === item.slug);
    const next = exists ? current.filter((s) => s.slug !== item.slug) : [item, ...current];
    writeList(SAVED_KEY, next);
  }, []);

  const isSaved = useCallback((slug: string) => saved.some((s) => s.slug === slug), [saved]);

  const toggleCompare = useCallback((item: StoredServiceRef): { added: boolean; limitReached?: boolean } => {
    const current = readList(COMPARE_KEY);
    const exists = current.some((s) => s.slug === item.slug);
    if (exists) {
      writeList(COMPARE_KEY, current.filter((s) => s.slug !== item.slug));
      return { added: false };
    }
    if (current.length >= MAX_COMPARE) {
      return { added: false, limitReached: true };
    }
    writeList(COMPARE_KEY, [...current, item]);
    return { added: true };
  }, []);

  const isCompared = useCallback((slug: string) => compare.some((s) => s.slug === slug), [compare]);

  const removeCompare = useCallback((slug: string) => {
    const current = readList(COMPARE_KEY);
    writeList(COMPARE_KEY, current.filter((s) => s.slug !== slug));
  }, []);

  const clearCompare = useCallback(() => {
    writeList(COMPARE_KEY, []);
  }, []);

  const recordRecent = useCallback((item: StoredServiceRef) => {
    if (!item?.slug) return;
    const current = readList(RECENT_KEY).filter((s) => s.slug !== item.slug);
    writeList(RECENT_KEY, [item, ...current].slice(0, MAX_RECENT));
  }, []);

  return {
    saved,
    compare,
    recent,
    toggleSave,
    isSaved,
    toggleCompare,
    isCompared,
    removeCompare,
    clearCompare,
    recordRecent,
    maxCompare: MAX_COMPARE,
  };
}
