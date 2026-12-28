import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface PlanItem {
  _id: string;
  name: string;
  price?: number;
  interval?: string;
  description?: string;
}

export default function AdminPricingScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlanItem | null>(null);

  const query = useQuery({
    queryKey: ['admin-pricing-plans'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.CMS_ADMIN_PRICING_PLANS),
  });

  const plans = extractList<PlanItem>(query.data?.data);

  const handleCreate = async () => {
    if (saving || !name.trim()) return;
    setError(null);
    const numPrice = Number(price);
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      setError('Enter a valid non-negative price.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.CMS_ADMIN_PRICING_PLANS, {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), price: numPrice, interval: 'month' }),
      });
      if (!res.success) setError(res.error?.message || 'Unable to create plan.');
      else {
        setName('');
        setPrice('');
        await queryClient.invalidateQueries({ queryKey: ['admin-pricing-plans'] });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiClient(ENDPOINTS.CMS_ADMIN_PRICING_PLAN_BY_ID(deleteTarget._id), { method: 'DELETE' });
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-pricing-plans'] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Pricing Management" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <ErrorMessage message={error} /> : null}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Create Pricing Plan</Text>
          <CustomTextInput label="Plan Name" value={name} onChangeText={setName} placeholder="Professional" />
          <CustomTextInput label="Price (INR)" value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="2999" />
          <PrimaryButton label="Save Plan" onPress={handleCreate} loading={saving} />
        </View>

        {query.isLoading ? (
          <LoadingIndicator label="Loading pricing plans..." />
        ) : plans.length === 0 ? (
          <EmptyState title="No pricing plans" description="Configured plans appear here." />
        ) : (
          plans.map((p) => (
            <View key={p._id} style={styles.card}>
              <Text style={styles.title}>{p.name}</Text>
              <Text style={styles.meta}>₹{p.price ?? 0} / {p.interval || 'month'}</Text>
              <SecondaryButton label="Delete Plan" onPress={() => setDeleteTarget(p)} style={styles.delBtn} />
            </View>
          ))
        )}
      </ScrollView>

      <ConfirmationDialog
        visible={Boolean(deleteTarget)}
        title="Delete Pricing Plan"
        message={`Permanently remove "${deleteTarget?.name || ''}"?`}
        confirmLabel="Delete"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  title: { ...typography.h3, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  delBtn: { marginTop: spacing.md, borderColor: colors.error },
});
