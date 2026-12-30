import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Shield, Users } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { EmptyState } from '../common/EmptyState';
import { Skeleton } from '../common/Skeleton';
import { useAuth } from '../../auth/authContext';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import {
  PracticeAuditLog,
  PracticeCustomRole,
  PracticeDepartment,
  TeamWorkloadRow,
} from '../../api/marketplaceTypes';
import {
  formatShortDate,
  validateCustomRoleInput,
  validateDepartmentInput,
} from '../../utils/subscriptionHelpers';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function PracticeTeamAndLogsPanel({
  canWorkload,
  canAuditLogs,
}: {
  canWorkload: boolean;
  canAuditLogs: boolean;
}) {
  const { user } = useAuth();

  const workloadQuery = useQuery<TeamWorkloadRow[]>({
    queryKey: ['practice-team-workload', user?.id],
    enabled: Boolean(user?.id) && canWorkload,
    queryFn: async () => {
      const res = await apiClient<TeamWorkloadRow[]>(ENDPOINTS.PRACTICE_TEAM_WORKLOAD);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const logsQuery = useQuery<PracticeAuditLog[]>({
    queryKey: ['practice-audit-logs', user?.id],
    enabled: Boolean(user?.id) && canAuditLogs,
    queryFn: async () => {
      const res = await apiClient<PracticeAuditLog[]>(ENDPOINTS.PRACTICE_AUDIT_LOGS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.sm }}>
        <View style={styles.headerRow}>
          <Users size={16} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Team Workload Overview</Text>
        </View>
        {!canWorkload ? (
          <Card><Text style={styles.metaText}>Requires Business plan or higher.</Text></Card>
        ) : workloadQuery.isLoading ? (
          <Skeleton height={80} />
        ) : (workloadQuery.data ?? []).length === 0 ? (
          <EmptyState title="No team workload data" description="Assigned tasks will appear here." />
        ) : (
          (workloadQuery.data ?? []).map((row, idx) => (
            <Card key={row._id || `unassigned-${idx}`} style={styles.card}>
              <Text style={styles.cardTitle}>
                Member ID: {row._id ? `${row._id.slice(0, 6)}…${row._id.slice(-4)}` : 'Unassigned'}
              </Text>
              <Text style={styles.metaText}>
                Total: {row.total} · Completed: {row.completed} · Pending: {row.pending}
              </Text>
            </Card>
          ))
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <View style={styles.headerRow}>
          <Shield size={16} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Practice Activity Log</Text>
        </View>
        {!canAuditLogs ? (
          <Card><Text style={styles.metaText}>Requires Business plan or higher.</Text></Card>
        ) : logsQuery.isLoading ? (
          <Skeleton height={80} />
        ) : (logsQuery.data ?? []).length === 0 ? (
          <EmptyState title="No audit activity yet" description="Practice tasks, payments, and settings actions appear here." />
        ) : (
          (logsQuery.data ?? []).map((log) => (
            <Card key={log._id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{log.action}</Text>
                {log.status ? <Badge label={log.status} tone={log.status === 'SUCCESS' ? 'success' : 'neutral'} /> : null}
              </View>
              <Text style={styles.metaText}>
                {log.resource || 'SYSTEM'} · {formatShortDate(log.createdAt || log.timestamp)}
              </Text>
            </Card>
          ))
        )}
      </View>
    </View>
  );
}

export function PracticeEnterprisePanel({
  canDepartments,
  canCustomRoles,
}: {
  canDepartments: boolean;
  canCustomRoles: boolean;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [roleName, setRoleName] = useState('');
  const [rolePerms, setRolePerms] = useState('');
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const deptQuery = useQuery<PracticeDepartment[]>({
    queryKey: ['practice-departments', user?.id],
    enabled: Boolean(user?.id) && canDepartments,
    queryFn: async () => {
      const res = await apiClient<PracticeDepartment[]>(ENDPOINTS.PRACTICE_DEPARTMENTS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const rolesQuery = useQuery<PracticeCustomRole[]>({
    queryKey: ['practice-custom-roles', user?.id],
    enabled: Boolean(user?.id) && canCustomRoles,
    queryFn: async () => {
      const res = await apiClient<PracticeCustomRole[]>(ENDPOINTS.PRACTICE_CUSTOM_ROLES);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const handleAddDept = async () => {
    const err = validateDepartmentInput(deptName);
    if (err) {
      setNotice(err);
      return;
    }
    setSaving('dept');
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_DEPARTMENTS, {
        method: 'POST',
        body: JSON.stringify({ name: deptName.trim(), description: deptDesc.trim() || undefined }),
      });
      if (res.success) {
        setDeptName('');
        setDeptDesc('');
        setNotice('Department created.');
        void queryClient.invalidateQueries({ queryKey: ['practice-departments', user?.id] });
      } else {
        setNotice(res.error?.message || 'Unable to create department.');
      }
    } finally {
      setSaving(null);
    }
  };

  const handleAddRole = async () => {
    const err = validateCustomRoleInput(roleName);
    if (err) {
      setNotice(err);
      return;
    }
    const permissions = rolePerms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setSaving('role');
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_CUSTOM_ROLES, {
        method: 'POST',
        body: JSON.stringify({ name: roleName.trim(), permissions }),
      });
      if (res.success) {
        setRoleName('');
        setRolePerms('');
        setNotice('Custom role created.');
        void queryClient.invalidateQueries({ queryKey: ['practice-custom-roles', user?.id] });
      } else {
        setNotice(res.error?.message || 'Unable to create custom role.');
      }
    } finally {
      setSaving(null);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <View style={{ gap: spacing.sm }}>
        <View style={styles.headerRow}>
          <Building2 size={16} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Departments</Text>
        </View>
        {!canDepartments ? (
          <Card><Text style={styles.metaText}>Requires Enterprise plan.</Text></Card>
        ) : (
          <>
            <Card style={styles.card}>
              <TextField label="Department Name *" value={deptName} onChangeText={setDeptName} placeholder="e.g. Corporate M&A" />
              <TextField label="Description" value={deptDesc} onChangeText={setDeptDesc} placeholder="Optional overview" />
              <Button label="Add Department" onPress={handleAddDept} loading={saving === 'dept'} />
            </Card>
            {deptQuery.isLoading ? (
              <Skeleton height={70} />
            ) : (deptQuery.data ?? []).length === 0 ? (
              <EmptyState title="No departments yet" description="Create organisation departments to group teams and tasks." />
            ) : (
              (deptQuery.data ?? []).map((d) => (
                <Card key={d._id} style={styles.card}>
                  <Text style={styles.cardTitle}>{d.name}</Text>
                  {d.description ? <Text style={styles.metaText}>{d.description}</Text> : null}
                  <Text style={styles.metaText}>Members: {d.memberIds?.length ?? 0}</Text>
                </Card>
              ))
            )}
          </>
        )}
      </View>

      <View style={{ gap: spacing.sm }}>
        <View style={styles.headerRow}>
          <Shield size={16} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Custom Roles</Text>
        </View>
        {!canCustomRoles ? (
          <Card><Text style={styles.metaText}>Requires Enterprise plan.</Text></Card>
        ) : (
          <>
            <Card style={styles.card}>
              <TextField label="Role Name *" value={roleName} onChangeText={setRoleName} placeholder="e.g. Practice Lead" />
              <TextField label="Permissions (comma-separated)" value={rolePerms} onChangeText={setRolePerms} placeholder="tasks.view, tasks.assign" />
              <Button label="Add Custom Role" onPress={handleAddRole} loading={saving === 'role'} />
            </Card>
            {rolesQuery.isLoading ? (
              <Skeleton height={70} />
            ) : (rolesQuery.data ?? []).length === 0 ? (
              <EmptyState title="No custom roles yet" description="Define organisation-specific roles and permissions." />
            ) : (
              (rolesQuery.data ?? []).map((r) => (
                <Card key={r._id} style={styles.card}>
                  <Text style={styles.cardTitle}>{r.name}</Text>
                  <Text style={styles.metaText}>
                    Permissions: {r.permissions.length > 0 ? r.permissions.join(', ') : 'None specified'}
                  </Text>
                </Card>
              ))
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.slate.dark },
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  cardTitle: { fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  metaText: { fontSize: 12, color: colors.slate.muted },
});
