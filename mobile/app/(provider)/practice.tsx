import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Lock } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { Skeleton } from '../../src/components/common/Skeleton';
import {
  PracticeAppointmentsPanel,
  PracticeCalendarPanel,
  PracticeTasksPanel,
} from '../../src/components/practice/PracticeCorePanels';
import {
  PracticeBillingDocsPanel,
  PracticeFollowUpsPanel,
  PracticeReportsPanel,
  PracticeTemplatesPanel,
} from '../../src/components/practice/PracticeProPanels';
import {
  PracticeEnterprisePanel,
  PracticeTeamAndLogsPanel,
} from '../../src/components/practice/PracticeTeamEnterprisePanels';
import {
  PracticeClientsPanel,
  PracticeEnquiriesPanel,
  PracticeTeamMembersPanel,
} from '../../src/components/practice/PracticeCrmPanels';
import { useProviderEntitlements } from '../../src/hooks/useProviderEntitlements';
import { getPlanDisplayName, getRequiredPlanLabel } from '../../src/utils/subscriptionHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

type PracticeTab =
  | 'tasks'
  | 'clients'
  | 'enquiries'
  | 'appointments'
  | 'calendar'
  | 'follow-ups'
  | 'templates'
  | 'billing'
  | 'reports'
  | 'team'
  | 'enterprise';

const TABS: Array<{ key: PracticeTab; label: string; featureKey: string }> = [
  { key: 'tasks', label: 'Tasks', featureKey: 'basicTaskManagement' },
  { key: 'clients', label: 'Clients', featureKey: 'clientManagement' },
  { key: 'enquiries', label: 'Enquiries', featureKey: 'enquiryManagement' },
  { key: 'appointments', label: 'Appointments', featureKey: 'appointmentManagement' },
  { key: 'calendar', label: 'Calendar', featureKey: 'calendar' },
  { key: 'follow-ups', label: 'Follow-ups', featureKey: 'followUpManagement' },
  { key: 'templates', label: 'Templates', featureKey: 'documentTemplates' },
  { key: 'billing', label: 'Billing Docs', featureKey: 'invoiceGenerator' },
  { key: 'reports', label: 'Reports', featureKey: 'reportExport' },
  { key: 'team', label: 'Team & Logs', featureKey: 'teamWorkload' },
  { key: 'enterprise', label: 'Enterprise', featureKey: 'departmentManagement' },
];

export default function ProviderPracticeSuiteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { subscription, hasFeature, isLoading, isRefetching, refetch } = useProviderEntitlements();
  const [activeTab, setActiveTab] = useState<PracticeTab>('tasks');

  useEffect(() => {
    if (params.tab && TABS.some((t) => t.key === params.tab)) {
      setActiveTab(params.tab as PracticeTab);
    }
  }, [params.tab]);

  const activeConfig = TABS.find((t) => t.key === activeTab) || TABS[0];
  const isUnlocked = hasFeature(activeConfig.featureKey);
  const requiredPlan = getRequiredPlanLabel(activeConfig.featureKey);
  const currentPlanLabel = getPlanDisplayName(subscription?.planKey || subscription?.rawPlanKey, subscription?.planName);

  const renderContent = () => {
    if (isLoading) return <Skeleton height={160} />;
    if (!isUnlocked) {
      return (
        <Card style={styles.lockedCard}>
          <Lock size={28} color={colors.slate.muted} />
          <Text style={styles.lockedTitle}>{activeConfig.label} is Locked</Text>
          <Text style={styles.lockedDesc}>
            Your current plan ({currentPlanLabel}) does not include this module. Upgrade to the{' '}
            {requiredPlan} plan or higher to unlock it.
          </Text>
          <Button
            label="View My Subscription"
            variant="secondary"
            onPress={() => router.push('/(provider)/subscription')}
          />
          <Text style={styles.phaseNote}>
            In-app checkout and upgrades are scheduled for Phase 4.3.
          </Text>
        </Card>
      );
    }

    switch (activeTab) {
      case 'tasks':
        return <PracticeTasksPanel canComment={hasFeature('internalComments')} />;
      case 'clients':
        return <PracticeClientsPanel />;
      case 'enquiries':
        return <PracticeEnquiriesPanel />;
      case 'appointments':
        return <PracticeAppointmentsPanel />;
      case 'calendar':
        return <PracticeCalendarPanel />;
      case 'follow-ups':
        return <PracticeFollowUpsPanel canReminders={hasFeature('deadlineReminders')} />;
      case 'templates':
        return <PracticeTemplatesPanel />;
      case 'billing':
        return <PracticeBillingDocsPanel />;
      case 'reports':
        return <PracticeReportsPanel />;
      case 'team':
        return (
          <View style={{ gap: spacing.lg }}>
            <PracticeTeamMembersPanel canManageTeam={hasFeature('teamManagement')} />
            <PracticeTeamAndLogsPanel
              canWorkload={hasFeature('teamWorkload')}
              canAuditLogs={hasFeature('adminActivityLog')}
            />
          </View>
        );
      case 'enterprise':
        return (
          <PracticeEnterprisePanel
            canDepartments={hasFeature('departmentManagement')}
            canCustomRoles={hasFeature('customRoles')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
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
            <Text style={styles.title}>Practice Management Suite</Text>
            <Text style={styles.subtitle}>Active plan: {currentPlanLabel}</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            const unlocked = hasFeature(tab.featureKey);
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                {!unlocked ? (
                  <Lock size={11} color={active ? colors.white : colors.slate.muted} />
                ) : null}
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {renderContent()}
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
  tabRow: { gap: spacing.xs, paddingVertical: 2 },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  tabPillActive: {
    backgroundColor: colors.brand.cyanDark,
    borderColor: colors.brand.cyanDark,
  },
  tabText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  tabTextActive: { color: colors.white },
  lockedCard: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  lockedTitle: { ...typography.h3, color: colors.slate.dark, textAlign: 'center' },
  lockedDesc: { ...typography.caption, color: colors.slate.muted, textAlign: 'center', lineHeight: 18 },
  phaseNote: { fontSize: 11, color: colors.slate.muted, fontStyle: 'italic' },
});
