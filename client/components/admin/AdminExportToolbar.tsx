'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export type AdminExportDataset =
  | 'users'
  | 'providers'
  | 'categories'
  | 'services'
  | 'requests'
  | 'payments'
  | 'notifications';

export function AdminExportToolbar({
  dataset,
  filters,
  selectedIds,
  onToast,
}: {
  dataset: AdminExportDataset;
  filters?: { status?: string; role?: string };
  selectedIds?: string[];
  onToast?: (type: 'success' | 'error', text: string) => void;
}) {
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = async (format: 'csv' | 'xlsx' | 'pdf') => {
    setDownloading(format);
    try {
      const token =
        typeof window !== 'undefined' ? window.localStorage.getItem('lp_token') : null;
      const res = await fetch(`${API_BASE_URL}/marketplace-admin/exports`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          dataset,
          format,
          ...(selectedIds && selectedIds.length > 0 ? { selectedIds } : {}),
          ...(filters ? { filters } : {}),
        }),
      });

      if (!res.ok) {
        onToast?.('error', 'Export failed. Please verify your admin session.');
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `${dataset}_${dateStr}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onToast?.('success', `Exported ${dataset} as ${format.toUpperCase()}.`);
    } catch {
      onToast?.('error', 'Unable to download export.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {(['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
        <Button
          key={fmt}
          variant="compact"
          loading={downloading === fmt}
          onClick={() => handleDownload(fmt)}
          icon={<Download className="w-3 h-3" />}
        >
          {fmt.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}
