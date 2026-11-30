// @mirror: client/app/workspace/page.tsx

export function formatGmtTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' GMT';
}

export function formatGmtDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatGmtDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return `${formatGmtDate(d)}, ${formatGmtTime(d)}`;
}

export function formatCurrencyPounds(value: number): string {
  if (value >= 1_000_000) {
    return `£${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `£${(value / 1_000).toFixed(0)}K`;
  }
  return `£${value.toLocaleString('en-GB')}`;
}

export function getEvidenceBadgeMeta(evidence: string): { label: string; tone: 'success' | 'warning' | 'info' | 'neutral' } {
  switch (evidence?.toLowerCase()) {
    case 'verified':
      return { label: 'VERIFIED', tone: 'success' };
    case 'firm-reported':
    case 'firm_reported':
      return { label: 'FIRM-REPORTED', tone: 'info' };
    case 'candidate-reported':
    case 'candidate_reported':
      return { label: 'CANDIDATE-REPORTED', tone: 'warning' };
    case 'estimated':
      return { label: 'ESTIMATED', tone: 'neutral' };
    default:
      return { label: evidence ? evidence.toUpperCase() : 'UNVERIFIED', tone: 'neutral' };
  }
}

export function formatConsentStatus(status: unknown): string {
  if (typeof status === 'string' && status.trim().length > 0) {
    return status.replace(/_/g, ' ');
  }
  return 'Pending';
}

export function formatConsentStage(stage: unknown): string {
  if (typeof stage === 'string' && stage.trim().length > 0) {
    return stage.replace(/_/g, ' ');
  }
  return 'Staged Disclosure';
}
