'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Layers, Search, X } from 'lucide-react';

export interface ComboboxCategoryOption {
  _id: string;
  name: string;
  slug: string;
  serviceCount?: number;
}

interface CategoryComboboxProps {
  categories: ComboboxCategoryOption[];
  value: string;
  onChange: (slug: string) => void;
  placeholder?: string;
  className?: string;
}

/**
 * Searchable, portal-rendered, collision-aware Category Combobox.
 * Prevents parent overflow clipping and displays full category names without truncation.
 */
export function CategoryCombobox({
  categories,
  value,
  onChange,
  placeholder = 'All Categories',
  className = '',
}: CategoryComboboxProps) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ top: 0, left: 16, width: 380, maxHeight: 320 });

  useEffect(() => {
    setMounted(true);
  }, []);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [{ slug: '', name: 'All Categories', serviceCount: undefined as number | undefined }];
    const filtered = categories
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => ({ slug: c.slug, name: c.name, serviceCount: c.serviceCount }));

    if (!q || 'all categories'.includes(q)) {
      return [...base, ...filtered];
    }
    return filtered;
  }, [categories, query]);

  const selectedOption = useMemo(
    () => categories.find((c) => c.slug === value) || null,
    [categories, value]
  );

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 16;
    const maxViewportWidth = vw - margin * 2;

    const preferredWidth = vw < 640 ? maxViewportWidth : Math.min(Math.max(380, rect.width), 420, maxViewportWidth);
    let left = vw < 640 ? margin : rect.left;
    if (left + preferredWidth > vw - margin) {
      left = Math.max(margin, vw - preferredWidth - margin);
    }

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openAbove = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(180, Math.min(340, (openAbove ? spaceAbove : spaceBelow) - 8));
    const top = openAbove ? Math.max(margin, rect.top - Math.min(340, maxHeight) - 6) : rect.bottom + 6;

    setPosition({ top, left, width: preferredWidth, maxHeight });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const t = window.setTimeout(() => searchInputRef.current?.focus(), 10);

    const onScrollOrResize = () => updatePosition();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popupRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, open]);

  const selectOption = (slug: string) => {
    onChange(slug);
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (options.length === 0 ? 0 : (prev + 1) % options.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        options.length === 0 ? 0 : (prev - 1 + options.length) % options.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = options[highlightedIndex];
      if (target) selectOption(target.slug);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label="Select legal service category"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`relative w-full h-11 flex items-center justify-between gap-2 rounded-[3px] border border-[var(--lp-border)] bg-[var(--lp-background)] px-3 text-left text-sm text-[var(--lp-inverse)] transition-colors hover:bg-[var(--lp-on-inverse)] focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] focus-visible:outline-offset-2 ${className}`.trim()}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[var(--lp-muted)] shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">
            {selectedOption ? selectedOption.name : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--lp-muted)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: 'fixed',
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: `${position.width}px`,
              zIndex: 60,
            }}
            onKeyDown={handleKeyDown}
            className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-background)] shadow-[6px_6px_0_var(--lp-inverse)] overflow-hidden"
          >
            {/* Search Input inside Popup */}
            <div className="p-2.5 border-b border-[var(--lp-border)]/30 bg-[var(--lp-surface)]/50 flex items-center gap-2">
              <Search className="w-4 h-4 text-[var(--lp-muted)] shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search legal categories..."
                aria-label="Filter legal categories"
                className="w-full bg-transparent text-sm text-[var(--lp-inverse)] placeholder:text-[var(--lp-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear category search"
                  className="p-1 rounded hover:bg-[var(--lp-surface)] text-[var(--lp-muted)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Options List */}
            <ul
              id={listboxId}
              role="listbox"
              style={{ maxHeight: `${position.maxHeight - 52}px` }}
              className="overflow-y-auto p-1.5 space-y-0.5"
            >
              {options.length === 0 ? (
                <li className="px-3 py-6 text-center text-xs text-[var(--lp-muted)]">
                  No matching legal categories found.
                </li>
              ) : (
                options.map((opt, idx) => {
                  const isSelected = value === opt.slug;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <li
                      key={opt.slug || 'all'}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => selectOption(opt.slug)}
                      className={`px-3 py-2.5 rounded-lg text-sm cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                        isHighlighted
                          ? 'bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)]'
                          : isSelected
                          ? 'bg-[var(--lp-surface)] text-[var(--lp-inverse)] font-semibold'
                          : 'text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)]'
                      }`}
                    >
                      <span className="leading-snug">{opt.name}</span>
                      <span className="inline-flex items-center gap-2 shrink-0">
                        {typeof opt.serviceCount === 'number' && opt.serviceCount > 0 && (
                          <span
                            className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                              isHighlighted
                                ? 'bg-white/15 text-white'
                                : 'bg-[var(--lp-surface)] text-[var(--lp-muted)]'
                            }`}
                          >
                            {opt.serviceCount}
                          </span>
                        )}
                        {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
