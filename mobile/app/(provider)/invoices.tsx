import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Modal,
  ScrollView,
  Pressable,
  Alert,
  Share,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { InvoiceRecord, PaymentRecord } from '../../src/api/marketplaceTypes';
import { getInvoiceDisplayStatus } from '../../src/utils/marketplaceHelpers';
import { useAuth } from '../../src/auth/authContext';
import { formatInvoiceShareText } from '../../src/utils/invoiceShare';
import { downloadInvoicePdf } from '../../src/utils/invoicePdf';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const FILTERS = ['ALL', 'PAID', 'PENDING'] as const;

export default function ProviderInvoicesScreen() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [metrics, setMetrics] = useState({ totalInvoiced: 0, amountReceived: 0, outstandingAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');

  const [selected, setSelected] = useState<InvoiceRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await apiClient<{ items: InvoiceRecord[]; metrics?: typeof metrics }>(
      ENDPOINTS.INVOICES_COMPANY
    );
    if (res.success && res.data) {
      setInvoices(res.data.items || []);
      if (res.data.metrics) setMetrics(res.data.metrics);
    } else {
      setError(res.error?.message || 'Unable to load invoices.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openInvoice = async (inv: InvoiceRecord) => {
    setSelected(inv);
    setPayments([]);
    setFeedback(null);
    const res = await apiClient<{ invoice: InvoiceRecord; payments: PaymentRecord[] }>(
      ENDPOINTS.INVOICE_BY_ID(inv._id)
    );
    if (res.success && res.data) {
      setSelected(res.data.invoice);
      setPayments(res.data.payments || []);
    }
  };

  const handleDownloadPdf = async (inv: InvoiceRecord) => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    setFeedback(null);
    try {
      const result = await downloadInvoicePdf(inv, user?.id);
      if (!result.ok) {
        setFeedback(result.error);
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  const confirmPayment = (invoiceId: string, pay: PaymentRecord) => {
    Alert.alert(
      'Confirm Manual Payment',
      `Confirm receipt of ${pay.currency} ${pay.amount.toLocaleString()}${pay.externalReference ? ` (Ref: ${pay.externalReference})` : ''}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Paid',
          onPress: async () => {
            if (confirmingId) return;
            setConfirmingId(pay._id);
            setFeedback(null);
            try {
              const res = await apiClient.patch(
                ENDPOINTS.INVOICE_PAYMENT_CONFIRM(invoiceId, pay._id),
                {}
              );
              if (res.success) {
                setFeedback('Payment confirmed.');
                if (selected) await openInvoice(selected);
                await load();
              } else {
                setFeedback(res.error?.message || 'Unable to confirm payment.');
              }
            } finally {
              setConfirmingId(null);
            }
          },
        },
      ]
    );
  };

  const filtered = useMemo(() => {
    if (filter === 'ALL') return invoices;
    return invoices.filter((inv) => getInvoiceDisplayStatus(inv).filterBucket === filter);
  }, [invoices, filter]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Invoices &amp; Billing</Text>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(i) => i._id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
            <View style={styles.kpiRow}>
              <View style={styles.flex}><KpiCard label="Invoiced" value={`₹${metrics.totalInvoiced.toLocaleString()}`} /></View>
              <View style={styles.flex}><KpiCard label="Received" value={`₹${metrics.amountReceived.toLocaleString()}`} /></View>
            </View>
            <View style={styles.chipRow}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.chip, filter === f && styles.chipActive]}
                >
                  <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          !loading ? (
            error ? (
              <ErrorPanel title="Unable to load invoices" message={error} onRetry={() => void load()} />
            ) : (
              <EmptyState title="No invoices found" description="Company invoices matching your filter appear here." />
            )
          ) : undefined
        }
        renderItem={({ item }) => {
          const st = getInvoiceDisplayStatus(item);
          return (
            <Card onPress={() => void openInvoice(item)} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.num}>{item.invoiceNumber}</Text>
                <Badge label={st.label} tone={st.tone} size="sm" />
              </View>
              <Text style={styles.title}>{item.serviceName || 'Legal Service'}</Text>
              <Text style={styles.amount}>{item.currency} {item.totalAmount.toLocaleString()}</Text>
            </Card>
          );
        }}
      />

      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{selected?.invoiceNumber || 'Invoice Details'}</Text>
              <Pressable onPress={() => setSelected(null)}><X size={20} color={colors.slate.muted} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody}>
              <Text style={styles.meta}>Service: {selected?.serviceName || 'Legal Service'}</Text>
              {selected ? (
                <Text style={styles.meta}>Status: {getInvoiceDisplayStatus(selected).label}</Text>
              ) : null}
              <Text style={styles.amount}>
                Total: {selected?.currency} {selected?.totalAmount?.toLocaleString()}
              </Text>
              <Text style={styles.meta}>
                Paid: {selected?.currency} {(selected?.amountPaid || 0).toLocaleString()}
              </Text>
              {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
              {selected ? (
                <View style={{ gap: spacing.xs }}>
                  <Button
                    label={downloadingPdf ? 'Generating PDF...' : 'Download / Share PDF'}
                    size="sm"
                    loading={downloadingPdf}
                    onPress={() => void handleDownloadPdf(selected)}
                  />
                  <Button
                    label="Share Invoice Summary"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      void Share.share({
                        title: selected.invoiceNumber,
                        message: formatInvoiceShareText(selected, payments),
                      });
                    }}
                  />
                </View>
              ) : null}
              {selected && Array.isArray(selected.lineItems) && selected.lineItems.length > 0 ? (
                <View style={styles.section}>
                  <Text style={styles.subHead}>Line Items</Text>
                  {selected.lineItems.map((li, idx) => (
                    <Text key={idx} style={styles.meta}>
                      • {li.description}: {selected.currency} {li.amount.toLocaleString()}
                    </Text>
                  ))}
                </View>
              ) : null}
              <View style={styles.section}>
                <Text style={styles.subHead}>Payment Records</Text>
                {payments.length === 0 ? (
                  <Text style={styles.meta}>No payment records submitted yet.</Text>
                ) : (
                  payments.map((p) => (
                    <View key={p._id} style={styles.payItem}>
                      <Text style={styles.meta}>
                        {p.currency} {p.amount.toLocaleString()} · {p.status}
                        {p.externalReference ? ` · Ref: ${p.externalReference}` : ''}
                      </Text>
                      {p.status === 'PENDING' && selected ? (
                        <Button
                          label="Confirm Payment"
                          size="sm"
                          loading={confirmingId === p._id}
                          onPress={() => confirmPayment(selected._id, p)}
                        />
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.sm },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  chipRow: { flexDirection: 'row', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.full, borderWidth: 1, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  card: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  num: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  amount: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  meta: { ...typography.bodySmall, color: colors.slate.body },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], maxHeight: '82%', padding: spacing.base },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  sheetBody: { gap: spacing.sm, paddingBottom: spacing.xl },
  subHead: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  section: { gap: 6, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
  payItem: { gap: 6, paddingVertical: 4 },
  feedback: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
});
