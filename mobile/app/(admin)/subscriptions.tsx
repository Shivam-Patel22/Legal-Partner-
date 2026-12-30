import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import {
  AdminProviderAccount,
  AdminSubscriptionAuditEntry,
} from '../../src/api/marketplaceTypes';
import {
  formatShortDate,
  getPlanDisplayName,
} from '../../src/utils/subscriptionHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const ADMIN_ALLOWED_ROLES = new Set(['SUPER_ADMIN', 'PLATFORM_ADMIN']);
const PLAN_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'starter', label: 'Starter' },
  { key: 'professional', label: 'Professional' },
  { key: 'firm', label: 'Business' },
  { key: 'enterprise', label: 'Enterprise' },
];
const STATUS_OPTIONS = ['ACTIVE', 'EXPIRED', 'CANCELLED', 'SUSPENDED'] as const;

export default function AdminSubscriptionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAuthorizedAdmin = Boolean(user?.role && ADMIN_ALLOWED_ROLES.has(user.role));

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [planKey, setPlanKey] = useState('professional');
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>('ACTIVE');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [endDate, setEndDate] = useState('');
  const [grantNotes, setGrantNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const accountsQuery = useQuery<AdminProviderAccount[]>({
    queryKey: ['admin-provider-accounts', user?.id, search],
    enabled: isAuthorizedAdmin,
    queryFn: async () => {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiClient<AdminProviderAccount[] | { items: AdminProviderAccount[] }>(
        `${ENDPOINTS.MP_ADMIN_PROVIDER_ACCOUNTS}${qs}`
      );
      if (!res.success || !res.data) return [];
      if (Array.isArray(res.data)) return res.data;
      return Array.isArray(res.data.items) ? res.data.items : [];
    },
  });

  const historyQuery = useQuery<AdminSubscriptionAuditEntry[]>({
    queryKey: ['admin-sub-history', selectedId],
    enabled: isAuthorizedAdmin && Boolean(selectedId),
    queryFn: async () => {
      if (!selectedId) return [];
      const res = await apiClient<AdminSubscriptionAuditEntry[]>(
        ENDPOINTS.MP_ADMIN_PROVIDER_SUBSCRIPTION_HISTORY(selectedId)
      );
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  if (!isAuthorizedAdmin) {
    return (
      <Screen>
        <Card style={styles.deniedCard}>
          <ShieldCheck size={28} color={colors.semantic.error} />
          <Text style={styles.deniedTitle}>Administrator Access Required</Text>
          <Text style={styles.metaText}>
            Subscription administration is restricted to platform administrators.
          </Text>
          <Button label="Go Back" variant="secondary" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  const handleSelect = (acct: AdminProviderAccount) => {
    if (selectedId === acct._id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(acct._id);
    setPlanKey(acct.subscription?.planKey || 'starter');
    const curStatus = (acct.subscription?.status || 'ACTIVE').toUpperCase();
    setStatus(
      STATUS_OPTIONS.includes(curStatus as (typeof STATUS_OPTIONS)[number])
        ? (curStatus as (typeof STATUS_OPTIONS)[number])
        : 'ACTIVE'
    );
    setBillingCycle(acct.subscription?.billingCycle === 'yearly' ? 'yearly' : 'monthly');
    setEndDate(acct.subscription?.endDate ? acct.subscription.endDate.slice(0, 10) : '');
    setGrantNotes(acct.subscription?.grantNotes || '');
    setNotice(null);
  };

  const handleSave = (acct: AdminProviderAccount) => {
    const label = getPlanDisplayName(planKey);
    Alert.alert(
      'Confirm Subscription Update',
      `Set ${acct.email} to ${label} (${status}, ${billingCycle})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async () => {
            if (saving) return;
            setSaving(true);
            setNotice(null);
            try {
              const payload: Record<string, unknown> = {
                planKey,
                status,
                billingCycle,
                grantNotes: grantNotes.trim() || undefined,
              };
              if (endDate.trim()) {
                payload.endDate = new Date(endDate.trim()).toISOString();
              }
              const res = await apiClient(ENDPOINTS.MP_ADMIN_PROVIDER_SUBSCRIPTION(acct._id), {
                method: 'PATCH',
                body: JSON.stringify(payload),
              });
              if (res.success) {
                setNotice(`Subscription updated for ${acct.email}.`);
                await Promise.all([
                  queryClient.invalidateQueries({ queryKey: ['admin-provider-accounts'] }),
                  queryClient.invalidateQueries({ queryKey: ['admin-sub-history', acct._id] }),
                ]);
              } else {
                setNotice(res.error?.message || 'Unable to update subscription.');
              }
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const accounts = accountsQuery.data ?? [];

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={accountsQuery.isRefetching}
            onRefresh={() => void accountsQuery.refetch()}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Subscription Administration</Text>
            <Text style={styles.subtitle}>Manage provider plans, grants & history.</Text>
          </View>
        </View>

        <TextField
          label="Search Providers"
          value={search}
          onChangeText={setSearch}
          placeholder="Name or email..."
        />

        {notice ? (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </Card>
        ) : null}

        {accountsQuery.isLoading ? (
          <Skeleton height={120} />
        ) : accountsQuery.isError ? (
          <ErrorPanel
            title="Unable to load provider accounts"
            message="Please retry loading provider subscription records."
            onRetry={() => accountsQuery.refetch()}
          />
        ) : accounts.length === 0 ? (
          <EmptyState title="No provider accounts found" description="Try clearing your search filter." />
        ) : (
          accounts.map((acct) => {
            const open = selectedId === acct._id;
            const subLabel = getPlanDisplayName(acct.subscription?.planKey, acct.subscription?.planName);
            const subStatus = (acct.subscription?.effectiveStatus || acct.subscription?.status || 'NONE').toUpperCase();
            return (
              <Card key={acct._id} style={styles.card}>
                <Pressable onPress={() => handleSelect(acct)} style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{acct.fullName}</Text>
                    <Text style={styles.metaText}>{acct.email}</Text>
                    <Text style={styles.metaText}>
                      Plan: {subLabel} · Expires: {formatShortDate(acct.subscription?.endDate)}
                    </Text>
                  </View>
                  <Badge
                    label={subStatus}
                    tone={subStatus === 'ACTIVE' ? 'success' : subStatus === 'EXPIRED' ? 'error' : 'neutral'}
                  />
                </Pressable>

                {open ? (
                  <View style={styles.editor}>
                    <Text style={styles.editorLabel}>Plan</Text>
                    <View style={styles.chipRow}>
                      {PLAN_OPTIONS.map((p) => (
                        <Pressable
                          key={p.key}
                          onPress={() => setPlanKey(p.key)}
                          style={[styles.chip, planKey === p.key && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, planKey === p.key && styles.chipTextActive]}>
                            {p.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.editorLabel}>Status</Text>
                    <View style={styles.chipRow}>
                      {STATUS_OPTIONS.map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => setStatus(s)}
                          style={[styles.chip, status === s && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, status === s && styles.chipTextActive]}>
                            {s}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.editorLabel}>Billing Cycle</Text>
                    <View style={styles.chipRow}>
                      {(['monthly', 'yearly'] as const).map((c) => (
                        <Pressable
                          key={c}
                          onPress={() => setBillingCycle(c)}
                          style={[styles.chip, billingCycle === c && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, billingCycle === c && styles.chipTextActive]}>
                            {c.toUpperCase()}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <TextField
                      label="Expiry Date (YYYY-MM-DD)"
                      value={endDate}
                      onChangeText={setEndDate}
                      placeholder="2027-01-31"
                    />
                    <TextField
                      label="Admin Grant Notes"
                      value={grantNotes}
                      onChangeText={setGrantNotes}
                      placeholder="Optional reason for grant/update"
                    />
                    <Button
                      label={saving ? 'Updating...' : 'Save Subscription Changes'}
                      onPress={() => handleSave(acct)}
                      loading={saving}
                    />

                    <View style={styles.historyBox}>
                      <Text style={styles.editorLabel}>Subscription Audit History</Text>
                      {historyQuery.isLoading ? (
                        <Skeleton height={44} />
                      ) : (historyQuery.data ?? []).length === 0 ? (
                        <Text style={styles.metaText}>No subscription audit entries.</Text>
                      ) : (
                        (historyQuery.data ?? []).map((entry) => (
                          <Text key={entry._id} style={styles.historyLine}>
                            • {entry.action} ({formatShortDate(entry.timestamp)})
                          </Text>
                        ))
                      )}
                    </View>
                  </View>
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h2, color: colors.slate.dark },
  subtitle: { ...typography.caption, color: colors.slate.muted },
  deniedCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  deniedTitle: { ...typography.h3, color: colors.slate.dark },
  noticeCard: { backgroundColor: colors.brand.cardBg, borderColor: colors.brand.cyan },
  noticeText: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  itemTitle: { fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  metaText: { fontSize: 12, color: colors.slate.muted },
  editor: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.brand.cardBorder,
    gap: spacing.xs,
  },
  editorLabel: { fontSize: 11, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  historyBox: { marginTop: spacing.xs, gap: 4 },
  historyLine: { fontSize: 11, color: colors.slate.muted },
});
