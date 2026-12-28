import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FileText, Shield } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';
import type { BookingItem, InvoiceItem, MandateItem } from '@/types';

export default function ActivityScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const role = user?.activeRole || user?.role || 'CUSTOMER';
  const isProvider = role === 'PROVIDER';
  const isMarketplace = role === 'CUSTOMER' || isProvider;
  const [tab, setTab] = useState<'primary' | 'secondary'>('primary');

  const bookingsQuery = useQuery({
    queryKey: ['activity-bookings', role],
    enabled: isMarketplace && tab === 'primary',
    queryFn: () =>
      apiClient<BookingItem[]>(isProvider ? ENDPOINTS.BOOKINGS_COMPANY : ENDPOINTS.BOOKINGS_MY),
  });

  const invoicesQuery = useQuery({
    queryKey: ['activity-invoices', role],
    enabled: isMarketplace && tab === 'secondary',
    queryFn: () =>
      apiClient<InvoiceItem[]>(isProvider ? ENDPOINTS.INVOICES_COMPANY : ENDPOINTS.INVOICES_MY),
  });

  const mandatesQuery = useQuery({
    queryKey: ['activity-mandates'],
    enabled: !isMarketplace && tab === 'primary',
    queryFn: () => apiClient<MandateItem[]>(ENDPOINTS.MANDATES),
  });

  const consentsQuery = useQuery({
    queryKey: ['activity-consents'],
    enabled: !isMarketplace && tab === 'secondary',
    queryFn: () =>
      apiClient<Array<{ _id: string; status: string; purpose?: string; createdAt?: string }>>(
        ENDPOINTS.CONSENTS
      ),
  });

  const primaryLabel = isMarketplace ? 'Bookings' : 'Mandates';
  const secondaryLabel = isMarketplace ? 'Invoices' : 'Consents & NDAs';

  const activeQuery =
    tab === 'primary'
      ? isMarketplace
        ? bookingsQuery
        : mandatesQuery
      : isMarketplace
        ? invoicesQuery
        : consentsQuery;

  const listData = Array.isArray(activeQuery.data?.data) ? activeQuery.data.data : [];

  return (
    <ScreenContainer edges={['top', 'left', 'right']}>
      <AppHeader title="Activity" subtitle="Track engagements, documents, and governance" />

      <View style={styles.tabs}>
        {(['primary', 'secondary'] as const).map((key) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {key === 'primary' ? primaryLabel : secondaryLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeQuery.isLoading ? (
        <LoadingIndicator label="Loading records..." />
      ) : activeQuery.data && !activeQuery.data.success ? (
        <View style={styles.pad}>
          <ErrorMessage
            message={activeQuery.data.error?.message || 'Unable to load activity.'}
            onRetry={() => activeQuery.refetch()}
          />
        </View>
      ) : listData.length === 0 ? (
        <EmptyState
          title={`No ${tab === 'primary' ? primaryLabel : secondaryLabel} yet`}
          description="Records will appear here once created or assigned to your account."
          actionLabel="Refresh"
          onAction={() => activeQuery.refetch()}
        />
      ) : (
        <FlatList
          data={listData as Array<Record<string, unknown>>}
          keyExtractor={(item, idx) => String(item._id || idx)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            if (isMarketplace && tab === 'primary') {
              const b = item as unknown as BookingItem;
              return (
                <FeatureCard
                  title={b.service?.title || b.serviceTitle || 'Legal Service Booking'}
                  subtitle={b.company?.name || b.notes || b.referenceCode}
                  meta={`Status: ${b.status}`}
                  icon={<FileText size={20} color={colors.accent} />}
                  onPress={() => router.push({ pathname: '/bookings/[id]' as never, params: { id: b._id } } as never)}
                />
              );
            }
            if (isMarketplace && tab === 'secondary') {
              const inv = item as unknown as InvoiceItem;
              return (
                <FeatureCard
                  title={inv.invoiceNumber || `Invoice #${inv._id.slice(-6)}`}
                  subtitle={`Amount: ${inv.currency || 'USD'} ${inv.amount}`}
                  meta={`Status: ${inv.status}`}
                  icon={<FileText size={20} color={colors.accent} />}
                />
              );
            }
            if (!isMarketplace && tab === 'primary') {
              const m = item as unknown as MandateItem;
              return (
                <FeatureCard
                  title={m.title}
                  subtitle={[m.practiceArea, m.geography].filter(Boolean).join(' • ')}
                  meta={`Status: ${m.status}`}
                  icon={<Shield size={20} color={colors.accent} />}
                  onPress={() => router.push('/placement/mandates')}
                />
              );
            }
            return (
              <FeatureCard
                title={String(item.purpose || 'Consent Record')}
                subtitle={`Record ID: ${String(item._id || '').slice(-8)}`}
                meta={`Status: ${String(item.status || 'RECORDED')}`}
                icon={<Shield size={20} color={colors.accent} />}
              />
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  tabBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.onPrimary,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  pad: {
    padding: spacing.lg,
  },
});
