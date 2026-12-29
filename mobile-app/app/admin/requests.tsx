import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import {
  formatCurrency,
  formatDateShort,
  normalizeBookingRecord,
} from '@/components/admin/dataFormatters';
import { CustomTextInput } from '@/components/forms/Inputs';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

const STATUS_FILTERS = [
  'ALL',
  'PENDING',
  'UNDER_REVIEW',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
] as const;

export default function AdminRequestsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('ALL');

  const query = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_BOOKINGS),
  });

  const bookings = useMemo(() => {
    const rawList = extractList<Record<string, unknown>>(query.data?.data);
    const normalized = rawList.map(normalizeBookingRecord);
    const q = search.trim().toLowerCase();

    return normalized.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.serviceTitle.toLowerCase().includes(q) ||
        (b.customerName || '').toLowerCase().includes(q) ||
        (b.customerEmail || '').toLowerCase().includes(q) ||
        (b.companyName || '').toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q)
      );
    });
  }, [query.data, search, statusFilter]);

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Service Requests" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <CustomTextInput
          label="Search Requests"
          value={search}
          onChangeText={setSearch}
          placeholder="Booking ID, customer, provider, service..."
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st;
            return (
              <Pressable
                key={st}
                onPress={() => setStatusFilter(st)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {st.replace(/_/g, ' ')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {query.isLoading ? (
          <LoadingIndicator label="Loading service requests..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Failed to load requests.'}
            onRetry={() => query.refetch()}
          />
        ) : bookings.length === 0 ? (
          <EmptyState title="No service requests" description="Customer bookings appear here." />
        ) : (
          bookings.map((b) => (
            <Pressable
              key={b.id}
              onPress={() =>
                router.push({ pathname: '/bookings/[id]' as never, params: { id: b.id } } as never)
              }
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.headerRow}>
                <View style={styles.codeWrap}>
                  <Text style={styles.bookingCode}>{b.bookingCode}</Text>
                  <Text style={styles.dateText}>{formatDateShort(b.createdAt)}</Text>
                </View>
                <StatusBadge status={b.status} />
              </View>

              <Text style={styles.serviceTitle}>{b.serviceTitle}</Text>
              {b.companyName ? (
                <Text style={styles.providerText}>Provider: {b.companyName}</Text>
              ) : null}

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.infoBlock}>
                  <Text style={styles.infoLabel}>CUSTOMER</Text>
                  <Text style={styles.infoValue}>{b.customerName || 'Name unavailable'}</Text>
                  {b.customerEmail ? (
                    <Text style={styles.infoSub} selectable>
                      {b.customerEmail}
                    </Text>
                  ) : null}
                  {b.customerPhone ? <Text style={styles.infoSub}>{b.customerPhone}</Text> : null}
                </View>
                <View style={styles.amountBlock}>
                  <Text style={styles.infoLabel}>AMOUNT</Text>
                  <Text style={styles.amountText}>
                    {typeof b.agreedPrice === 'number'
                      ? formatCurrency(b.agreedPrice, b.currency)
                      : b.pricingModel === 'QUOTATION'
                        ? 'Quote Based'
                        : 'Pending'}
                  </Text>
                  {b.pricingModel ? (
                    <Text style={styles.infoSub}>{b.pricingModel.replace(/_/g, ' ')}</Text>
                  ) : null}
                </View>
              </View>

              {b.requirementsSummary ? (
                <Text style={styles.summary} numberOfLines={2}>
                  {b.requirementsSummary}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  filterRow: { gap: spacing.xs, paddingBottom: spacing.md },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  filterTextActive: { color: colors.onPrimary },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  pressed: { opacity: 0.85 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  codeWrap: { flex: 1 },
  bookingCode: { fontSize: 12, fontWeight: '700', color: colors.accentDark, letterSpacing: 0.4 },
  dateText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  serviceTitle: { ...typography.h3, color: colors.text, marginTop: spacing.sm },
  providerText: { ...typography.bodySm, color: colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  infoBlock: { flex: 1 },
  amountBlock: { alignItems: 'flex-end' },
  infoLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6 },
  infoValue: { ...typography.bodySm, fontWeight: '600', color: colors.text, marginTop: 2 },
  infoSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  amountText: { ...typography.h3, color: colors.primary, marginTop: 2 },
  summary: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
});
