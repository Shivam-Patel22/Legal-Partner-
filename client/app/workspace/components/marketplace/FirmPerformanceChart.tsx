'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/Card';
import type { InvoiceRecord, PaymentRecord } from '@/components/marketplace/InvoiceDetailModal';

interface ChartBooking {
  _id: string;
  status: string;
  createdAt: string;
}

interface FirmPerformanceChartProps {
  bookings: ChartBooking[];
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
}

interface MonthBucket {
  key: string;
  label: string;
  totalBookings: number;
  completedBookings: number;
  revenue: number;
}

function niceCeil(value: number, minStep = 4): number {
  if (value <= 0) return minStep * 4;
  const rawStep = Math.ceil(value / 4);
  if (rawStep <= 5) return Math.max(4, Math.ceil(rawStep)) * 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const niceStep = Math.ceil(rawStep / magnitude) * magnitude;
  return niceStep * 4;
}

function formatRevenueTick(val: number): string {
  if (val === 0) return '₹0k';
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${val}`;
}

export function FirmPerformanceChart({ bookings, payments, invoices }: FirmPerformanceChartProps) {
  const [monthsCount, setMonthsCount] = useState<3 | 6 | 12>(6);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const buckets = useMemo<MonthBucket[]>(() => {
    const now = new Date();
    const list: MonthBucket[] = [];
    const map = new Map<string, MonthBucket>();

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      const item: MonthBucket = { key, label, totalBookings: 0, completedBookings: 0, revenue: 0 };
      list.push(item);
      map.set(key, item);
    }

    for (const bk of bookings) {
      const d = new Date(bk.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = map.get(key);
      if (bucket) {
        bucket.totalBookings += 1;
        if (bk.status === 'COMPLETED') {
          bucket.completedBookings += 1;
        }
      }
    }

    let hasPaidPayments = false;
    for (const p of payments) {
      if (p.status !== 'PAID') continue;
      hasPaidPayments = true;
      const d = new Date(p.paidAt || p.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = map.get(key);
      if (bucket) bucket.revenue += p.amount || 0;
    }

    if (!hasPaidPayments) {
      for (const inv of invoices) {
        if ((inv.amountPaid ?? 0) <= 0) continue;
        const d = new Date(inv.paidAt || inv.issuedAt);
        if (Number.isNaN(d.getTime())) continue;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const bucket = map.get(key);
        if (bucket) bucket.revenue += inv.amountPaid ?? 0;
      }
    }

    return list;
  }, [bookings, payments, invoices, monthsCount]);

  const maxBookings = niceCeil(Math.max(...buckets.map((b) => b.totalBookings), 0), 5);
  const maxRevenue = niceCeil(Math.max(...buckets.map((b) => b.revenue), 0), 20000);

  const W = 760;
  const H = 250;
  const padL = 42;
  const padR = 54;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const groupW = plotW / buckets.length;
  const barW = Math.min(26, Math.max(10, groupW * 0.24));
  const barGap = Math.max(4, barW * 0.28);

  const points = buckets.map((b, i) => {
    const cx = padL + groupW * (i + 0.5);
    const cy = padT + plotH - (b.revenue / maxRevenue) * plotH;
    return { cx, cy, bucket: b };
  });

  const linePath = points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`).join(' ');

  return (
    <Card className="p-5 sm:p-6 space-y-4 bg-[var(--lp-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Firm Performance Overview</h2>
        <select
          aria-label="Performance timeframe"
          value={monthsCount}
          onChange={(e) => setMonthsCount(Number(e.target.value) as 3 | 6 | 12)}
          className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--lp-border)] bg-[var(--lp-background)] text-[var(--lp-inverse)]"
        >
          <option value={3}>Last 3 months</option>
          <option value={6}>Last 6 months</option>
          <option value={12}>Last 12 months</option>
        </select>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[480px] h-auto select-none" role="img" aria-label="Firm performance bookings and revenue chart">
          {/* Horizontal gridlines + Y-axis labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padT + plotH * (1 - ratio);
            const leftVal = Math.round(maxBookings * ratio);
            const rightVal = Math.round(maxRevenue * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-[var(--lp-border)]/45"
                  strokeWidth={1}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[var(--lp-muted)] text-[11px]"
                >
                  {leftVal}
                </text>
                <text
                  x={W - padR + 8}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-[var(--lp-muted)] text-[11px]"
                >
                  {formatRevenueTick(rightVal)}
                </text>
              </g>
            );
          })}

          {/* Grouped Vertical Bars */}
          {buckets.map((b, i) => {
            const cx = padL + groupW * (i + 0.5);
            const totalH = (b.totalBookings / maxBookings) * plotH;
            const compH = (b.completedBookings / maxBookings) * plotH;
            const totalX = cx - barW - barGap / 2;
            const compX = cx + barGap / 2;
            const baseY = padT + plotH;

            return (
              <g
                key={b.key}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padL + groupW * i}
                  y={padT}
                  width={groupW}
                  height={plotH}
                  fill="transparent"
                />
                {totalH > 0 && (
                  <rect
                    x={totalX}
                    y={baseY - totalH}
                    width={barW}
                    height={totalH}
                    rx={3}
                    fill="var(--lp-inverse)"
                  />
                )}
                {compH > 0 && (
                  <rect
                    x={compX}
                    y={baseY - compH}
                    width={barW}
                    height={compH}
                    rx={3}
                    fill="var(--lp-accent)"
                  />
                )}
                <text
                  x={cx}
                  y={H - 10}
                  textAnchor="middle"
                  className="fill-[var(--lp-muted)] text-[11px] font-medium"
                >
                  {b.label}
                </text>
              </g>
            );
          })}

          {/* Revenue Trend Line + Points */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--lp-primary-highlight)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {points.map((pt, i) => (
            <circle
              key={pt.bucket.key}
              cx={pt.cx}
              cy={pt.cy}
              r={hoveredIdx === i ? 5.5 : 4}
              fill="var(--lp-primary-highlight)"
              stroke="var(--lp-surface)"
              strokeWidth={1.5}
            />
          ))}
        </svg>

        {hoveredIdx !== null && buckets[hoveredIdx] && (
          <div className="mt-1 text-center text-xs font-semibold text-[var(--lp-inverse)]">
            {buckets[hoveredIdx].label}: {buckets[hoveredIdx].totalBookings} Total · {buckets[hoveredIdx].completedBookings} Completed · ₹
            {buckets[hoveredIdx].revenue.toLocaleString()} Revenue
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 pt-1 text-xs font-semibold text-[var(--lp-inverse)]">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-[var(--lp-inverse)] inline-block" />
          Total Bookings
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-[var(--lp-accent)] inline-block" />
          Completed Bookings
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-[var(--lp-primary-highlight)] inline-block" />
          Revenue
        </span>
      </div>
    </Card>
  );
}
