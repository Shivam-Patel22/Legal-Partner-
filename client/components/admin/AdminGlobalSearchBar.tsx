'use client';

import { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface SearchResults {
  users: Array<{ _id: string; fullName: string; email: string; role: string }>;
  providers: Array<{ _id: string; name: string; verificationStatus: string; headquarters?: string }>;
  categories: Array<{ _id: string; name: string; approvalStatus?: string }>;
  services: Array<{ _id: string; title: string; status: string }>;
  requests: Array<{ _id: string; bookingCode: string; status: string }>;
}

export function AdminGlobalSearchBar({
  onSelectResult,
}: {
  onSelectResult: (tab: string, filter?: string, searchText?: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await apiClient<SearchResults>(
        `/marketplace-admin/search?q=${encodeURIComponent(query.trim())}`
      );
      if (res.success && res.data) {
        setResults(res.data);
        setOpen(true);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const hasResults =
    results &&
    (results.users.length > 0 ||
      results.providers.length > 0 ||
      results.categories.length > 0 ||
      results.services.length > 0 ||
      results.requests.length > 0);

  return (
    <div ref={boxRef} className="relative w-full sm:w-72">
      <Search className="w-3.5 h-3.5 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        value={query}
        onFocus={() => results && setOpen(true)}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Global admin search..."
        aria-label="Global admin search"
        className="lp-input !pl-9 !py-2 text-xs"
      />
      {open && results && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-background)] shadow-xl max-h-80 overflow-y-auto p-2 space-y-2 text-xs">
          {!hasResults ? (
            <p className="p-2 text-[var(--lp-muted)]">No matching records found.</p>
          ) : (
            <>
              {results.users.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--lp-muted)]">Users</p>
                  {results.users.map((u) => (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectResult('users', 'ALL', u.email);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[var(--lp-surface)]"
                    >
                      <span className="font-semibold">{u.fullName}</span>{' '}
                      <span className="text-[var(--lp-muted)]">({u.role})</span>
                    </button>
                  ))}
                </div>
              )}
              {results.providers.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--lp-muted)]">Providers</p>
                  {results.providers.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectResult('providers', 'ALL', p.name);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[var(--lp-surface)]"
                    >
                      <span className="font-semibold">{p.name}</span>{' '}
                      <span className="text-[var(--lp-muted)]">({p.verificationStatus})</span>
                    </button>
                  ))}
                </div>
              )}
              {results.services.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--lp-muted)]">Services</p>
                  {results.services.map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectResult('services', 'ALL', s.title);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[var(--lp-surface)]"
                    >
                      <span className="font-semibold">{s.title}</span>{' '}
                      <span className="text-[var(--lp-muted)]">({s.status})</span>
                    </button>
                  ))}
                </div>
              )}
              {results.requests.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--lp-muted)]">Service Requests</p>
                  {results.requests.map((r) => (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectResult('requests', 'ALL');
                      }}
                      className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[var(--lp-surface)]"
                    >
                      <span className="font-mono font-semibold">{r.bookingCode}</span>{' '}
                      <span className="text-[var(--lp-muted)]">({r.status})</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
