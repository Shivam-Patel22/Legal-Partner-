import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Bell,
  CheckCheck,
  Briefcase,
  Users,
  Calendar,
  ShieldAlert,
  FileCheck2,
  Clock,
  ChevronRight,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  category: 'ASSIGNMENT' | 'INTERVIEW' | 'COMPLIANCE' | 'CONSENT' | 'APPROVAL' | 'TASK';
  read: boolean;
  link?: string;
}

export interface NotificationsPayload {
  notifications: NotificationItem[];
  unreadCount: number;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    data,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery<NotificationsPayload>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiClient.get<NotificationsPayload>(ENDPOINTS.WORKSPACE_NOTIFICATIONS);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to fetch notifications');
      }
      return res.data;
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.patch(ENDPOINTS.WORKSPACE_NOTIFICATION_READ(id), {});
      return res.data;
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueryData<NotificationsPayload>(['notifications']);
      if (previous) {
        queryClient.setQueryData<NotificationsPayload>(['notifications'], {
          ...previous,
          notifications: previous.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
          unreadCount: Math.max(0, previous.unreadCount - 1),
        });
      }
      return { previous };
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllAsRead = async () => {
    const unread = data?.notifications.filter((n) => !n.read) || [];
    for (const n of unread) {
      await markReadMutation.mutateAsync(n.id);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'INTERVIEW':
        return <Calendar size={18} color={colors.accent.amber} />;
      case 'COMPLIANCE':
        return <ShieldAlert size={18} color={colors.semantic.error} />;
      case 'CONSENT':
        return <FileCheck2 size={18} color={colors.semantic.success} />;
      case 'ASSIGNMENT':
        return <Users size={18} color={colors.coral.primary} />;
      default:
        return <Briefcase size={18} color={colors.navy.primary} />;
    }
  };

  const handleNotificationPress = (item: NotificationItem) => {
    if (!item.read) {
      markReadMutation.mutate(item.id);
    }
    if (item.link) {
      if (item.link === 'candidates') router.push('/(app)/candidates');
      else if (item.link === 'interviews') router.push('/(app)/interviews');
      else if (item.link === 'conflicts') router.push('/(app)/conflicts');
      else if (item.link === 'consent-nda') router.push('/(app)/consent-nda');
      else if (item.link === 'overview') router.push('/(app)/');
    }
  };

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <Screen contentContainerStyle={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.pageTitle}>Notifications</Text>
            <Text style={styles.pageSubtitle}>
              {unreadCount} unread matter alerts & approvals
            </Text>
          </View>
          {unreadCount > 0 && (
            <Button
              label="Mark all read"
              size="sm"
              variant="outline"
              icon={<CheckCheck size={14} color={colors.navy.primary} />}
              onPress={markAllAsRead}
            />
          )}
        </View>
      </View>

      {/* Main List */}
      {isLoading && !notifications.length ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={90} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={90} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={90} borderRadius={12} style={{ marginBottom: 12 }} />
        </View>
      ) : error && !notifications.length ? (
        <ErrorPanel
          title="Notifications Unavailable"
          message={error.message}
          onRetry={refetch}
        />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell size={36} color={colors.navy.primary} />}
          title="All Caught Up"
          description="You have no pending lateral candidate assignments or interview notifications."
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.navy.primary}
            />
          }
          renderItem={({ item }) => (
            <Card
              style={[styles.notifCard, !item.read && styles.notifCardUnread]}
              onPress={() => handleNotificationPress(item)}
            >
              <View style={styles.cardHeaderRow}>
                <View style={styles.iconAndCategory}>
                  {getCategoryIcon(item.category)}
                  <Badge label={item.category} variant="neutral" size="sm" />
                </View>
                {!item.read && <View style={styles.unreadDot} />}
              </View>

              <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}>
                {item.title}
              </Text>
              <Text style={styles.notifMessage}>{item.message}</Text>

              <View style={styles.notifBottomRow}>
                <Clock size={12} color={colors.slate.muted} />
                <Text style={styles.notifTime}>{item.time}</Text>
                {item.link && (
                  <View style={styles.linkRow}>
                    <Text style={styles.linkText}>View {item.link}</Text>
                    <ChevronRight size={14} color={colors.coral.primary} />
                  </View>
                )}
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
  },
  header: {
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    ...typography.h2,
    color: colors.navy.primary,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  loadingArea: {
    padding: spacing.base,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.sm,
    paddingBottom: spacing['3xl'],
  },
  notifCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  notifCardUnread: {
    backgroundColor: '#F8FAFF',
    borderColor: colors.navy.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.coral.primary,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  iconAndCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.coral.primary,
  },
  notifTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  notifTitleUnread: {
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  notifMessage: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  notifBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notifTime: {
    ...typography.caption,
    fontSize: 10,
    color: colors.slate.muted,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    gap: 2,
  },
  linkText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.coral.primary,
    textTransform: 'capitalize',
  },
});
