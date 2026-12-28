import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { EmptyState, ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, spacing } from '@/theme';
import type { BookingItem } from '@/types';

export default function AdminRequestsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_BOOKINGS),
  });

  const bookings = useMemo(() => {
    const list = extractList<BookingItem>(query.data?.data);
    const q = search.trim().toLowerCase();
    return q
      ? list.filter(
          (b) =>
            (b.referenceCode || '').toLowerCase().includes(q) ||
            (b.service?.title || b.serviceTitle || '').toLowerCase().includes(q) ||
            b.status.toLowerCase().includes(q)
        )
      : list;
  }, [query.data, search]);

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Service Requests" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <CustomTextInput label="Search Requests" value={search} onChangeText={setSearch} placeholder="Code, service, status..." />
        {query.isLoading ? (
          <LoadingIndicator label="Loading service requests..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load requests.'} onRetry={() => query.refetch()} />
        ) : bookings.length === 0 ? (
          <EmptyState title="No service requests" description="Customer bookings appear here." />
        ) : (
          bookings.map((b) => (
            <FeatureCard
              key={b._id}
              title={b.service?.title || b.serviceTitle || b.referenceCode || `Booking #${b._id.slice(-6)}`}
              subtitle={b.customer?.fullName || b.company?.name || b.notes}
              meta={`Status: ${b.status}`}
              onPress={() => router.push({ pathname: '/bookings/[id]' as never, params: { id: b._id } } as never)}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
});
