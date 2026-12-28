import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { EmptyState, ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';
import type { InvoiceItem } from '@/types';

export default function AdminInvoicesScreen() {
  const [tab, setTab] = useState<'invoices' | 'transactions'>('invoices');

  const invoicesQuery = useQuery({
    queryKey: ['admin-invoices'],
    enabled: tab === 'invoices',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_INVOICES),
  });

  const txQuery = useQuery({
    queryKey: ['admin-transactions'],
    enabled: tab === 'transactions',
    queryFn: () => apiClient<unknown>(ENDPOINTS.PAYMENTS_ADMIN_TRANSACTIONS),
  });

  const razorpayQuery = useQuery({
    queryKey: ['admin-razorpay-status'],
    queryFn: () => apiClient<{ mode?: string; configured?: boolean }>(ENDPOINTS.RAZORPAY_STATUS),
  });

  const activeQuery = tab === 'invoices' ? invoicesQuery : txQuery;
  const list = extractList<Record<string, unknown>>(activeQuery.data?.data);
  const summary =
    tab === 'invoices' &&
    invoicesQuery.data?.data &&
    typeof invoicesQuery.data.data === 'object' &&
    'summary' in (invoicesQuery.data.data as Record<string, unknown>)
      ? ((invoicesQuery.data.data as Record<string, unknown>).summary as {
          totalInvoiced?: number;
          totalCollected?: number;
          outstanding?: number;
        })
      : null;

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Invoices & Payments" showBack rightAction={<AdminModuleMenuButton />} />
      <View style={styles.tabs}>
        {(['invoices', 'transactions'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tabBtn, tab === t && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {razorpayQuery.data?.success && razorpayQuery.data.data ? (
          <View style={styles.gatewayCard}>
            <Text style={styles.gatewayText}>
              Razorpay Gateway: {razorpayQuery.data.data.configured ? 'Configured' : 'Not Configured'} (
              {razorpayQuery.data.data.mode || 'test'})
            </Text>
          </View>
        ) : null}

        {summary ? (
          <View style={styles.gatewayCard}>
            <Text style={styles.gatewayText}>
              Invoiced: ₹{(summary.totalInvoiced ?? 0).toLocaleString('en-IN')} • Collected: ₹
              {(summary.totalCollected ?? 0).toLocaleString('en-IN')} • Outstanding: ₹
              {(summary.outstanding ?? 0).toLocaleString('en-IN')}
            </Text>
          </View>
        ) : null}

        {activeQuery.isLoading ? (
          <LoadingIndicator label={`Loading ${tab}...`} />
        ) : activeQuery.data && !activeQuery.data.success ? (
          <ErrorMessage message={activeQuery.data.error?.message || `Failed to load ${tab}.`} onRetry={() => activeQuery.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState title={`No ${tab}`} description="Financial records appear here." />
        ) : (
          list.map((item, idx) => {
            if (tab === 'invoices') {
              const inv = item as unknown as InvoiceItem;
              return (
                <FeatureCard
                  key={inv._id || String(idx)}
                  title={inv.invoiceNumber || `Invoice #${String(inv._id || '').slice(-6)}`}
                  subtitle={`${inv.currency || 'INR'} ${inv.amount}`}
                  meta={`Status: ${inv.status}`}
                />
              );
            }
            return (
              <FeatureCard
                key={String(item._id || idx)}
                title={`${String(item.currency || 'INR')} ${String(item.amount ?? 0)}`}
                subtitle={String(item.razorpayOrderId || item.reference || item._id || '')}
                meta={`Status: ${String(item.status || 'PENDING')}`}
              />
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tabBtn: { flex: 1, minHeight: 40, borderRadius: radii.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { ...typography.label, color: colors.textSecondary },
  tabTextActive: { color: colors.onPrimary },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  gatewayCard: { backgroundColor: colors.infoBg, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md },
  gatewayText: { ...typography.bodySm, color: colors.info },
});
