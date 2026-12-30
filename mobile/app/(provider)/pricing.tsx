import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Info, ShieldAlert } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { useProviderEntitlements } from '../../src/hooks/useProviderEntitlements';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { PaymentConfig, PricingPlan } from '../../src/api/marketplaceTypes';
import { getPlanDisplayName } from '../../src/utils/subscriptionHelpers';
import {
  BillingCycle,
  calculateYearlySavingsPercent,
  formatCurrencyAmount,
  getAuthoritativePlanPrice,
  getPlanActionState,
  getStoreBillingComplianceState,
} from '../../src/utils/pricingHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderPricingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { subscription, refetch: refetchEnt } = useProviderEntitlements();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const compliance = getStoreBillingComplianceState();

  const plansQuery = useQuery<PricingPlan[]>({
    queryKey: ['public-pricing-plans'],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient<PricingPlan[]>(ENDPOINTS.CMS_PRICING_PLANS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const configQuery = useQuery<PaymentConfig | null>({
    queryKey: ['payments-public-config', user?.id],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient<PaymentConfig>(ENDPOINTS.PAYMENTS_CONFIG);
      return res.success && res.data ? res.data : null;
    },
  });

  const handleRefresh = async () => {
    setNotice(null);
    await Promise.all([plansQuery.refetch(), configQuery.refetch(), refetchEnt()]);
  };

  const plans = plansQuery.data ?? [];
  const config = configQuery.data ?? null;
  const refreshing = plansQuery.isRefetching || configQuery.isRefetching;

  const handlePlanPress = (plan: PricingPlan) => {
    const action = getPlanActionState(plan, subscription);
    if (action.isCurrent) {
      setNotice(
        subscription?.source === 'ADMIN_GRANT'
          ? 'Your active admin-granted plan is already enabled. No payment is required.'
          : 'You are already subscribed to this plan.'
      );
      return;
    }
    if (action.isEnterpriseContact) {
      const support = config?.supportEmail || 'enterprise support';
      setNotice(`Enterprise plans use custom pricing. Contact ${support} to request a tailored quote.`);
      return;
    }
    setNotice(compliance.message);
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Pricing & Plans</Text>
            <Text style={styles.subtitle}>Authoritative My Legal Team subscription tiers.</Text>
          </View>
        </View>

        {/* Store Policy Compliance Notice */}
        <Card style={styles.complianceCard}>
          <View style={styles.rowGap}>
            <ShieldAlert size={18} color={colors.semantic.warning} />
            <Text style={styles.complianceTitle}>In-App Checkout Notice</Text>
          </View>
          <Text style={styles.complianceText}>{compliance.message}</Text>
          <Text style={styles.metaText}>
            Gateway Status: {config?.gatewayConfigured ? `${config.gateway} configured (server-side)` : 'Not configured / unavailable'}
            {config?.taxRate ? ` · Applicable tax: ${config.taxRate}%` : ''}
          </Text>
        </Card>

        {/* Billing Cycle Toggle */}
        <View style={styles.cycleToggle}>
          {(['monthly', 'yearly'] as const).map((cycle) => {
            const active = billingCycle === cycle;
            return (
              <Pressable
                key={cycle}
                onPress={() => setBillingCycle(cycle)}
                style={[styles.cycleBtn, active && styles.cycleBtnActive]}
              >
                <Text style={[styles.cycleText, active && styles.cycleTextActive]}>
                  {cycle === 'monthly' ? 'Monthly Billing' : 'Yearly Billing'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {notice ? (
          <Card style={styles.noticeCard}>
            <View style={styles.rowGap}>
              <Info size={16} color={colors.brand.cyanDark} />
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          </Card>
        ) : null}

        {plansQuery.isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <Skeleton height={150} />
            <Skeleton height={150} />
          </View>
        ) : plansQuery.isError ? (
          <ErrorPanel
            title="Unable to load pricing plans"
            message="Please pull down to retry fetching plans from the server."
            onRetry={() => void handleRefresh()}
          />
        ) : plans.length === 0 ? (
          <EmptyState
            title="No active plans available"
            description="Subscription plans are managed dynamically by the platform."
          />
        ) : (
          plans.map((plan) => {
            const displayName = getPlanDisplayName(plan.planKey, plan.name);
            const price = getAuthoritativePlanPrice(plan, billingCycle);
            const currency = plan.currency || config?.currency || 'INR';
            const savings = billingCycle === 'yearly' ? calculateYearlySavingsPercent(plan) : null;
            const action = getPlanActionState(plan, subscription);
            const isExpanded = expandedKey === plan.planKey;
            const limits = plan.limits || {};
            const featureList = Array.isArray(plan.features) ? plan.features : [];

            return (
              <Card
                key={plan.planKey}
                style={[styles.planCard, action.isCurrent && styles.currentPlanCard]}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{displayName}</Text>
                    {plan.tagline || plan.description ? (
                      <Text style={styles.planDesc}>{plan.tagline || plan.description}</Text>
                    ) : null}
                  </View>
                  <View style={styles.badgeCol}>
                    {action.isCurrent ? (
                      <Badge label="CURRENT" tone="success" size="sm" />
                    ) : plan.isPopular || plan.isRecommended ? (
                      <Badge label="RECOMMENDED" tone="info" size="sm" />
                    ) : null}
                    {savings ? (
                      <Badge label={`SAVE ${savings}%`} tone="warning" size="sm" />
                    ) : null}
                  </View>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.priceText}>{formatCurrencyAmount(price, currency)}</Text>
                  {price !== null ? (
                    <Text style={styles.cycleSuffix}>
                      / {billingCycle === 'yearly' ? 'year' : 'month'}
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.metaText}>
                  Jobs: {limits.maxActiveJobs ?? 'Custom'} · Team: {limits.maxTeamMembers ?? 'Custom'} · Depts: {limits.maxDepartments ?? 'Custom'}
                </Text>

                {featureList.length > 0 ? (
                  <View style={{ gap: 4 }}>
                    {(isExpanded ? featureList : featureList.slice(0, 4)).map((f, idx) => (
                      <View key={`${plan.planKey}-f-${idx}`} style={styles.featureRow}>
                        <CheckCircle2 size={14} color={colors.semantic.success} />
                        <Text style={styles.featureText}>{f}</Text>
                      </View>
                    ))}
                    {featureList.length > 4 ? (
                      <Pressable onPress={() => setExpandedKey(isExpanded ? null : plan.planKey)}>
                        <Text style={styles.expandText}>
                          {isExpanded ? 'Show fewer features' : `Show all ${featureList.length} features`}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                <Button
                  label={action.label}
                  variant={action.isCurrent ? 'outline' : 'secondary'}
                  onPress={() => handlePlanPress(plan)}
                />
              </Card>
            );
          })
        )}

        <Button
          label="Back to My Subscription"
          variant="outline"
          onPress={() => router.push('/(provider)/subscription' as never)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h2, color: colors.slate.dark },
  subtitle: { ...typography.caption, color: colors.slate.muted },
  complianceCard: {
    backgroundColor: colors.semantic.warningBg,
    borderColor: colors.semantic.warningBorder,
    gap: spacing.xs,
  },
  complianceTitle: { fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.semantic.warningText },
  complianceText: { fontSize: 12, color: colors.semantic.warningText, lineHeight: 17 },
  cycleToggle: {
    flexDirection: 'row',
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.md,
    padding: 3,
    gap: 3,
  },
  cycleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  cycleBtnActive: { backgroundColor: colors.white },
  cycleText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  cycleTextActive: { color: colors.brand.cyanDark },
  noticeCard: { backgroundColor: colors.brand.cardBg, borderColor: colors.brand.cyan },
  noticeText: { flex: 1, fontSize: 12, color: colors.brand.cyanDark, fontFamily: 'Inter_500Medium' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  planCard: { gap: spacing.sm },
  currentPlanCard: { borderColor: colors.semantic.success, borderWidth: 1.5 },
  planName: { ...typography.h3, color: colors.slate.dark },
  planDesc: { fontSize: 12, color: colors.slate.muted, marginTop: 2 },
  badgeCol: { alignItems: 'flex-end', gap: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  priceText: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  cycleSuffix: { fontSize: 12, color: colors.slate.muted },
  metaText: { fontSize: 11, color: colors.slate.muted },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  featureText: { flex: 1, fontSize: 12, color: colors.slate.body },
  expandText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark, paddingTop: 2 },
});
