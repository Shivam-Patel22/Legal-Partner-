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
  Share,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { InvoiceRecord, PaymentRecord } from '../../src/api/marketplaceTypes';
import {
  getInvoiceDisplayStatus,
  getMarketplacePaymentNotice,
  isInvoicePayable,
  validateManualPaymentRef,
} from '../../src/utils/marketplaceHelpers';
import { useAuth } from '../../src/auth/authContext';
import { formatInvoiceShareText } from '../../src/utils/invoiceShare';
import { downloadInvoicePdf } from '../../src/utils/invoicePdf';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const FILTERS = ['ALL', 'PAID', 'PENDING'] as const;

export default function CustomerInvoicesScreen() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<InvoiceRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payRef, setPayRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    setError(null);
    const res = await apiClient<{ items: InvoiceRecord[] }>(`${ENDPOINTS.INVOICES_MY}?limit=50`);
    if (res.success && Array.isArray(res.data?.items)) {
      setInvoices(res.data.items);
    } else {
      setError(res.error?.message || 'Unable to load invoices.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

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

  const submitPaymentRef = async () => {
    if (!selected || submitting) return;
    const outstanding = selected.outstandingAmount ?? selected.totalAmount;
    const validationErr = validateManualPaymentRef({
      externalReference: payRef,
      outstandingAmount: outstanding,
    });
    if (validationErr) {
      setFeedback(validationErr);
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiClient.post(ENDPOINTS.INVOICE_PAYMENTS(selected._id), {
        amount: outstanding,
        paymentMethod: 'BANK_TRANSFER',
        externalReference: payRef.trim(),
        confirmImmediately: false,
      });
      if (res.success) {
        setPayRef('');
        setFeedback('Payment reference submitted as pending for provider verification.');
        await openInvoice(selected);
        await loadInvoices();
      } else {
        setFeedback(res.error?.message || 'Unable to submit payment reference.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const bucket = getInvoiceDisplayStatus(inv).filterBucket;
      if (filter !== 'ALL' && bucket !== filter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        (inv.serviceName || '').toLowerCase().includes(q)
      );
    });
  }, [invoices, filter, search]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Invoices</Text>
      </View>

      <View style={styles.controls}>
        <TextField
          label="Search Invoices"
          value={search}
          onChangeText={setSearch}
          placeholder="Invoice # or service..."
        />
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

      <FlatList
        data={filtered}
        keyExtractor={(i) => i._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadInvoices();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          !loading ? (
            error ? (
              <ErrorPanel title="Unable to load invoices" message={error} onRetry={() => void loadInvoices()} />
            ) : (
              <EmptyState title="No invoices found" description="Issued invoices matching your filters will appear here." />
            )
          ) : undefined
        }
        renderItem={({ item }) => {
          const st = getInvoiceDisplayStatus(item);
          return (
            <Card onPress={() => void openInvoice(item)} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.num}>{item.invoiceNumber}</Text>
                <Badge label={st.label} tone={st.tone} size="sm" />
              </View>
              <Text style={styles.title}>{item.serviceName || 'Legal Service'}</Text>
              <Text style={styles.amount}>
                {item.currency} {item.totalAmount.toLocaleString()}
              </Text>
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
              {payments.length > 0 ? (
                <View style={styles.payList}>
                  <Text style={styles.subHead}>Payments</Text>
                  {payments.map((p) => (
                    <Text key={p._id} style={styles.meta}>
                      • {p.currency} {p.amount.toLocaleString()} ({p.status})
                      {p.externalReference ? ` · Ref: ${p.externalReference}` : ''}
                    </Text>
                  ))}
                </View>
              ) : null}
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
              {feedback && !isInvoicePayable(selected) ? <Text style={styles.feedback}>{feedback}</Text> : null}
              {isInvoicePayable(selected) ? (
                <View style={styles.payForm}>
                  <Text style={styles.note}>{getMarketplacePaymentNotice()}</Text>
                  <TextField
                    label="Submit Manual Payment Reference"
                    value={payRef}
                    onChangeText={setPayRef}
                    placeholder="UTR / Transaction Ref"
                  />
                  {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
                  <Button label="Submit Payment Reference" onPress={submitPaymentRef} loading={submitting} />
                </View>
              ) : null}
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
  controls: { paddingHorizontal: spacing.base, paddingTop: spacing.sm, gap: spacing.xs },
  chipRow: { flexDirection: 'row', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.full, borderWidth: 1, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  num: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  amount: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  meta: { ...typography.bodySmall, color: colors.slate.body },
  note: { fontSize: 11, color: colors.slate.muted, lineHeight: 16 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], maxHeight: '82%', padding: spacing.base },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  sheetBody: { gap: spacing.sm, paddingBottom: spacing.xl },
  subHead: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  payList: { gap: 4, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
  payForm: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.slate.border },
  feedback: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
});
