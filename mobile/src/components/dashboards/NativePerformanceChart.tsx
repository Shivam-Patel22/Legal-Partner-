import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Svg, { Line, Rect, Path, Circle, Text as SvgText } from 'react-native-svg';
import { Card } from '../common/Card';
import { BookingRecord, InvoiceRecord, PaymentRecord } from '../../api/marketplaceTypes';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface NativePerformanceChartProps {
  bookings: BookingRecord[];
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
  if (rawStep <= 5) return Math.max(4, rawStep) * 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  return Math.ceil(rawStep / magnitude) * magnitude * 4;
}

function formatRev(val: number): string {
  if (val <= 0) return '₹0';
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${Math.round(val)}`;
}

export function NativePerformanceChart({
  bookings,
  payments,
  invoices,
}: NativePerformanceChartProps) {
  const [monthsCount, setMonthsCount] = useState<3 | 6 | 12>(6);

  const buckets = useMemo<MonthBucket[]>(() => {
    const now = new Date();
    const list: MonthBucket[] = [];
    const map = new Map<string, MonthBucket>();

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      const bucket: MonthBucket = { key, label, totalBookings: 0, completedBookings: 0, revenue: 0 };
      list.push(bucket);
      map.set(key, bucket);
    }

    for (const bk of bookings) {
      const d = new Date(bk.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const b = map.get(key);
      if (b) {
        b.totalBookings += 1;
        if (bk.status === 'COMPLETED') b.completedBookings += 1;
      }
    }

    let hasPaidPayments = false;
    for (const p of payments) {
      if (p.status !== 'PAID') continue;
      hasPaidPayments = true;
      const d = new Date(p.paidAt || p.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const b = map.get(key);
      if (b) b.revenue += p.amount || 0;
    }

    if (!hasPaidPayments) {
      for (const inv of invoices) {
        if ((inv.amountPaid ?? 0) <= 0) continue;
        const d = new Date(inv.issuedAt);
        if (Number.isNaN(d.getTime())) continue;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const b = map.get(key);
        if (b) b.revenue += inv.amountPaid ?? 0;
      }
    }

    return list;
  }, [bookings, payments, invoices, monthsCount]);

  const maxBookings = niceCeil(Math.max(...buckets.map((b) => b.totalBookings), 0), 4);
  const maxRevenue = niceCeil(Math.max(...buckets.map((b) => b.revenue), 0), 10000);

  const W = 320;
  const H = 180;
  const padL = 26;
  const padR = 34;
  const padT = 12;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const groupW = plotW / buckets.length;
  const barW = Math.min(14, Math.max(5, groupW * 0.28));
  const barGap = 2;

  const points = buckets.map((b, i) => ({
    cx: padL + groupW * (i + 0.5),
    cy: padT + plotH - (b.revenue / maxRevenue) * plotH,
    key: b.key,
  }));
  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`)
    .join(' ');

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Firm Performance</Text>
        <View style={styles.rangeRow}>
          {([3, 6, 12] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMonthsCount(m)}
              style={[styles.rangePill, monthsCount === m && styles.rangePillActive]}
              accessibilityRole="button"
            >
              <Text style={[styles.rangeText, monthsCount === m && styles.rangeTextActive]}>
                {m}M
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Svg viewBox={`0 0 ${W} ${H}`} width="100%" height={180} accessibilityLabel="Firm performance chart">
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + plotH * (1 - ratio);
          return (
            <React.Fragment key={ratio}>
              <Line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={colors.slate.border}
                strokeWidth={0.8}
              />
              <SvgText x={padL - 4} y={y + 3} fontSize={8} fill={colors.slate.muted} textAnchor="end">
                {Math.round(maxBookings * ratio)}
              </SvgText>
              <SvgText x={W - padR + 4} y={y + 3} fontSize={8} fill={colors.slate.muted} textAnchor="start">
                {formatRev(maxRevenue * ratio)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {buckets.map((b, i) => {
          const cx = padL + groupW * (i + 0.5);
          const totalH = (b.totalBookings / maxBookings) * plotH;
          const compH = (b.completedBookings / maxBookings) * plotH;
          const baseY = padT + plotH;
          return (
            <React.Fragment key={b.key}>
              {totalH > 0 && (
                <Rect
                  x={cx - barW - barGap / 2}
                  y={baseY - totalH}
                  width={barW}
                  height={totalH}
                  rx={2}
                  fill={colors.navy.primary}
                />
              )}
              {compH > 0 && (
                <Rect
                  x={cx + barGap / 2}
                  y={baseY - compH}
                  width={barW}
                  height={compH}
                  rx={2}
                  fill={colors.semantic.success}
                />
              )}
              <SvgText x={cx} y={H - 8} fontSize={8} fill={colors.slate.muted} textAnchor="middle">
                {b.label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {points.length > 1 && (
          <Path d={linePath} fill="none" stroke={colors.brand.cyanDark} strokeWidth={2} />
        )}
        {points.map((pt) => (
          <Circle key={pt.key} cx={pt.cx} cy={pt.cy} r={2.5} fill={colors.brand.cyanDark} />
        ))}
      </Svg>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.navy.primary }]} />
          <Text style={styles.legendText}>Total</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.semantic.success }]} />
          <Text style={styles.legendText}>Completed</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.brand.cyanDark }]} />
          <Text style={styles.legendText}>Revenue</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 4,
  },
  rangePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
  },
  rangePillActive: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  rangeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: colors.slate.body,
  },
  rangeTextActive: {
    color: colors.white,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.base,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
});
