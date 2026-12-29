import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatPlanPrice } from '@/components/admin/dataFormatters';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface PlanItem {
  _id: string;
  planKey?: string;
  name: string;
  description?: string;
  monthlyPrice?: string;
  yearlyPrice?: string;
  monthlyPeriod?: string;
  yearlyPeriod?: string;
  billingOptions?: 'BOTH' | 'MONTHLY_ONLY' | 'YEARLY_ONLY' | 'CUSTOM';
  features?: string[];
  limits?: Record<string, number | null>;
  highlighted?: boolean;
  isEnabled?: boolean;
}

export default function AdminPricingScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [yearlyPrice, setYearlyPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlanItem | null>(null);

  const query = useQuery({
    queryKey: ['admin-pricing-plans'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.CMS_ADMIN_PRICING_PLANS),
  });

  const plans = extractList<PlanItem>(query.data?.data);

  const handleCreate = async () => {
    if (saving || !name.trim() || !monthlyPrice.trim()) {
      if (!name.trim() || !monthlyPrice.trim()) {
        setError('Plan name and monthly price are required.');
      }
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.CMS_ADMIN_PRICING_PLANS, {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || `${name.trim()} subscription plan`,
          monthlyPrice: monthlyPrice.trim(),
          yearlyPrice: yearlyPrice.trim() || monthlyPrice.trim(),
          billingOptions: 'BOTH',
        }),
      });
      if (!res.success) setError(res.error?.message || 'Unable to create plan.');
      else {
        setName('');
        setDescription('');
        setMonthlyPrice('');
        setYearlyPrice('');
        await queryClient.invalidateQueries({ queryKey: ['admin-pricing-plans'] });
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (plan: PlanItem) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.CMS_ADMIN_PRICING_PLAN_BY_ID(plan._id), {
        method: 'PATCH',
        body: JSON.stringify({ isEnabled: !plan.isEnabled }),
      });
      if (!res.success) setError(res.error?.message || 'Failed to update plan status.');
      else await queryClient.invalidateQueries({ queryKey: ['admin-pricing-plans'] });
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
          <CustomTextInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Best for growing legal practices"
          />
          <CustomTextInput
            label="Monthly Price"
            value={monthlyPrice}
            onChangeText={setMonthlyPrice}
            placeholder="₹2,999 or Free"
          />
          <CustomTextInput
            label="Yearly Price"
            value={yearlyPrice}
            onChangeText={setYearlyPrice}
            placeholder="₹29,999 or Free"
          />
          <PrimaryButton label="Save Plan" onPress={handleCreate} loading={saving} />
        </View>

        {query.isLoading ? (
          <LoadingIndicator label="Loading pricing plans..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Failed to load pricing plans.'}
            onRetry={() => query.refetch()}
          />
        ) : plans.length === 0 ? (
          <EmptyState title="No pricing plans" description="Configured plans appear here." />
        ) : (
          plans.map((p) => {
            const billing = p.billingOptions || 'BOTH';
            const showMonthly = billing === 'BOTH' || billing === 'MONTHLY_ONLY' || billing === 'CUSTOM';
            const showYearly = billing === 'BOTH' || billing === 'YEARLY_ONLY';

            return (
              <View key={p._id} style={styles.card}>
                <View style={styles.headerRow}>
                  <View style={styles.titleWrap}>
                    <Text style={styles.title}>{p.name}</Text>
                    {p.planKey ? <Text style={styles.planKey}>{p.planKey}</Text> : null}
                  </View>
                  <View style={styles.badges}>
                    {p.highlighted ? <StatusBadge label="POPULAR" tone="info" /> : null}
                    <StatusBadge status={p.isEnabled === false ? 'INACTIVE' : 'ACTIVE'} />
                  </View>
                </View>

                {p.description ? <Text style={styles.desc}>{p.description}</Text> : null}

                <View style={styles.priceBox}>
                  {showMonthly ? (
                    <View style={styles.priceCol}>
                      <Text style={styles.priceLabel}>MONTHLY</Text>
                      <Text style={styles.priceValue}>{formatPlanPrice(p.monthlyPrice)}</Text>
                      {p.monthlyPeriod ? <Text style={styles.periodText}>{p.monthlyPeriod}</Text> : null}
                    </View>
                  ) : null}
                  {showYearly ? (
                    <View style={styles.priceCol}>
                      <Text style={styles.priceLabel}>YEARLY</Text>
                      <Text style={styles.priceValue}>{formatPlanPrice(p.yearlyPrice)}</Text>
                      {p.yearlyPeriod ? <Text style={styles.periodText}>{p.yearlyPeriod}</Text> : null}
                    </View>
                  ) : null}
                </View>

                {p.features && p.features.length > 0 ? (
                  <View style={styles.featuresWrap}>
                    <Text style={styles.featuresTitle}>Included Features</Text>
                    {p.features.map((feat, idx) => (
                      <Text key={`${p._id}-f-${idx}`} style={styles.featureItem}>
                        • {feat}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <View style={styles.actionsRow}>
                  <SecondaryButton
                    label={p.isEnabled === false ? 'Enable Plan' : 'Disable Plan'}
                    disabled={saving}
                    onPress={() => toggleEnabled(p)}
                    style={styles.flexBtn}
                  />
                  <SecondaryButton
                    label="Delete"
                    disabled={saving}
                    onPress={() => setDeleteTarget(p)}
                    style={[styles.flexBtn, styles.delBtn]}
                  />
                </View>
              </View>
            );
          })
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  titleWrap: { flex: 1 },
  title: { ...typography.h3, color: colors.text },
  planKey: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  badges: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', justifyContent: 'flex-end' },
  desc: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.xs },
  priceBox: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  priceCol: { flex: 1 },
  priceLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6 },
  priceValue: { fontSize: 20, fontWeight: '700', color: colors.primary, marginTop: 2 },
  periodText: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  featuresWrap: { marginTop: spacing.md },
  featuresTitle: { fontSize: 12, fontWeight: '700', color: colors.text, marginBottom: 4 },
  featureItem: { ...typography.bodySm, color: colors.textSecondary, marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
  delBtn: { borderColor: colors.error },
});
