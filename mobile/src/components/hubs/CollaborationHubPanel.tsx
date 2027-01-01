import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { EmptyState } from '../common/EmptyState';
import { ErrorPanel } from '../common/ErrorPanel';
import { Skeleton } from '../common/Skeleton';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface WorkspaceRow {
  _id: string;
  workspaceCode: string;
  name: string;
  businessName?: string;
  status: string;
  myMembership?: { _id: string; status: string; role?: string };
}

export function CollaborationHubPanel() {
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery<WorkspaceRow[]>({
    queryKey: ['collaboration-workspaces'],
    queryFn: async () => {
      const res = await apiClient<WorkspaceRow[]>(ENDPOINTS.COLLAB_WORKSPACES);
      if (!res.success) {
        throw new Error(res.error?.message || 'Unable to load collaboration workspaces.');
      }
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const workspaces = data ?? [];

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    setNotice(null);
    try {
      const res = await apiClient.post(ENDPOINTS.COLLAB_WORKSPACES, { name: trimmed });
      if (res.success) {
        setName('');
        setNotice('Workspace created.');
        await refetch();
      } else {
        setNotice(res.error?.message || 'Unable to create workspace.');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleRespondInvite = async (wsId: string, invId: string, action: 'ACCEPT' | 'DECLINE') => {
    setNotice(null);
    const res = await apiClient.post(ENDPOINTS.COLLAB_WORKSPACE_INVITE_RESPOND(wsId, invId), {
      action,
    });
    if (res.success) {
      setNotice(action === 'ACCEPT' ? 'Invitation accepted.' : 'Invitation declined.');
      await refetch();
    } else {
      setNotice(res.error?.message || 'Unable to update invitation.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Create Collaboration Workspace</Text>
        <TextField
          label="Workspace Name"
          placeholder="e.g. Series A Legal Team"
          value={name}
          onChangeText={setName}
        />
        <Button
          label="Create Workspace"
          onPress={() => void handleCreate()}
          loading={creating}
          disabled={!name.trim() || creating}
        />
        {Boolean(notice) && <Text style={styles.notice}>{notice}</Text>}
      </Card>

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <Skeleton height={96} />
          <Skeleton height={96} />
        </View>
      ) : isError ? (
        <ErrorPanel
          title="Unable to load workspaces"
          message={(error as Error)?.message || 'Please pull down to retry.'}
          onRetry={() => void refetch()}
        />
      ) : workspaces.length === 0 ? (
        <EmptyState
          title="No collaboration workspaces"
          description="Create a shared workspace to coordinate with legal providers."
          icon={<Users size={28} color={colors.slate.muted} />}
        />
      ) : (
        workspaces.map((ws) => (
          <Card key={ws._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.code}>{ws.workspaceCode}</Text>
              <Badge label={ws.status} tone="neutral" size="sm" />
            </View>
            <Text style={styles.title}>{ws.name}</Text>
            {Boolean(ws.businessName) && <Text style={styles.meta}>{ws.businessName}</Text>}
            {ws.myMembership?.status === 'INVITED' && (
              <View style={styles.actionRow}>
                <Button
                  label="Accept Invite"
                  size="sm"
                  onPress={() => void handleRespondInvite(ws._id, ws.myMembership!._id, 'ACCEPT')}
                />
                <Button
                  label="Decline"
                  variant="outline"
                  size="sm"
                  onPress={() => void handleRespondInvite(ws._id, ws.myMembership!._id, 'DECLINE')}
                />
              </View>
            )}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  skeletonWrap: { gap: spacing.sm },
  sectionTitle: { ...typography.label, color: colors.editorial.inverse, marginBottom: spacing.xs },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { ...typography.mono, color: colors.slate.muted },
  title: { ...typography.h3, fontSize: 16, color: colors.editorial.inverse },
  meta: { ...typography.caption, color: colors.slate.muted },
  notice: { ...typography.caption, color: colors.editorial.accent, marginTop: spacing.xs },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
});
