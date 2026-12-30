import React, { useMemo, useState } from 'react';
import { Text, View, StyleSheet, Pressable, ScrollView, RefreshControl, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateTime } from '../../src/utils/adminDataFormatters';
import { isWorkshopRegistered } from '../../src/utils/secondaryFeaturesHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface WorkshopItem {
  _id: string;
  title: string;
  description?: string;
  scheduledAt?: string;
  speaker?: string;
  status?: string;
  mode?: string;
}

interface WorkshopReg {
  _id?: string;
  workshopId?: string | { _id?: string };
}

export default function WorkshopsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const listQ = useQuery({
    queryKey: ['public-workshops'],
    queryFn: () => apiClient(ENDPOINTS.WORKSHOPS, { skipAuth: true }),
  });

  const regQ = useQuery({
    queryKey: ['my-workshop-regs', user?.id],
    enabled: Boolean(isAuthenticated && user?.id),
    queryFn: () => apiClient(ENDPOINTS.WORKSHOPS_MY_REGISTRATIONS),
  });

  const workshops = extractAdminList<WorkshopItem>(listQ.data?.data);
  const registeredIds = useMemo(() => {
    const regs = extractAdminList<WorkshopReg>(regQ.data?.data);
    const set = new Set<string>();
    for (const r of regs) {
      const id = typeof r.workshopId === 'object' ? r.workshopId?._id : r.workshopId;
      if (id) set.add(String(id));
    }
    return set;
  }, [regQ.data?.data]);

  const handleToggleReg = (ws: WorkshopItem, registered: boolean) => {
    if (!isAuthenticated) {
      router.push('/(auth)/login' as never);
      return;
    }
    Alert.alert(
      registered ? 'Cancel Registration' : 'Register for Workshop',
      ws.title,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: registered ? 'Unregister' : 'Register',
          onPress: async () => {
            if (busyId) return;
            setBusyId(ws._id);
            setNotice(null);
            try {
              const ep = registered
                ? ENDPOINTS.WORKSHOP_CANCEL_REG(ws._id)
                : ENDPOINTS.WORKSHOP_REGISTER(ws._id);
              const res = await apiClient.post(ep, {});
              if (res.success) {
                setNotice(registered ? 'Registration cancelled.' : 'Successfully registered!');
                await queryClient.invalidateQueries({ queryKey: ['my-workshop-regs', user?.id] });
              } else {
                setNotice(res.error?.message || 'Unable to update registration.');
              }
            } finally {
              setBusyId(null);
            }
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={listQ.isRefetching || regQ.isRefetching}
            onRefresh={() => {
              void listQ.refetch();
              if (isAuthenticated) void regQ.refetch();
            }}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Legal Workshops</Text>
            <Text style={styles.subtitle}>Live &amp; recorded professional briefings.</Text>
          </View>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {listQ.isLoading ? (
          <Skeleton height={140} />
        ) : listQ.data && !listQ.data.success ? (
          <ErrorPanel
            title="Unable to load workshops"
            message={listQ.data.error?.message || 'Please retry shortly.'}
            onRetry={() => void listQ.refetch()}
          />
        ) : workshops.length === 0 ? (
          <EmptyState title="No workshops scheduled" description="Upcoming legal workshops will appear here." />
        ) : (
          workshops.map((w) => {
            const registered = isWorkshopRegistered(registeredIds, w._id);
            return (
              <Card key={w._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowGap}>
                    <Calendar size={16} color={colors.brand.cyanDark} />
                    <Text style={styles.itemTitle} numberOfLines={2}>{w.title}</Text>
                  </View>
                  {registered ? <Badge label="REGISTERED" tone="success" size="sm" /> : null}
                </View>
                {w.description ? <Text style={styles.desc} numberOfLines={3}>{w.description}</Text> : null}
                <Text style={styles.meta}>
                  {[w.speaker, w.mode, formatDateTime(w.scheduledAt)].filter(Boolean).join(' · ')}
                </Text>
                <Button
                  label={registered ? 'Cancel Registration' : isAuthenticated ? 'Register' : 'Sign in to Register'}
                  variant={registered ? 'outline' : 'secondary'}
                  size="sm"
                  loading={busyId === w._id}
                  onPress={() => handleToggleReg(w, registered)}
                />
              </Card>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['2xl'] },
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
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  itemTitle: { fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark, flex: 1 },
  desc: { fontSize: 12, color: colors.slate.body },
  meta: { fontSize: 11, color: colors.slate.muted },
});
