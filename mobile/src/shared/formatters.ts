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

export interface CaseMatchTarget {
  caseId?: string;
  caseNumber?: string;
  candidateRef?: string;
  candidateId?: string;
}

export function normalizeRouteParam(val: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(val) ? val[0] : val;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function matchesCandidateContext(
  record: { candidateRef?: string; candidateId?: string },
  target: CaseMatchTarget
): boolean {
  if (!target.candidateRef && !target.candidateId) return true;
  const recRef = record.candidateRef?.trim().toUpperCase();
  const recCandId = record.candidateId?.trim().toUpperCase();
  const targetRef = target.candidateRef?.trim().toUpperCase();
  const targetCandId = target.candidateId?.trim().toUpperCase();
  return Boolean(
    (targetRef && (recRef === targetRef || recCandId === targetRef)) ||
      (targetCandId && (recCandId === targetCandId || recRef === targetCandId))
  );
}

/**
 * Locate the exact case record matching route params without ever falling back
 * to an unrelated or first-in-list record.
 */
export function findMatchingCaseId<
  T extends { id?: string; _id?: string; referenceCode?: string; candidateRef?: string; candidateId?: string }
>(records: T[], target: CaseMatchTarget): string | null {
  const getId = (r: T) => r.id || r._id || '';
  const hasCaseQualifier = Boolean(target.caseId || target.caseNumber);

  if (target.caseId) {
    const byId = records.find(
      (r) => getId(r) === target.caseId && matchesCandidateContext(r, target)
    );
    if (byId) return getId(byId) || null;
  }

  if (target.caseNumber) {
    const targetCode = target.caseNumber.toUpperCase();
    const byCode = records.find(
      (r) =>
        r.referenceCode?.trim().toUpperCase() === targetCode &&
        matchesCandidateContext(r, target)
    );
    if (byCode) return getId(byCode) || null;
  }

  if (hasCaseQualifier) {
    return null;
  }

  if (target.candidateRef || target.candidateId) {
    const candidateMatches = records.filter((r) => matchesCandidateContext(r, target));
    if (candidateMatches.length === 1) {
      return getId(candidateMatches[0]) || null;
    }
  }

  return null;
}

export function toLocalDateKey(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isPastDateKey(dateKey: string, now = new Date()): boolean {
  const todayKey = toLocalDateKey(now);
  return Boolean(dateKey && todayKey && dateKey < todayKey);
}

export interface CalendarCell {
  dateKey: string | null;
  dayNumber: number | null;
}

/**
 * Build Monday-first 7-column calendar cells for the given 0-indexed month.
 */
export function getMonthCalendarGrid(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const cells: CalendarCell[] = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push({ dateKey: null, dayNumber: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ dateKey, dayNumber: day });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateKey: null, dayNumber: null });
  }
  return cells;
}
