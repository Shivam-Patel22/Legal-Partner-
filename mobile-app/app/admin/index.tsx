import React from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton, ADMIN_MODULES } from '@/components/admin/AdminModuleMenu';
import { ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { SecondaryButton } from '@/components/common/Buttons';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, shadows, spacing, typography } from '@/theme';

interface OverviewStats {
  totalUsers?: number;
  totalCustomers?: number;
  totalCompanies?: number;
  verifiedProviders?: number;
  pendingVerifications?: number;
  pendingCategoryApprovals?: number;
  approvedCategories?: number;
  rejectedApplications?: number;
  publishedServices?: number;
  pendingServiceApprovals?: number;
  totalBookings?: number;
  pendingBookings?: number;
  inProgressBookings?: number;
  completedBookings?: number;
  totalInvoiced?: number;
  totalCollected?: number;
  outstandingAmount?: number;
  recentRegistrations?: Array<{ _id: string; fullName: string; email: string; role: string }>;
  recentBookings?: Array<{ _id: string; bookingCode?: string; status: string }>;
}

function StatCard({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string | number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.statCard, pressed && styles.statPressed]}
    >
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

export default function AdminDashboardScreen() {
  const router = useRouter();
  const query = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiClient<OverviewStats>(ENDPOINTS.MP_ADMIN_OVERVIEW),
  });

  const stats = query.data?.data;

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader
        title="Platform Admin Overview"
        subtitle="Live My Legal Team operations"
        showBack
        rightAction={<AdminModuleMenuButton />}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => { void query.refetch(); }} />
        }
      >
        <SecondaryButton
          label={query.isRefetching ? 'Refreshing...' : 'Refresh Data'}
          onPress={() => query.refetch()}
          style={styles.refreshBtn}
        />

        {query.isLoading ? (
          <LoadingIndicator label="Loading live admin metrics..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Unable to load admin overview.'}
            onRetry={() => query.refetch()}
          />
        ) : stats ? (
          <>
            <Text style={styles.sectionTitle}>Users & Providers</Text>
            <View style={styles.grid}>
              <StatCard
                label="Total Users"
                value={stats.totalUsers ?? 0}
                onPress={() => router.push('/admin/users' as never)}
              />
              <StatCard
                label="Clients"
                value={stats.totalCustomers ?? 0}
                onPress={() => router.push('/admin/users' as never)}
              />
              <StatCard
                label="Service Providers"
                value={stats.totalCompanies ?? 0}
                onPress={() => router.push('/admin/providers' as never)}
              />
              <StatCard
                label="Verified Providers"
                value={stats.verifiedProviders ?? 0}
                onPress={() => router.push('/admin/providers' as never)}
              />
            </View>

            <Text style={styles.sectionTitle}>Approvals Queue</Text>
            <View style={styles.grid}>
              <StatCard
                label="Pending Providers"
                value={stats.pendingVerifications ?? 0}
                onPress={() => router.push('/admin/approvals' as never)}
              />
              <StatCard
                label="Pending Categories"
                value={stats.pendingCategoryApprovals ?? 0}
                onPress={() => router.push('/admin/approvals' as never)}
              />
              <StatCard
                label="Approved Categories"
                value={stats.approvedCategories ?? 0}
                onPress={() => router.push('/admin/services' as never)}
              />
              <StatCard
                label="Rejected Apps"
                value={stats.rejectedApplications ?? 0}
                onPress={() => router.push('/admin/approvals' as never)}
              />
            </View>

            <Text style={styles.sectionTitle}>Services & Requests</Text>
            <View style={styles.grid}>
              <StatCard
                label="Published Services"
                value={stats.publishedServices ?? 0}
                onPress={() => router.push('/admin/services' as never)}
              />
              <StatCard
                label="Total Requests"
                value={stats.totalBookings ?? 0}
                onPress={() => router.push('/admin/requests' as never)}
              />
              <StatCard
                label="Pending Requests"
                value={stats.pendingBookings ?? 0}
                onPress={() => router.push('/admin/requests' as never)}
              />
              <StatCard
                label="In-Progress"
                value={stats.inProgressBookings ?? 0}
                onPress={() => router.push('/admin/requests' as never)}
              />
              <StatCard
                label="Completed"
                value={stats.completedBookings ?? 0}
                onPress={() => router.push('/admin/requests' as never)}
              />
            </View>

            <Text style={styles.sectionTitle}>Financial Summary (INR)</Text>
            <View style={styles.grid}>
              <StatCard
                label="Total Invoiced"
                value={`₹${(stats.totalInvoiced ?? 0).toLocaleString('en-IN')}`}
                onPress={() => router.push('/admin/invoices' as never)}
              />
              <StatCard
                label="Collected"
                value={`₹${(stats.totalCollected ?? 0).toLocaleString('en-IN')}`}
                onPress={() => router.push('/admin/invoices' as never)}
              />
              <StatCard
                label="Outstanding"
                value={`₹${(stats.outstandingAmount ?? 0).toLocaleString('en-IN')}`}
                onPress={() => router.push('/admin/invoices' as never)}
              />
            </View>

            <Text style={styles.sectionTitle}>Quick Pending Actions</Text>
            <FeatureCard
              title="Review Providers"
              subtitle={`${stats.pendingVerifications ?? 0} pending provider verifications`}
              onPress={() => router.push('/admin/approvals' as never)}
            />
            <FeatureCard
              title="Review Categories"
              subtitle={`${stats.pendingCategoryApprovals ?? 0} pending category approvals`}
              onPress={() => router.push('/admin/approvals' as never)}
            />
            <FeatureCard
              title="Review Services"
              subtitle={`${stats.pendingServiceApprovals ?? 0} pending service listings`}
              onPress={() => router.push('/admin/services' as never)}
            />

            {stats.recentRegistrations && stats.recentRegistrations.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Recent Registrations</Text>
                {stats.recentRegistrations.slice(0, 5).map((r) => (
                  <FeatureCard
                    key={r._id}
                    title={r.fullName}
                    subtitle={r.email}
                    meta={r.role}
                    onPress={() => router.push('/admin/users' as never)}
                  />
                ))}
              </>
            ) : null}

            {stats.recentBookings && stats.recentBookings.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Recent Service Requests</Text>
                {stats.recentBookings.slice(0, 5).map((b) => (
                  <FeatureCard
                    key={b._id}
                    title={b.bookingCode || `Request #${b._id.slice(-6)}`}
                    meta={`Status: ${b.status}`}
                    onPress={() => router.push('/admin/requests' as never)}
                  />
                ))}
              </>
            ) : null}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>All 17 Admin Modules</Text>
        <View style={styles.moduleWrap}>
          {ADMIN_MODULES.slice(1).map((m) => (
            <Pressable
              key={m.key}
              onPress={() => router.push(m.route as never)}
              style={styles.modulePill}
            >
              <Text style={styles.modulePillText}>{m.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  refreshBtn: { marginBottom: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.text, marginTop: spacing.lg, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statCard: {
    width: '48%',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.sm,
  },
  statPressed: { backgroundColor: colors.surface },
  statValue: { ...typography.h2, color: colors.primary },
  statLabel: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  moduleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  modulePill: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  modulePillText: { ...typography.caption, color: colors.text },
});
