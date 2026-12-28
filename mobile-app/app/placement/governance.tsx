import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function PlacementGovernanceScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'consents' | 'conflicts' | 'portability'>('consents');
  const [refCode, setRefCode] = useState('');
  const [portabilityResult, setPortabilityResult] = useState<string | null>(null);

  const consentsQuery = useQuery({
    queryKey: ['gov-consents'],
    enabled: tab === 'consents',
    queryFn: () =>
      apiClient<Array<{ _id: string; status: string; purpose?: string }>>(ENDPOINTS.CONSENTS),
  });

  const conflictsQuery = useQuery({
    queryKey: ['gov-conflicts'],
    enabled: tab === 'conflicts',
    queryFn: () =>
      apiClient<Array<{ _id: string; status: string; summary?: string }>>(ENDPOINTS.ADMIN_CONFLICTS),
  });

  const withdrawConsent = async (id: string) => {
    await apiClient(ENDPOINTS.CONSENT_WITHDRAW(id), { method: 'POST', body: JSON.stringify({}) });
    await queryClient.invalidateQueries({ queryKey: ['gov-consents'] });
  };

  const lookupPortability = async () => {
    if (!refCode.trim()) return;
    const res = await apiClient<Record<string, unknown>>(
      ENDPOINTS.PORTABILITY_BY_REF(refCode.trim())
    );
    setPortabilityResult(
      res.success
        ? JSON.stringify(res.data, null, 2)
        : res.error?.message || 'Portability record not found.'
    );
  };

  const consents = Array.isArray(consentsQuery.data?.data) ? consentsQuery.data.data : [];
  const conflicts = Array.isArray(conflictsQuery.data?.data) ? conflictsQuery.data.data : [];

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Governance & Portability" showBack />
      <View style={styles.tabs}>
        {(['consents', 'conflicts', 'portability'] as const).map((t) => {
          const active = tab === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {t === 'consents' ? 'Consents' : t === 'conflicts' ? 'Conflicts' : 'Portability'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.body}>
        {tab === 'consents' ? (
          consentsQuery.isLoading ? (
            <LoadingIndicator label="Loading consents..." />
          ) : consents.length === 0 ? (
            <EmptyState title="No consents recorded" description="Consent records appear here." />
          ) : (
            consents.map((c) => (
              <FeatureCard
                key={c._id}
                title={c.purpose || `Consent #${c._id.slice(-6)}`}
                meta={`Status: ${c.status}${c.status === 'GRANTED' ? ' • Tap to withdraw' : ''}`}
                icon={<ShieldCheck size={20} color={colors.accent} />}
                onPress={c.status === 'GRANTED' ? () => withdrawConsent(c._id) : undefined}
              />
            ))
          )
        ) : tab === 'conflicts' ? (
          conflictsQuery.isLoading ? (
            <LoadingIndicator label="Loading conflict checks..." />
          ) : conflictsQuery.data && !conflictsQuery.data.success ? (
            <ErrorMessage
              message={conflictsQuery.data.error?.message || 'Unable to load conflicts.'}
              onRetry={() => conflictsQuery.refetch()}
            />
          ) : conflicts.length === 0 ? (
            <EmptyState title="No conflict checks" description="Conflict clearances appear here." />
          ) : (
            conflicts.map((cf) => (
              <FeatureCard
                key={cf._id}
                title={cf.summary || `Conflict #${cf._id.slice(-6)}`}
                meta={`Status: ${cf.status}`}
                icon={<ShieldCheck size={20} color={colors.accent} />}
              />
            ))
          )
        ) : (
          <View>
            <CustomTextInput
              label="Candidate Reference ID"
              value={refCode}
              onChangeText={setRefCode}
              placeholder="CAND-..."
              autoCapitalize="none"
            />
            <PrimaryButton label="Lookup 10-Dimension Portability" onPress={lookupPortability} />
            {portabilityResult ? (
              <View style={styles.codeBox}>
                <Text style={styles.codeText}>{portabilityResult}</Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.md },
  tabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { ...typography.caption, color: colors.textSecondary },
  tabTextActive: { color: colors.onPrimary },
  body: { paddingTop: spacing.lg },
  codeBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  codeText: { ...typography.bodySm, color: colors.text },
});
