'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Bell, CheckCheck, Trash2, Search, ArrowRight, Settings2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

export interface AdminNotificationItem {
  _id: string;
  category: 'PROVIDER' | 'CATEGORY' | 'SERVICE' | 'USER' | 'REQUEST' | 'PAYMENT' | 'PLATFORM';
  priority: 'CRITICAL' | 'HIGH' | 'NORMAL' | 'INFO';
  title: string;
  description: string;
  entityType?: string;
  entityId?: string;
  destinationTab?: string;
  destinationFilter?: string;
  isRead: boolean;
  createdAt: string;
}

function getPriorityTone(priority: AdminNotificationItem['priority']): 'highlight' | 'inverse' | 'accent' | 'neutral' {
  if (priority === 'CRITICAL') return 'inverse';
  if (priority === 'HIGH') return 'highlight';
  if (priority === 'NORMAL') return 'accent';
  return 'neutral';
}

export function AdminNotificationBell({
  onNavigate,
  onOpenAll,
}: {
  onNavigate: (tab?: string, filter?: string) => void;
  onOpenAll: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const loadBell = useCallback(async () => {
    const res = await apiClient<{ items: AdminNotificationItem[]; unreadCount: number }>(
      '/marketplace-admin/notifications?limit=8'
    );
    if (res.success && res.data) {
      setItems(res.data.items);
      setUnreadCount(res.data.unreadCount);
    }
  }, []);

  useEffect(() => {
    loadBell();
    const timer = setInterval(loadBell, 30000);
    return () => clearInterval(timer);
  }, [loadBell]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleOpenItem = async (item: AdminNotificationItem) => {
    if (!item.isRead) {
      await apiClient(`/marketplace-admin/notifications/${item._id}/read`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: true }),
      });
    }
    setOpen(false);
    onNavigate(item.destinationTab, item.destinationFilter);
    await loadBell();
  };

  const handleMarkAllRead = async () => {
    await apiClient('/marketplace-admin/notifications/read-all', { method: 'POST' });
    await loadBell();
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((p) => !p);
          if (!open) loadBell();
        }}
        aria-label={`Admin Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-[var(--lp-border)] bg-[var(--lp-background)] text-[var(--lp-inverse)] hover:border-[#4F9692] transition-colors focus-visible:outline-2 focus-visible:outline-[#4F9692]"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4F9692] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Admin notifications"
          className="absolute right-0 mt-2 w-[340px] sm:w-[380px] z-50 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-background)] shadow-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[var(--lp-border)] flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--lp-inverse)]">
              Admin Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold text-[#4F9692] hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--lp-border)]/60">
            {items.length === 0 ? (
              <p className="p-4 text-xs text-[var(--lp-muted)] text-center">No admin notifications.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleOpenItem(n)}
                  className={`w-full text-left px-4 py-3 hover:bg-[var(--lp-surface)]/70 transition-colors flex flex-col gap-1 ${
                    n.isRead ? 'opacity-75' : 'bg-[#4F9692]/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#4F9692]">
                      {n.category}
                    </span>
                    <StatusBadge tone={getPriorityTone(n.priority)}>{n.priority}</StatusBadge>
                  </div>
                  <p className="text-xs font-bold text-[var(--lp-inverse)]">{n.title}</p>
                  <p className="text-[11px] text-[var(--lp-muted)] line-clamp-2">{n.description}</p>
                  <span className="text-[10px] text-[var(--lp-muted)]">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--lp-border)] bg-[var(--lp-surface)]/40 flex justify-between items-center">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenAll();
              }}
              className="text-xs font-bold text-[#4F9692] hover:underline inline-flex items-center gap-1"
            >
              View All Notifications <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminNotificationsCenter({
  onNavigate,
}: {
  onNavigate: (tab?: string, filter?: string) => void;
}) {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [category, setCategory] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);

  const loadList = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (category !== 'ALL') params.set('category', category);
    if (readFilter === 'UNREAD') params.set('isRead', 'false');
    if (readFilter === 'READ') params.set('isRead', 'true');
    if (q.trim()) params.set('q', q.trim());

    const res = await apiClient<{
      items: AdminNotificationItem[];
      total: number;
      unreadCount: number;
    }>(`/marketplace-admin/notifications?${params.toString()}`);
    if (res.success && res.data) {
      setItems(res.data.items);
      setTotal(res.data.total);
      setUnreadCount(res.data.unreadCount);
    }
  }, [category, readFilter, q, page]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    apiClient<{ emailAlertsEnabled: boolean }>('/marketplace-admin/notifications/preferences').then((res) => {
      if (res.success && res.data) setEmailAlerts(Boolean(res.data.emailAlertsEnabled));
    });
  }, []);

  const toggleRead = async (item: AdminNotificationItem) => {
    await apiClient(`/marketplace-admin/notifications/${item._id}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead: !item.isRead }),
    });
    await loadList();
  };

  const archiveItem = async (id: string) => {
    await apiClient(`/marketplace-admin/notifications/${id}`, { method: 'DELETE' });
    await loadList();
  };

  const saveEmailPref = async (next: boolean) => {
    setEmailAlerts(next);
    await apiClient('/marketplace-admin/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify({ emailAlertsEnabled: next }),
    });
  };

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
            Admin Notification Center ({unreadCount} unread)
          </h1>
          <p className="text-xs text-[var(--lp-muted)]">
            Authorised platform alerts across approvals, service requests, payments, and system events.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowPrefs((p) => !p)} icon={<Settings2 className="w-3.5 h-3.5" />}>
            Preferences
          </Button>
          <Button
            variant="primary"
            onClick={async () => {
              await apiClient('/marketplace-admin/notifications/read-all', { method: 'POST' });
              await loadList();
            }}
            icon={<CheckCheck className="w-3.5 h-3.5" />}
          >
            Mark All Read
          </Button>
        </div>
      </div>

      {showPrefs && (
        <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-[var(--lp-inverse)]">Brevo Email Alerts for High / Critical Events</p>
            <p className="text-[var(--lp-muted)]">Receive email alerts for urgent provider submissions, payment failures, or disputes.</p>
          </div>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => saveEmailPref(e.target.checked)}
            />
            Enable Email Alerts
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search notifications..."
            className="lp-input !pl-9"
          />
        </div>
        <select
          value={readFilter}
          onChange={(e) => {
            setReadFilter(e.target.value);
            setPage(1);
          }}
          className="lp-input max-w-[160px]"
        >
          <option value="ALL">All Status</option>
          <option value="UNREAD">Unread</option>
          <option value="READ">Read</option>
        </select>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="lp-input max-w-[200px]"
        >
          <option value="ALL">All Categories</option>
          <option value="PROVIDER">Provider Approvals</option>
          <option value="CATEGORY">Category Approvals</option>
          <option value="SERVICE">Service Approvals</option>
          <option value="USER">Users & Accounts</option>
          <option value="REQUEST">Service Requests</option>
          <option value="PAYMENT">Payments</option>
          <option value="PLATFORM">System Alerts</option>
        </select>
      </div>

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <p className="text-xs text-[var(--lp-muted)] py-6 text-center">No notifications match the selected filters.</p>
        ) : (
          items.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                n.isRead ? 'border-[var(--lp-border)] opacity-80' : 'border-[#4F9692] bg-[#4F9692]/5'
              }`}
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={getPriorityTone(n.priority)}>{n.priority}</StatusBadge>
                  <span className="font-bold uppercase tracking-wider text-[10px] text-[#4F9692]">{n.category}</span>
                  <span className="text-[var(--lp-muted)]">{new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <p className="font-bold text-sm text-[var(--lp-inverse)]">{n.title}</p>
                <p className="text-[var(--lp-muted)]">{n.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {n.destinationTab && (
                  <Button
                    variant="primary"
                    onClick={async () => {
                      if (!n.isRead) await toggleRead(n);
                      onNavigate(n.destinationTab, n.destinationFilter);
                    }}
                  >
                    Open Record
                  </Button>
                )}
                <Button variant="compact" onClick={() => toggleRead(n)}>
                  {n.isRead ? 'Mark Unread' : 'Mark Read'}
                </Button>
                <Button variant="compact" onClick={() => archiveItem(n._id)} icon={<Trash2 className="w-3 h-3" />}>
                  Archive
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {total > 20 && (
        <div className="flex items-center justify-between text-xs pt-2">
          <span className="text-[var(--lp-muted)]">
            Page {page} of {Math.ceil(total / 20)} ({total} total)
          </span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
