import React, { useState } from 'react';
import { Text, View, StyleSheet, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatPlanPrice } from '../../src/utils/adminDataFormatters';
import { validateAdminPricingInput } from '../../src/utils/adminParityValidators';
import { getPlanDisplayName } from '../../src/utils/subscriptionHelpers';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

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
  const queryClient = useQueryClient();
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [yearlyPrice, setYearlyPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-cms-pricing'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_PRICING_PLANS) });
  const plans = extractAdminList<AdminPlanRow>(q.data?.data);

  const startEdit = (p: AdminPlanRow) => {
    setEditId(editId === p._id ? null : p._id);
    setName(p.name || '');
    setMonthlyPrice(p.monthlyPrice !== undefined ? String(p.monthlyPrice) : '');
    setYearlyPrice(p.yearlyPrice !== undefined ? String(p.yearlyPrice) : '');
    setNotice(null);
  };

  const handleSave = (p: AdminPlanRow) => {
    const err = validateAdminPricingInput({ name, monthlyPrice, yearlyPrice });
    if (err) { setNotice(err); return; }
    Alert.alert('Confirm Pricing Update', `Save changes to ${getPlanDisplayName(p.planKey, name)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: async () => {
          setSaving(true);
          try {
            const res = await apiClient.patch(ENDPOINTS.CMS_ADMIN_PRICING_PLAN_BY_ID(p._id), {
              name: name.trim(),
              ...(monthlyPrice.trim() ? { monthlyPrice: Number(monthlyPrice) } : {}),
              ...(yearlyPrice.trim() ? { yearlyPrice: Number(yearlyPrice) } : {}),
            });
            if (res.success) {
              setEditId(null);
              setNotice('Plan updated.');
              await queryClient.invalidateQueries({ queryKey: ['admin-cms-pricing'] });
            } else {
              setNotice(res.error?.message || 'Unable to update plan.');
            }
          } finally { setSaving(false); }
        },
      },
    ]);
  };

  const toggleEnabled = (p: AdminPlanRow) => {
    const next = p.isEnabled === false;
    Alert.alert(`${next ? 'Enable' : 'Disable'} Plan`, getPlanDisplayName(p.planKey, p.name), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          const res = await apiClient.patch(ENDPOINTS.CMS_ADMIN_PRICING_PLAN_BY_ID(p._id), { isEnabled: next });
          if (res.success) await queryClient.invalidateQueries({ queryKey: ['admin-cms-pricing'] });
          else setNotice(res.error?.message || 'Unable to toggle plan.');
        },
      },
    ]);
  };

  return (
    <AdminModuleShell
      title="Pricing Management"
      subtitle="Manage CMS subscription plans (all 5 tiers)"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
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
          <View style={styles.actions}>
            <Button label={editId === p._id ? 'Cancel' : 'Edit'} variant="outline" size="sm" onPress={() => startEdit(p)} />
            <Button label={p.isEnabled === false ? 'Enable' : 'Disable'} variant="secondary" size="sm" onPress={() => toggleEnabled(p)} />
          </View>
          {editId === p._id ? (
            <View style={styles.form}>
              <TextField label="Plan Name *" value={name} onChangeText={setName} />
              <TextField label="Monthly Price" value={monthlyPrice} onChangeText={setMonthlyPrice} keyboardType="numeric" />
              <TextField label="Yearly Price" value={yearlyPrice} onChangeText={setYearlyPrice} keyboardType="numeric" />
              <Button label={saving ? 'Saving...' : 'Save Changes'} onPress={() => handleSave(p)} loading={saving} />
            </View>
          ) : null}
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  price: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
  meta: { fontSize: 11, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: 2 },
  form: { gap: spacing.xs, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
});
