import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface PricingPlan {
  _id?: string;
  name: string;
  price?: number;
  interval?: string;
  description?: string;
}

interface PaymentRecord {
  _id: string;
  amount: number;
  currency?: string;
  status: string;
  createdAt?: string;
}

export default function PricingAndBillingScreen() {
  const plansQuery = useQuery({
    queryKey: ['pricing-plans'],
    queryFn: () => apiClient<PricingPlan[]>(ENDPOINTS.CMS_PRICING_PLANS, { skipAuth: true }),
  });

  const subQuery = useQuery({
    queryKey: ['subscription-me'],
    queryFn: () =>
      apiClient<{ plan?: string; status?: string }>(ENDPOINTS.PAYMENTS_SUBSCRIPTION_ME),
  });

  const historyQuery = useQuery({
    queryKey: ['payments-history'],
    queryFn: () => apiClient<PaymentRecord[]>(ENDPOINTS.PAYMENTS_HISTORY),
  });

  const plans = Array.isArray(plansQuery.data?.data) ? plansQuery.data.data : [];
  const history = Array.isArray(historyQuery.data?.data) ? historyQuery.data.data : [];

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Plans & Billing" showBack />
      <View style={styles.body}>
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Subscription entitlements and payment verifications are synchronized directly with the
            authoritative backend.
          </Text>
        </View>

        {subQuery.data?.success && subQuery.data.data ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Current Subscription</Text>
            <Text style={styles.planName}>
              {subQuery.data.data.plan || 'Standard'} — {subQuery.data.data.status || 'ACTIVE'}
            </Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Available Plans</Text>
        {plansQuery.isLoading ? (
          <LoadingIndicator label="Loading plans..." />
        ) : (
          plans.map((p, idx) => (
            <FeatureCard
              key={p._id || p.name || String(idx)}
              title={p.name}
              subtitle={p.description}
              meta={p.price !== undefined ? `${p.price} / ${p.interval || 'month'}` : undefined}
              icon={<CreditCard size={20} color={colors.accent} />}
            />
          ))
        )}

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Payment History</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>No transactions recorded.</Text>
        ) : (
          history.map((h) => (
            <FeatureCard
              key={h._id}
              title={`${h.currency || 'INR'} ${h.amount}`}
              meta={`Status: ${h.status}`}
              icon={<CreditCard size={18} color={colors.accent} />}
            />
          ))
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  notice: {
    backgroundColor: colors.infoBg,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  noticeText: { ...typography.bodySm, color: colors.info },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  sectionGap: { marginTop: spacing.lg },
  planName: { ...typography.bodyLg, color: colors.accentDark, fontWeight: '600' },
  emptyText: { ...typography.body, color: colors.textMuted },
});
