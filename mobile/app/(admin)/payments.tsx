import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, ShieldCheck } from 'lucide-react-native';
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
import { AdminPaymentTransaction } from '../../src/api/marketplaceTypes';
import { downloadAuthenticatedFile } from '../../src/utils/fileDownload';
import { formatShortDate, getPlanDisplayName } from '../../src/utils/subscriptionHelpers';
import { formatCurrencyAmount, getPaymentStatusInfo } from '../../src/utils/pricingHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const ADMIN_ALLOWED_ROLES = new Set(['SUPER_ADMIN', 'PLATFORM_ADMIN']);
const STATUS_FILTERS = ['', 'SUCCESS', 'PENDING', 'CREATED', 'FAILED', 'CANCELLED'] as const;

export default function AdminPaymentsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAuthorizedAdmin = Boolean(user?.role && ADMIN_ALLOWED_ROLES.has(user.role));

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const txQuery = useQuery<AdminPaymentTransaction[]>({
    queryKey: ['admin-payment-transactions', user?.id, search, statusFilter],
    enabled: isAuthorizedAdmin,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await apiClient<AdminPaymentTransaction[]>(
        `${ENDPOINTS.PAYMENTS_ADMIN_TRANSACTIONS}${qs}`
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
            Payment transaction monitoring is restricted to platform administrators.
          </Text>
          <Button label="Go Back" variant="secondary" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  const handleDownloadInvoice = async (tx: AdminPaymentTransaction) => {
    if (downloadingId) return;
    setDownloadingId(tx.transactionId);
    setNotice(null);
    try {
      const result = await downloadAuthenticatedFile({
        path: ENDPOINTS.PAYMENTS_INVOICE_PDF(tx.transactionId),
        filename: `${tx.invoiceNumber || tx.transactionId}.pdf`,
        mimeType: 'application/pdf',
        dialogTitle: 'Subscription Invoice PDF',
      });
      if (!result.ok) setNotice(result.error);
    } finally {
      setDownloadingId(null);
    }
  };

  const transactions = txQuery.data ?? [];

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={txQuery.isRefetching}
            onRefresh={() => void txQuery.refetch()}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Payment Monitoring</Text>
            <Text style={styles.subtitle}>Read-only subscription transactions & invoices.</Text>
          </View>
        </View>

        <TextField
          label="Search Transactions"
          value={search}
          onChangeText={setSearch}
          placeholder="Transaction ID, plan, or order ref..."
        />

        <View style={styles.chipRow}>
          {STATUS_FILTERS.map((s) => (
            <Pressable
              key={s || 'ALL'}
              onPress={() => setStatusFilter(s)}
              style={[styles.chip, statusFilter === s && styles.chipActive]}
            >
              <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>
                {s || 'ALL'}
              </Text>
            </Pressable>
          ))}
        </View>

        {notice ? (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </Card>
        ) : null}

        {txQuery.isLoading ? (
          <Skeleton height={120} />
        ) : txQuery.isError ? (
          <ErrorPanel
            title="Unable to load transactions"
            message="Please pull down to retry."
            onRetry={() => void txQuery.refetch()}
          />
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No payment transactions found"
            description="Verified subscription payments matching your filters will appear here."
          />
        ) : (
          transactions.map((tx) => {
            const info = getPaymentStatusInfo(tx.status);
            const displayAmount = tx.totalAmount ?? tx.amount;
            return (
              <Card key={tx.transactionId} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>
                      {getPlanDisplayName(tx.planKey, tx.planName)}
                    </Text>
                    <Text style={styles.metaText}>
                      {tx.customerName || 'Provider'}
                      {tx.customerEmail ? ` · ${tx.customerEmail}` : ''}
                    </Text>
                  </View>
                  <Badge label={info.label} tone={info.tone} size="sm" />
                </View>
                <Text style={styles.amountText}>
                  {formatCurrencyAmount(displayAmount, tx.currency || 'INR')}
                  {tx.billingCycle ? ` · ${tx.billingCycle}` : ''}
                </Text>
                <Text style={styles.metaText}>
                  Ref: {tx.transactionId} · {formatShortDate(tx.paidAt || tx.createdAt)}
                </Text>
                {tx.gatewayOrderId ? (
                  <Text style={styles.metaText}>Order: {tx.gatewayOrderId}</Text>
                ) : null}
                {tx.status === 'SUCCESS' ? (
                  <Pressable
                    style={styles.downloadBtn}
                    onPress={() => void handleDownloadInvoice(tx)}
                    disabled={downloadingId === tx.transactionId}
                  >
                    <Download size={14} color={colors.brand.cyanDark} />
                    <Text style={styles.downloadText}>
                      {downloadingId === tx.transactionId
                        ? 'Preparing PDF...'
                        : 'Download Invoice PDF'}
                    </Text>
                  </Pressable>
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
  noticeCard: { backgroundColor: colors.brand.cardBg, borderColor: colors.brand.cyan },
  noticeText: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  itemTitle: { fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  amountText: { fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  metaText: { fontSize: 11, color: colors.slate.muted },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  downloadText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
});
