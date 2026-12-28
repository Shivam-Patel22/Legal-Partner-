import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Bell, Briefcase, Building2, ShieldCheck } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { PrimaryButton } from '@/components/common/Buttons';
import { useAuth } from '@/context/AuthContext';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, shadows, spacing, typography } from '@/theme';
import type { BookingItem, MandateItem, NotificationItem } from '@/types';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const role = user?.activeRole || user?.role || 'CUSTOMER';
  const isCustomer = role === 'CUSTOMER';
  const isProvider = role === 'PROVIDER';
  const isMarketplaceRole = isCustomer || isProvider;

  const bookingsQuery = useQuery({
    queryKey: ['dashboard-bookings', role],
    enabled: isMarketplaceRole,
    queryFn: () =>
      apiClient<BookingItem[]>(isProvider ? ENDPOINTS.BOOKINGS_COMPANY : ENDPOINTS.BOOKINGS_MY),
  });

  const mandatesQuery = useQuery({
    queryKey: ['dashboard-mandates', role],
    enabled: !isMarketplaceRole,
    queryFn: () => apiClient<MandateItem[]>(ENDPOINTS.MANDATES),
  });

  const notificationsQuery = useQuery({
    queryKey: ['dashboard-notifications'],
    queryFn: () => apiClient<NotificationItem[]>(ENDPOINTS.NOTIFICATIONS),
  });

  const isLoading =
    (isMarketplaceRole ? bookingsQuery.isLoading : mandatesQuery.isLoading) ||
    notificationsQuery.isLoading;

  const refetchAll = () => {
    if (isMarketplaceRole) bookingsQuery.refetch();
    else mandatesQuery.refetch();
    notificationsQuery.refetch();
  };

  const bookings = Array.isArray(bookingsQuery.data?.data) ? bookingsQuery.data.data : [];
  const mandates = Array.isArray(mandatesQuery.data?.data) ? mandatesQuery.data.data : [];
  const notifications = Array.isArray(notificationsQuery.data?.data)
    ? notificationsQuery.data.data
    : [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <ScreenContainer edges={['top', 'left', 'right']}>
      <AppHeader
        title={`Hello, ${user?.fullName?.split(' ')[0] || 'Counsel'}`}
        subtitle={`Role: ${role.replace(/_/g, ' ')}`}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetchAll} />}
      >
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>
              {isMarketplaceRole ? bookings.length : mandates.length}
            </Text>
            <Text style={styles.kpiLabel}>
              {isMarketplaceRole ? 'Active Bookings' : 'Active Mandates'}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>{unreadCount}</Text>
            <Text style={styles.kpiLabel}>Unread Alerts</Text>
          </View>
        </View>

        {isLoading ? <LoadingIndicator label="Loading workspace..." /> : null}

        {bookingsQuery.data && !bookingsQuery.data.success ? (
          <ErrorMessage
            message={bookingsQuery.data.error?.message || 'Failed to load bookings.'}
            onRetry={refetchAll}
          />
        ) : null}

        {mandatesQuery.data && !mandatesQuery.data.success ? (
          <ErrorMessage
            message={mandatesQuery.data.error?.message || 'Failed to load mandates.'}
            onRetry={refetchAll}
          />
        ) : null}

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        {(role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN') ? (
          <FeatureCard
            title="Platform Admin Panel (17 Modules)"
            subtitle="Overview, Approvals, Users, Providers, Consultants, Services, Pricing, Compliance & CMS"
            icon={<ShieldCheck size={20} color={colors.primary} />}
            onPress={() => router.push('/admin' as never)}
          />
        ) : null}
        <FeatureCard
          title="Browse Verified Legal Services"
          subtitle="Compare transparent pricing and request custom quotations"
          icon={<Building2 size={20} color={colors.accent} />}
          onPress={() => router.push('/(tabs)/discover')}
        />
        <FeatureCard
          title={isMarketplaceRole ? 'View Bookings & Invoices' : 'View Mandates & Consents'}
          subtitle="Track statuses, NDAs, and recent updates"
          icon={<Briefcase size={20} color={colors.accent} />}
          onPress={() => router.push('/(tabs)/activity')}
        />
        <FeatureCard
          title="Security & Profile Preferences"
          subtitle="Manage biometric lock, documents, and session security"
          icon={<ShieldCheck size={20} color={colors.accent} />}
          onPress={() => router.push('/(tabs)/profile')}
        />
        {!isMarketplaceRole ? (
          <FeatureCard
            title="Encrypted Messages & Mandates"
            subtitle="Access confidential threads and lateral search mandates"
            icon={<Briefcase size={20} color={colors.accent} />}
            onPress={() => router.push('/placement/messages')}
          />
        ) : null}

        {notifications.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Recent Notifications</Text>
            {notifications.slice(0, 3).map((item) => (
              <FeatureCard
                key={item._id}
                title={item.title}
                subtitle={item.message}
                meta={item.isRead ? 'Read' : 'Unread'}
                icon={<Bell size={18} color={colors.accent} />}
              />
            ))}
          </>
        ) : null}

        <PrimaryButton
          label="Explore Marketplace"
          onPress={() => router.push('/(tabs)/discover')}
          style={styles.exploreBtn}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.sm,
  },
  kpiValue: {
    ...typography.display,
    color: colors.primary,
  },
  kpiLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  exploreBtn: {
    marginTop: spacing.md,
  },
});
