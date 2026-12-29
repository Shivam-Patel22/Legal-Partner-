import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatPlanPrice } from '../../src/utils/adminDataFormatters';
import { getPlanDisplayName } from '../../src/utils/subscriptionHelpers';
import { colors } from '../../src/theme/tokens';

interface AdminPlanRow {
  _id: string;
  planKey: string;
  name: string;
  monthlyPrice?: number | string;
  yearlyPrice?: number | string;
  isEnabled?: boolean;
  displayOrder?: number;
  features?: string[];
}

export default function AdminPricingScreen() {
  const q = useQuery({ queryKey: ['admin-cms-pricing'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_PRICING_PLANS) });
  const plans = extractAdminList<AdminPlanRow>(q.data?.data);

  return (
    <AdminModuleShell
      title="Pricing Management"
      subtitle="CMS subscription plans (read-only monitoring)"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {plans.length === 0 ? (
        <EmptyState title="No pricing plans" description="CMS pricing plans will appear here." />
      ) : plans.map((p) => (
        <Card key={p._id || p.planKey} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{getPlanDisplayName(p.planKey, p.name)}</Text>
            <AdminStatusBadge status={p.isEnabled === false ? 'INACTIVE' : 'ACTIVE'} />
          </View>
          <Text style={styles.price}>
            Monthly: {formatPlanPrice(p.monthlyPrice)} · Yearly: {formatPlanPrice(p.yearlyPrice)}
          </Text>
          <Text style={styles.meta}>
            Key: {p.planKey} · Order: {p.displayOrder ?? '—'} · Features: {p.features?.length ?? 0}
          </Text>
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.slate.dark },
  price: { fontSize: 12, fontWeight: '600', color: colors.brand.cyanDark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
