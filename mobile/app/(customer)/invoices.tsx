import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Modal, ScrollView, Pressable } from 'react-native';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { InvoiceRecord, PaymentRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerInvoicesScreen() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selected, setSelected] = useState<InvoiceRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payRef, setPayRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    const res = await apiClient<{ items: InvoiceRecord[] }>(`${ENDPOINTS.INVOICES_MY}?limit=50`);
    if (res.success && res.data?.items) setInvoices(res.data.items);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadInvoices();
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

  const submitPaymentRef = async () => {
    if (!selected || submitting) return;
    const outstanding = selected.outstandingAmount ?? selected.totalAmount;
    if (outstanding <= 0) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiClient.post(ENDPOINTS.INVOICE_PAYMENTS(selected._id), {
        amount: outstanding,
        paymentMethod: 'BANK_TRANSFER',
        externalReference: payRef.trim() || undefined,
        confirmImmediately: false,
      });
      if (res.success) {
        setPayRef('');
        setFeedback('Payment reference submitted for provider verification.');
        await openInvoice(selected);
        await loadInvoices();
      } else {
        setFeedback(res.error?.message || 'Unable to submit payment reference.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Invoices</Text>
      </View>
      <FlatList
        data={invoices}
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
        ListEmptyComponent={!loading ? <EmptyState title="No invoices yet" description="Issued invoices will appear here." /> : undefined}
        renderItem={({ item }) => (
          <Card onPress={() => openInvoice(item)} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.num}>{item.invoiceNumber}</Text>
              <Badge label={item.paymentStatus || item.status} tone={item.status === 'PAID' ? 'success' : 'warning'} size="sm" />
            </View>
            <Text style={styles.title}>{item.serviceName || 'Legal Service'}</Text>
            <Text style={styles.amount}>
              {item.currency} {item.totalAmount.toLocaleString()}
            </Text>
          </Card>
        )}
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
              <Text style={styles.meta}>Status: {selected?.paymentStatus || selected?.status}</Text>
              <Text style={styles.amount}>
                Total: {selected?.currency} {selected?.totalAmount?.toLocaleString()}
              </Text>
              <Text style={styles.meta}>
                Paid: {selected?.currency} {(selected?.amountPaid || 0).toLocaleString()}
              </Text>
              {payments.length > 0 && (
                <View style={styles.payList}>
                  <Text style={styles.subHead}>Payments</Text>
                  {payments.map((p) => (
                    <Text key={p._id} style={styles.meta}>
                      • {p.currency} {p.amount.toLocaleString()} ({p.status})
                    </Text>
                  ))}
                </View>
              )}
              {selected && (selected.outstandingAmount ?? selected.totalAmount) > 0 && selected.status !== 'VOID' && (
                <View style={styles.payForm}>
                  <TextField
                    label="Submit Manual Payment Reference"
                    value={payRef}
                    onChangeText={setPayRef}
                    placeholder="UTR / Transaction Ref"
                  />
                  {feedback && <Text style={styles.feedback}>{feedback}</Text>}
                  <Button label="Submit Payment Reference" onPress={submitPaymentRef} loading={submitting} />
                </View>
              )}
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
  card: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  num: { ...typography.caption, fontWeight: '700', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary },
  amount: { ...typography.bodyMedium, fontWeight: '700', color: colors.brand.cyanDark },
  meta: { ...typography.bodySmall, color: colors.slate.body },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], maxHeight: '80%', padding: spacing.base },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  sheetBody: { gap: spacing.sm, paddingBottom: spacing.xl },
  subHead: { ...typography.bodySmall, fontWeight: '700', color: colors.navy.primary },
  payList: { gap: 4, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
  payForm: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.slate.border },
  feedback: { ...typography.caption, color: colors.brand.cyanDark, fontWeight: '600' },
});
