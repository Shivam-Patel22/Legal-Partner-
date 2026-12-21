import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { KpiCard } from '../../src/components/common/KpiCard';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { InvoiceRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminInvoicesScreen() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [summary, setSummary] = useState({ totalInvoiced: 0, totalCollected: 0, outstanding: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<{ items: InvoiceRecord[]; summary?: typeof summary }>(ENDPOINTS.MP_ADMIN_INVOICES);
    if (res.success && res.data) {
      setInvoices(res.data.items || []);
      if (res.data.summary) setSummary(res.data.summary);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.num}>{item.invoiceNumber}</Text>
              <Badge label={item.paymentStatus || item.status} tone={item.status === 'PAID' ? 'success' : 'warning'} size="sm" />
            </View>
            <Text style={styles.title}>{item.serviceName || 'Legal Service'}</Text>
            <Text style={styles.amount}>{item.currency} {item.totalAmount.toLocaleString()}</Text>
          </Card>
        )}
      />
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
  num: { ...typography.caption, fontWeight: '700', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary },
  amount: { ...typography.bodyMedium, fontWeight: '700', color: colors.brand.cyanDark },
});
