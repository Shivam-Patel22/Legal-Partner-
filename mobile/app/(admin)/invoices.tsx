import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Modal,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { InvoiceRecord } from '../../src/api/marketplaceTypes';
import { getInvoiceDisplayStatus } from '../../src/utils/marketplaceHelpers';
import { downloadInvoicePdf } from '../../src/utils/invoicePdf';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminInvoicesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [summary, setSummary] = useState({ totalInvoiced: 0, totalCollected: 0, outstanding: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<InvoiceRecord | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiClient<{ items: InvoiceRecord[]; summary?: typeof summary }>(
      ENDPOINTS.MP_ADMIN_INVOICES
    );
    if (res.success && res.data) {
      setInvoices(res.data.items || []);
      if (res.data.summary) setSummary(res.data.summary);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Transactions &amp; Invoices</Text>
      </View>
      <FlatList
        data={invoices}
        keyExtractor={(i) => i._id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.kpiRow}>
            <View style={styles.flex}><KpiCard label="Invoiced" value={`₹${summary.totalInvoiced.toLocaleString()}`} /></View>
            <View style={styles.flex}><KpiCard label="Collected" value={`₹${summary.totalCollected.toLocaleString()}`} /></View>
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
        ListEmptyComponent={<EmptyState title="No invoices yet" description="Platform invoices appear here." />}
        renderItem={({ item }) => {
          const st = getInvoiceDisplayStatus(item);
          return (
            <Card
              style={styles.card}
              onPress={() => {
                setSelected(item);
                setFeedback(null);
              }}
            >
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
              <Pressable onPress={() => setSelected(null)}>
                <X size={20} color={colors.slate.muted} />
              </Pressable>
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
                <Button
                  label={downloadingPdf ? 'Generating PDF...' : 'Download / Share PDF'}
                  size="sm"
                  loading={downloadingPdf}
                  onPress={() => void handleDownloadPdf(selected)}
                />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.sm },
  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xs },
  flex: { flex: 1 },
  card: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  num: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  amount: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, maxHeight: '80%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.base, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  sheetBody: { padding: spacing.base, gap: spacing.sm },
  meta: { ...typography.caption, color: colors.slate.muted },
  feedback: { ...typography.caption, color: colors.semantic.error, fontFamily: 'Inter_600SemiBold' },
});
