import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Video, ExternalLink } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ErrorPanel } from '../common/ErrorPanel';
import { Skeleton } from '../common/Skeleton';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface SessionRow {
  _id: string;
  sessionCode: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  meetingLink?: string;
  providerCompanyId?: { name?: string };
  customerId?: { fullName?: string };
}

interface WorkshopRegRow {
  _id: string;
  registrationCode: string;
  status: string;
  workshopId?: { title?: string; scheduledAt?: string; meetingLink?: string; status?: string };
}

interface OrganizerWorkshopRow {
  _id: string;
  title: string;
  scheduledAt: string;
  status: string;
  capacity?: number;
  registeredCount?: number;
}

interface StudioClinicsPanelProps {
  role: 'CUSTOMER' | 'PROVIDER';
}

export function StudioClinicsPanel({ role }: StudioClinicsPanelProps) {
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['studio-clinics', role],
    queryFn: async () => {
      const [sessRes, regRes, orgRes] = await Promise.all([
        apiClient<SessionRow[]>(ENDPOINTS.CONSULTATION_SESSIONS),
        role === 'CUSTOMER'
          ? apiClient<WorkshopRegRow[]>(ENDPOINTS.WORKSHOPS_MY_REGISTRATIONS)
          : Promise.resolve({ success: true, data: [] as WorkshopRegRow[] }),
        role === 'PROVIDER'
          ? apiClient<OrganizerWorkshopRow[]>(ENDPOINTS.WORKSHOPS_ORGANIZER_MY)
          : Promise.resolve({ success: true, data: [] as OrganizerWorkshopRow[] }),
      ]);

      if (!sessRes.success) {
        throw new Error(sessRes.error?.message || 'Unable to load consultation sessions.');
      }
      return {
        sessions: Array.isArray(sessRes.data) ? sessRes.data : [],
        registrations: Array.isArray(regRes.data) ? regRes.data : [],
        organizerWorkshops: Array.isArray(orgRes.data) ? orgRes.data : [],
      };
    },
  });

  const sessions = data?.sessions ?? [];
  const registrations = data?.registrations ?? [];
  const organizerWorkshops = data?.organizerWorkshops ?? [];

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <Skeleton height={100} />
          <Skeleton height={100} />
        </View>
      ) : isError ? (
        <ErrorPanel
          title="Unable to load Studio & Clinics"
          message={(error as Error)?.message || 'Please pull down to retry.'}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <Text style={styles.sectionTitle}>Video Consultation Sessions</Text>
          {sessions.length === 0 ? (
            <EmptyState
              title="No consultation sessions"
              description="Active video clinic sessions will appear here."
            />
          ) : (
            sessions.map((s) => (
              <Card key={s._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{s.sessionCode}</Text>
                  <Badge label={s.status} tone={s.status === 'COMPLETED' ? 'success' : 'neutral'} size="sm" />
                </View>
                <Text style={styles.title}>{s.title}</Text>
                <View style={styles.metaRow}>
                  <Video size={14} color={colors.editorial.accent} />
                  <Text style={styles.meta}>
                    {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)
                  </Text>
                </View>
                <Text style={styles.meta}>
                  {role === 'PROVIDER'
                    ? s.customerId?.fullName || 'Client'
                    : s.providerCompanyId?.name || 'Legal Provider'}
                </Text>
                {Boolean(s.meetingLink) && (
                  <Button
                    label="Open Session Link"
                    variant="outline"
                    size="sm"
                    icon={<ExternalLink size={14} color={colors.editorial.inverse} />}
                    onPress={() => void Linking.openURL(s.meetingLink!)}
                    style={styles.btn}
                  />
                )}
              </Card>
            ))
          )}

          {role === 'CUSTOMER' ? (
            <>
              <Text style={styles.sectionTitle}>My Workshop Registrations</Text>
              {registrations.length === 0 ? (
                <EmptyState
                  title="No workshop registrations"
                  description="Register for upcoming legal clinics and workshops."
                />
              ) : (
                registrations.map((r) => (
                  <Card key={r._id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.code}>{r.registrationCode}</Text>
                      <Badge label={r.status} tone="neutral" size="sm" />
                    </View>
                    <Text style={styles.title}>{r.workshopId?.title || 'Legal Workshop'}</Text>
                    {Boolean(r.workshopId?.scheduledAt) && (
                      <View style={styles.metaRow}>
                        <Calendar size={14} color={colors.slate.muted} />
                        <Text style={styles.meta}>
                          {new Date(r.workshopId!.scheduledAt!).toLocaleString()}
                        </Text>
                      </View>
                    )}
                  </Card>
                ))
              )}
            </>
          ) : (
            <>
              <Text style={styles.sectionTitle}>My Hosted Workshops</Text>
              {organizerWorkshops.length === 0 ? (
                <EmptyState
                  title="No hosted workshops"
                  description="Workshops hosted by your firm will appear here."
                />
              ) : (
                organizerWorkshops.map((w) => (
                  <Card key={w._id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.title}>{w.title}</Text>
                      <Badge label={w.status} tone="neutral" size="sm" />
                    </View>
                    <View style={styles.metaRow}>
                      <Calendar size={14} color={colors.slate.muted} />
                      <Text style={styles.meta}>{new Date(w.scheduledAt).toLocaleString()}</Text>
                    </View>
                    <Text style={styles.meta}>
                      Attendees: {w.registeredCount ?? 0} / {w.capacity ?? '—'}
                    </Text>
                  </Card>
                ))
              )}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  skeletonWrap: { gap: spacing.sm },
  sectionTitle: { ...typography.label, color: colors.editorial.inverse, marginTop: spacing.xs },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  code: { ...typography.mono, color: colors.slate.muted },
  title: { ...typography.h3, fontSize: 16, color: colors.editorial.inverse, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { ...typography.caption, color: colors.slate.muted },
  btn: { marginTop: spacing.xs, alignSelf: 'flex-start' },
});
