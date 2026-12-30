import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  BackHandler,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Users,
  Shield,
  Mail,
  Clock,
  CheckCircle2,
  XCircle,
  Lock,
} from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { Button } from '../../../src/components/common/Button';
import { TextField } from '../../../src/components/common/TextField';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { Skeleton } from '../../../src/components/common/Skeleton';
import { ErrorPanel } from '../../../src/components/common/ErrorPanel';
import { BottomSheet } from '../../../src/components/common/BottomSheet';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { useAuth } from '../../../src/auth/authContext';
import { formatGmtDate } from '../../../src/shared/formatters';
import { colors, spacing, radii } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

type UserStatusFilter = 'ALL' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'LOCKED';

interface AdminUserRecord {
  _id: string;
  email: string;
  fullName: string;
  role: string;
  department?: string;
  phone?: string;
  firmId?: { _id?: string; name?: string } | string;
  isActive: boolean;
  isSuspended?: boolean;
  mfaEnabled?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
}

interface AdminUsersPayload {
  users: AdminUserRecord[];
  count: number;
  total?: number;
  page?: number;
  totalPages?: number;
}

const STATUS_FILTERS: Array<{ key: UserStatusFilter; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'LOCKED', label: 'Locked' },
  { key: 'SUSPENDED', label: 'Suspended' },
  { key: 'INACTIVE', label: 'Inactive' },
];

const ROLE_FILTERS = [
  'ALL',
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'COMPLIANCE_OFFICER',
  'RESEARCH_ANALYST',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
  'CANDIDATE',
];

function normalizeStatusParam(raw?: string | string[]): UserStatusFilter {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === 'ACTIVE' || val === 'SUSPENDED' || val === 'INACTIVE' || val === 'LOCKED') {
    return val;
  }
  return 'ALL';
}

export default function AdminUsersScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string }>();
  const { actualRole } = useAuth();
  const isAdmin = actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';

  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>(() =>
    normalizeStatusParam(params.status)
  );
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);

  useEffect(() => {
    setStatusFilter(normalizeStatusParam(params.status));
    setPage(1);
  }, [params.status]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.replace('/(app)');
      return true;
    });
    return () => sub.remove();
  }, [router]);

  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', '20');
  if (statusFilter !== 'ALL') queryParams.set('status', statusFilter);
  if (roleFilter !== 'ALL') queryParams.set('role', roleFilter);
  if (searchQuery.trim()) queryParams.set('search', searchQuery.trim());

  const query = useQuery({
    queryKey: ['admin-users', statusFilter, roleFilter, searchQuery.trim(), page],
    queryFn: async () => {
      const res = await apiClient.get<AdminUsersPayload>(
        `${ENDPOINTS.ADMIN_USERS}?${queryParams.toString()}`
      );
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Unable to load platform users.');
      }
      return res.data;
    },
    enabled: isAdmin,
  });

  const users = query.data?.users ?? [];
  const totalCount = query.data?.total ?? query.data?.count ?? users.length;
  const totalPages = query.data?.totalPages ?? 1;

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)');
    }
  }, [router]);

  if (!isAdmin) {
    return (
      <Screen scrollable contentContainerStyle={styles.centered}>
        <EmptyState
          title="Administrator Access Required"
          description="Only Platform and Super Administrators can view the platform user directory."
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top']} style={styles.screenBg}>
      <View style={styles.headerContainer}>
        <View style={styles.headerTop}>
          <Pressable
            onPress={handleBack}
            style={styles.backBtn}
            accessibilityLabel="Back to Governance Home"
          >
            <ArrowLeft size={20} color={colors.navy.primary} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.pageTitle}>Platform Users</Text>
            <Text style={styles.pageSubtitle}>
              {totalCount} {statusFilter === 'ALL' ? 'total' : statusFilter.toLowerCase()} account
              {totalCount === 1 ? '' : 's'}
            </Text>
          </View>
          <Badge
            label={statusFilter}
            variant={statusFilter === 'ACTIVE' ? 'success' : statusFilter === 'ALL' ? 'navy' : 'warning'}
          />
        </View>

        <TextField
          placeholder="Search name, email, or department..."
          value={searchQuery}
          onChangeText={(val) => {
            setSearchQuery(val);
            setPage(1);
          }}
          containerStyle={styles.searchField}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {STATUS_FILTERS.map((item) => {
            const active = statusFilter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  setStatusFilter(item.key);
                  setPage(1);
                }}
                style={[styles.chip, active && styles.chipSelected]}
              >
                <Text style={[styles.chipText, active && styles.chipTextSelected]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chipRow, styles.roleRow]}
        >
          {ROLE_FILTERS.map((roleKey) => {
            const active = roleFilter === roleKey;
            return (
              <Pressable
                key={roleKey}
                onPress={() => {
                  setRoleFilter(roleKey);
                  setPage(1);
                }}
                style={[styles.chip, active && styles.chipSelected]}
              >
                <Text style={[styles.chipText, active && styles.chipTextSelected]}>
                  {roleKey === 'ALL' ? 'All Roles' : roleKey.replace(/_/g, ' ')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {query.isLoading && !query.data ? (
        <View style={styles.loadingArea}>
          <Skeleton height={110} style={styles.skeletonGap} />
          <Skeleton height={110} style={styles.skeletonGap} />
          <Skeleton height={110} />
        </View>
      ) : query.isError ? (
        <View style={styles.loadingArea}>
          <ErrorPanel
            title="Unable to Load Users"
            message={
              query.error instanceof Error
                ? query.error.message
                : 'Failed to retrieve platform user directory.'
            }
            onRetry={() => query.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => {
                void query.refetch();
              }}
              tintColor={colors.navy.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No Matching Users"
              description="No accounts match the active status, role, or search filters."
            />
          }
          ListFooterComponent={
            totalPages > 1 ? (
              <View style={styles.paginationRow}>
                <Button
                  label="Previous"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  style={styles.pageBtn}
                />
                <Text style={styles.pageIndicator}>
                  Page {page} of {totalPages}
                </Text>
                <Button
                  label="Next"
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  style={styles.pageBtn}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const isLocked = item.isSuspended || !item.isActive;
            const statusLabel = item.isSuspended
              ? 'SUSPENDED'
              : item.isActive
              ? 'ACTIVE'
              : 'INACTIVE';

            return (
              <Pressable onPress={() => setSelectedUser(item)}>
                <Card style={styles.userCard}>
                  <View style={styles.cardHeader}>
                    <View style={styles.userIdentity}>
                      <Text style={styles.userName}>{item.fullName}</Text>
                      <Text style={styles.userEmail}>{item.email}</Text>
                    </View>
                    <Badge
                      label={statusLabel}
                      variant={
                        item.isSuspended ? 'error' : item.isActive ? 'success' : 'neutral'
                      }
                    />
                  </View>

                  <View style={styles.metaTags}>
                    <Badge label={item.role.replace(/_/g, ' ')} variant="navy" />
                    {item.department ? (
                      <Badge label={item.department} variant="neutral" />
                    ) : null}
                    {item.mfaEnabled ? <Badge label="MFA" variant="success" /> : null}
                    {isLocked ? (
                      <View style={styles.lockTag}>
                        <Lock size={12} color={colors.semantic.error} />
                        <Text style={styles.lockTagText}>Restricted</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.footerItem}>
                      <Clock size={12} color={colors.slate.muted} />
                      <Text style={styles.footerText}>
                        Last active: {item.lastLoginAt ? formatGmtDate(item.lastLoginAt) : 'Never'}
                      </Text>
                    </View>
                    <Text style={styles.footerText}>
                      Registered: {item.createdAt ? formatGmtDate(item.createdAt) : 'N/A'}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            );
          }}
        />
      )}

      <BottomSheet
        visible={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="Account Details"
      >
        {selectedUser ? (
          <View style={styles.sheetBody}>
            <Text style={styles.sheetName}>{selectedUser.fullName}</Text>
            <View style={styles.sheetRow}>
              <Mail size={14} color={colors.slate.muted} />
              <Text style={styles.sheetValue}>{selectedUser.email}</Text>
            </View>
            <View style={styles.sheetRow}>
              <Shield size={14} color={colors.slate.muted} />
              <Text style={styles.sheetValue}>
                Role: {selectedUser.role.replace(/_/g, ' ')}
              </Text>
            </View>
            <View style={styles.sheetRow}>
              {selectedUser.isActive && !selectedUser.isSuspended ? (
                <CheckCircle2 size={14} color={colors.semantic.success} />
              ) : (
                <XCircle size={14} color={colors.semantic.error} />
              )}
              <Text style={styles.sheetValue}>
                Status:{' '}
                {selectedUser.isSuspended
                  ? 'Suspended'
                  : selectedUser.isActive
                  ? 'Active'
                  : 'Inactive'}
              </Text>
            </View>
            <View style={styles.sheetRow}>
              <Users size={14} color={colors.slate.muted} />
              <Text style={styles.sheetValue}>
                Department: {selectedUser.department || 'General Administration'}
              </Text>
            </View>
            {typeof selectedUser.firmId === 'object' && selectedUser.firmId?.name ? (
              <Text style={styles.sheetMeta}>Firm: {selectedUser.firmId.name}</Text>
            ) : null}
            <Text style={styles.sheetMeta}>
              MFA: {selectedUser.mfaEnabled ? 'Enforced' : 'Disabled'}
            </Text>
            <Text style={styles.sheetMeta}>
              Registered: {selectedUser.createdAt ? formatGmtDate(selectedUser.createdAt) : 'N/A'}
            </Text>
            <Text style={styles.sheetMeta}>
              Last Login: {selectedUser.lastLoginAt ? formatGmtDate(selectedUser.lastLoginAt) : 'Never'}
            </Text>
          </View>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenBg: {
    flex: 1,
    backgroundColor: colors.canvas.cool,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.base,
  },
  headerContainer: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  backBtn: {
    padding: spacing.xs,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  pageTitle: {
    ...typography.h2,
    color: colors.navy.primary,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  searchField: {
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  roleRow: {
    marginTop: 2,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
    flexShrink: 0,
  },
  chipSelected: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  chipText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  chipTextSelected: {
    color: colors.white,
  },
  loadingArea: {
    padding: spacing.base,
  },
  skeletonGap: {
    marginBottom: spacing.md,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.md,
    paddingBottom: spacing['3xl'],
  },
  userCard: {
    gap: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  userIdentity: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  userEmail: {
    ...typography.caption,
    color: colors.slate.muted,
    marginTop: 2,
  },
  metaTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  lockTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
  },
  lockTagText: {
    ...typography.caption,
    color: colors.semantic.error,
    fontFamily: 'Inter_600SemiBold',
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  pageBtn: {
    flexShrink: 0,
  },
  pageIndicator: {
    ...typography.caption,
    color: colors.navy.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  sheetBody: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  sheetName: {
    ...typography.h3,
    color: colors.navy.primary,
    marginBottom: spacing.xs,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sheetValue: {
    ...typography.bodyMedium,
    color: colors.slate.body,
  },
  sheetMeta: {
    ...typography.caption,
    color: colors.slate.muted,
  },
});
