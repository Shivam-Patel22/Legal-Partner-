import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { EmptyState } from '../common/EmptyState';
import { Skeleton } from '../common/Skeleton';
import { useAuth } from '../../auth/authContext';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface PracticeClientRow {
  _id: string;
  name: string;
  clientType: 'INDIVIDUAL' | 'BUSINESS';
  email?: string;
  phone?: string;
  companyName?: string;
  notes?: string;
  status: 'ACTIVE' | 'ARCHIVED';
}

interface PracticeEnquiryRow {
  _id: string;
  referenceCode: string;
  contactName: string;
  contactEmail?: string;
  contactPhone?: string;
  subject: string;
  description?: string;
  status: 'NEW' | 'IN_PROGRESS' | 'FOLLOW_UP' | 'CONVERTED' | 'CLOSED';
  convertedClientId?: string;
}

interface TeamMemberRow {
  _id: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  title?: string;
  userId?: { _id?: string; fullName?: string; email?: string } | string;
}

interface TeamInvitationRow {
  _id: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  status: 'PENDING' | 'ACCEPTED' | 'CANCELLED';
  expiresAt: string;
}

export function PracticeClientsPanel() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'ARCHIVED' | ''>('ACTIVE');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery<PracticeClientRow[]>({
    queryKey: ['practice-clients', user?.id, statusFilter, search],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiClient<{ items: PracticeClientRow[] }>(
        `${ENDPOINTS.PRACTICE_CLIENTS}${qs.toString() ? `?${qs.toString()}` : ''}`
      );
      return res.success && Array.isArray(res.data?.items) ? res.data.items : [];
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['practice-clients', user?.id] });
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setPhone('');
    setCompanyName('');
    setShowForm(false);
  };

  const handleSave = async () => {
    if (saving) return;
    if (name.trim().length < 2) {
      setNotice('Client name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || '',
        phone: phone.trim() || undefined,
        companyName: companyName.trim() || undefined,
      };
      const res = editingId
        ? await apiClient(ENDPOINTS.PRACTICE_CLIENT_BY_ID(editingId), {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiClient(ENDPOINTS.PRACTICE_CLIENTS, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (!res.success) {
        setNotice(res.error?.message || 'Unable to save client.');
        return;
      }
      setNotice(editingId ? 'Client updated.' : 'Client created.');
      resetForm();
      refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = (c: PracticeClientRow) => {
    const isArchived = c.status === 'ARCHIVED';
    Alert.alert(
      isArchived ? 'Restore Client' : 'Archive Client',
      `${isArchived ? 'Restore' : 'Archive'} "${c.name}"? Historical records remain preserved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isArchived ? 'Restore' : 'Archive',
          onPress: async () => {
            const url = isArchived
              ? ENDPOINTS.PRACTICE_CLIENT_RESTORE(c._id)
              : ENDPOINTS.PRACTICE_CLIENT_ARCHIVE(c._id);
            const res = await apiClient(url, { method: 'POST', body: JSON.stringify({}) });
            if (res.success) {
              setNotice(isArchived ? 'Client restored.' : 'Client archived.');
              refresh();
            } else {
              setNotice(res.error?.message || 'Unable to update client status.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Clients</Text>
        <Button label={showForm ? 'Close' : 'Add Client'} size="sm" onPress={() => (showForm ? resetForm() : setShowForm(true))} />
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <TextField label="Search Clients" value={search} onChangeText={setSearch} placeholder="Name, email, or phone..." />
      <View style={styles.chipRow}>
        {(['ACTIVE', 'ARCHIVED', ''] as const).map((s) => (
          <Pressable key={s || 'ALL'} onPress={() => setStatusFilter(s)} style={[styles.chip, statusFilter === s && styles.chipActive]}>
            <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>{s || 'ALL'}</Text>
          </Pressable>
        ))}
      </View>
      {showForm ? (
        <Card style={styles.formCard}>
          <TextField label="Client Name *" value={name} onChangeText={setName} placeholder="Full name" />
          <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <TextField label="Company Name" value={companyName} onChangeText={setCompanyName} />
          <Button label={saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Client'} loading={saving} onPress={() => void handleSave()} />
        </Card>
      ) : null}
      {isLoading ? (
        <Skeleton height={80} />
      ) : items.length === 0 ? (
        <EmptyState title="No clients found" description="Add clients or convert enquiries to populate your directory." />
      ) : (
        items.map((c) => (
          <Card key={c._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{c.name}</Text>
              <Badge label={c.status} tone={c.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm" />
            </View>
            {c.email ? <Text style={styles.meta}>{c.email}</Text> : null}
            {c.phone ? <Text style={styles.meta}>{c.phone}</Text> : null}
            <View style={styles.actionRow}>
              <Button
                label="Edit"
                variant="outline"
                size="sm"
                onPress={() => {
                  setEditingId(c._id);
                  setName(c.name);
                  setEmail(c.email || '');
                  setPhone(c.phone || '');
                  setCompanyName(c.companyName || '');
                  setShowForm(true);
                }}
              />
              <Button label={c.status === 'ARCHIVED' ? 'Restore' : 'Archive'} variant="outline" size="sm" onPress={() => handleArchiveToggle(c)} />
            </View>
          </Card>
        ))
      )}
    </View>
  );
}

export function PracticeEnquiriesPanel() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery<PracticeEnquiryRow[]>({
    queryKey: ['practice-enquiries', user?.id, search],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiClient<{ items: PracticeEnquiryRow[] }>(`${ENDPOINTS.PRACTICE_ENQUIRIES}${qs}`);
      return res.success && Array.isArray(res.data?.items) ? res.data.items : [];
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['practice-enquiries', user?.id] });
    void queryClient.invalidateQueries({ queryKey: ['practice-clients', user?.id] });
  };

  const handleCreate = async () => {
    if (saving) return;
    if (contactName.trim().length < 2 || subject.trim().length < 2) {
      setNotice('Contact name and subject are required.');
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_ENQUIRIES, {
        method: 'POST',
        body: JSON.stringify({
          contactName: contactName.trim(),
          contactEmail: contactEmail.trim() || '',
          subject: subject.trim(),
          description: description.trim() || undefined,
        }),
      });
      if (!res.success) {
        setNotice(res.error?.message || 'Unable to create enquiry.');
        return;
      }
      setContactName('');
      setContactEmail('');
      setSubject('');
      setDescription('');
      setShowForm(false);
      setNotice('Enquiry recorded.');
      refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async (enq: PracticeEnquiryRow) => {
    if (convertingId) return;
    setConvertingId(enq._id);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_ENQUIRY_CONVERT(enq._id), {
        method: 'POST',
        body: JSON.stringify({}),
      });
      if (res.success) {
        setNotice(`Converted ${enq.referenceCode} to client.`);
        refresh();
      } else {
        setNotice(res.error?.message || 'Unable to convert enquiry.');
      }
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Enquiries</Text>
        <Button label={showForm ? 'Close' : 'Add Enquiry'} size="sm" onPress={() => setShowForm((v) => !v)} />
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <TextField label="Search Enquiries" value={search} onChangeText={setSearch} placeholder="Contact, subject, or ref..." />
      {showForm ? (
        <Card style={styles.formCard}>
          <TextField label="Contact Name *" value={contactName} onChangeText={setContactName} />
          <TextField label="Contact Email" value={contactEmail} onChangeText={setContactEmail} autoCapitalize="none" />
          <TextField label="Subject *" value={subject} onChangeText={setSubject} />
          <TextField label="Description" value={description} onChangeText={setDescription} multiline numberOfLines={2} />
          <Button label={saving ? 'Saving...' : 'Create Enquiry'} loading={saving} onPress={() => void handleCreate()} />
        </Card>
      ) : null}
      {isLoading ? (
        <Skeleton height={80} />
      ) : items.length === 0 ? (
        <EmptyState title="No enquiries yet" description="Incoming client enquiries will appear here." />
      ) : (
        items.map((enq) => (
          <Card key={enq._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{enq.subject}</Text>
              <Badge label={enq.status} tone={enq.status === 'CONVERTED' ? 'success' : enq.status === 'CLOSED' ? 'neutral' : 'warning'} size="sm" />
            </View>
            <Text style={styles.meta}>
              {enq.referenceCode} · {enq.contactName}
            </Text>
            {enq.status !== 'CONVERTED' && enq.status !== 'CLOSED' ? (
              <View style={styles.actionRow}>
                <Button
                  label="Convert to Client"
                  variant="outline"
                  size="sm"
                  loading={convertingId === enq._id}
                  onPress={() => void handleConvert(enq)}
                />
              </View>
            ) : null}
          </Card>
        ))
      )}
    </View>
  );
}

export function PracticeTeamMembersPanel({ canManageTeam }: { canManageTeam: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');
  const [acceptToken, setAcceptToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const membersQuery = useQuery<TeamMemberRow[]>({
    queryKey: ['practice-team-members', user?.id],
    enabled: Boolean(user?.id) && canManageTeam,
    queryFn: async () => {
      const res = await apiClient<TeamMemberRow[]>(ENDPOINTS.PRACTICE_TEAM_MEMBERS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const invitesQuery = useQuery<TeamInvitationRow[]>({
    queryKey: ['practice-team-invitations', user?.id],
    enabled: Boolean(user?.id) && canManageTeam,
    queryFn: async () => {
      const res = await apiClient<TeamInvitationRow[]>(ENDPOINTS.PRACTICE_TEAM_INVITATIONS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['practice-team-members', user?.id] });
    void queryClient.invalidateQueries({ queryKey: ['practice-team-invitations', user?.id] });
  };

  const handleInvite = async () => {
    if (busy) return;
    if (!inviteEmail.trim().includes('@')) {
      setNotice('Enter a valid recipient email address.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiClient<{ inviteToken?: string }>(ENDPOINTS.PRACTICE_TEAM_INVITATIONS, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail.trim().toLowerCase(), role: inviteRole }),
      });
      if (!res.success) {
        setNotice(res.error?.message || 'Unable to create invitation.');
        return;
      }
      setInviteEmail('');
      setNotice('Invitation created. Share the invitation code securely with the recipient.');
      refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInvite = async () => {
    if (busy) return;
    if (acceptToken.trim().length < 20) {
      setNotice('Enter a valid invitation token.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_TEAM_INVITATION_ACCEPT, {
        method: 'POST',
        body: JSON.stringify({ token: acceptToken.trim() }),
      });
      if (!res.success) {
        setNotice(res.error?.message || 'Unable to accept invitation.');
        return;
      }
      setAcceptToken('');
      setNotice('Invitation accepted. Organization membership updated.');
      refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = (m: TeamMemberRow) => {
    Alert.alert('Remove Team Member', 'Suspend this member’s access to your organization?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Suspend',
        style: 'destructive',
        onPress: async () => {
          const res = await apiClient(ENDPOINTS.PRACTICE_TEAM_MEMBER_BY_ID(m._id), {
            method: 'DELETE',
          });
          if (res.success) {
            setNotice('Member suspended.');
            refresh();
          } else {
            setNotice(res.error?.message || 'Unable to remove member.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.wrap}>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <Card style={styles.formCard}>
        <Text style={styles.sectionTitle}>Accept Team Invitation</Text>
        <TextField label="Invitation Code" value={acceptToken} onChangeText={setAcceptToken} autoCapitalize="none" placeholder="Paste secure invitation code" />
        <Button label="Accept Invitation" variant="outline" size="sm" loading={busy} onPress={() => void handleAcceptInvite()} />
      </Card>

      {!canManageTeam ? (
        <Card><Text style={styles.meta}>Team management requires Business plan or higher.</Text></Card>
      ) : (
        <>
          <Card style={styles.formCard}>
            <Text style={styles.sectionTitle}>Invite Team Member</Text>
            <TextField label="Recipient Email *" value={inviteEmail} onChangeText={setInviteEmail} autoCapitalize="none" keyboardType="email-address" />
            <View style={styles.chipRow}>
              {(['MEMBER', 'ADMIN'] as const).map((r) => (
                <Pressable key={r} onPress={() => setInviteRole(r)} style={[styles.chip, inviteRole === r && styles.chipActive]}>
                  <Text style={[styles.chipText, inviteRole === r && styles.chipTextActive]}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <Button label="Send Invitation" size="sm" loading={busy} onPress={() => void handleInvite()} />
          </Card>

          <Text style={styles.sectionTitle}>Pending Invitations</Text>
          {(invitesQuery.data ?? []).length === 0 ? (
            <Text style={styles.meta}>No pending invitations.</Text>
          ) : (
            (invitesQuery.data ?? []).map((inv) => (
              <Card key={inv._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{inv.email}</Text>
                  <Badge label={inv.role} tone="warning" size="sm" />
                </View>
                <View style={styles.actionRow}>
                  <Button
                    label="Resend"
                    variant="outline"
                    size="sm"
                    onPress={async () => {
                      const res = await apiClient<{ inviteToken?: string }>(
                        ENDPOINTS.PRACTICE_TEAM_INVITATION_RESEND(inv._id),
                        { method: 'POST', body: JSON.stringify({}) }
                      );
                      if (res.success) {
                        setNotice('Invitation rotated and resent.');
                        refresh();
                      } else {
                        setNotice(res.error?.message || 'Unable to resend invitation.');
                      }
                    }}
                  />
                  <Button
                    label="Cancel Invitation"
                    variant="outline"
                    size="sm"
                    onPress={async () => {
                      const res = await apiClient(ENDPOINTS.PRACTICE_TEAM_INVITATION_BY_ID(inv._id), { method: 'DELETE' });
                      if (res.success) refresh();
                      else setNotice(res.error?.message || 'Unable to cancel invitation.');
                    }}
                  />
                </View>
              </Card>
            ))
          )}

          <Text style={styles.sectionTitle}>Team Members</Text>
          {(membersQuery.data ?? []).length === 0 ? (
            <EmptyState title="No team members yet" description="Invite colleagues to collaborate in your organization." />
          ) : (
            (membersQuery.data ?? []).map((m) => {
              const info = typeof m.userId === 'object' ? m.userId : undefined;
              return (
                <Card key={m._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{info?.fullName || info?.email || 'Member'}</Text>
                    <Badge label={`${m.role} · ${m.status}`} tone={m.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm" />
                  </View>
                  {m.role !== 'OWNER' && m.status === 'ACTIVE' ? (
                    <Button label="Suspend Access" variant="danger" size="sm" onPress={() => handleRemoveMember(m)} />
                  ) : null}
                </Card>
              );
            })
          )}
        </>
      )}
    </View>
  );
}

export function AcceptTeamInvitationCard({ onAccepted }: { onAccepted?: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [acceptToken, setAcceptToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleAcceptInvite = async () => {
    if (busy) return;
    if (acceptToken.trim().length < 20) {
      setNotice('Enter a valid invitation code.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_TEAM_INVITATION_ACCEPT, {
        method: 'POST',
        body: JSON.stringify({ token: acceptToken.trim() }),
      });
      if (!res.success) {
        setNotice(res.error?.message || 'Unable to accept invitation.');
        return;
      }
      setAcceptToken('');
      setNotice('Invitation accepted. Organization membership updated.');
      void queryClient.invalidateQueries({ queryKey: ['practice-team-members', user?.id] });
      void queryClient.invalidateQueries({ queryKey: ['practice-team-invitations', user?.id] });
      onAccepted?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={styles.formCard}>
      <Text style={styles.sectionTitle}>Accept Team Invitation</Text>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <TextField
        label="Invitation Code"
        value={acceptToken}
        onChangeText={setAcceptToken}
        autoCapitalize="none"
        placeholder="Paste secure invitation code"
      />
      <Button
        label="Accept Invitation"
        variant="outline"
        size="sm"
        loading={busy}
        onPress={() => void handleAcceptInvite()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  sectionTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.white, borderRadius: radii.lg },
  formCard: { gap: spacing.xs, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.lg },
  cardTitle: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  meta: { fontSize: 12, color: colors.slate.muted },
  notice: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
  chipRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.full, borderWidth: 1, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  actionRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
});
