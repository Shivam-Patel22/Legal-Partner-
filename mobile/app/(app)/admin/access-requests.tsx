import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  BackHandler,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  UserCheck,
  Check,
  X,
  ArrowLeft,
  Mail,
  Phone,
  Briefcase,
  AlertCircle,
  CheckSquare,
  Square,
  Shield,
} from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { Button } from '../../../src/components/common/Button';
import { TextField } from '../../../src/components/common/TextField';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { Skeleton } from '../../../src/components/common/Skeleton';
import { ErrorPanel } from '../../../src/components/common/ErrorPanel';
import { BottomSheet } from '../../../src/components/common/BottomSheet';
import { Toast } from '../../../src/components/common/Toast';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { useAuth } from '../../../src/auth/authContext';
import { colors, spacing, radii } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export interface AccessRequestItem {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  position: string;
  requestedRole?: string;
  currentFirm?: string;
  practiceArea?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt?: string;
  createdAt?: string;
}

export interface AccessRequestsPayload {
  requests: AccessRequestItem[];
  counts: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
}

const ROLES_CHOICES = [
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'RESEARCH_ANALYST',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
  'CANDIDATE',
  'COMPLIANCE_OFFICER',
];

export default function AccessRequestsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { actualRole } = useAuth();
  const isAdmin = actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Approval Modal State
  const [approveModalItem, setApproveModalItem] = useState<AccessRequestItem | null>(null);
  const [assignedRole, setAssignedRole] = useState('RECRUITER');
  const [approvalNote, setApprovalNote] = useState('');

  // Rejection Modal State
  const [rejectModalItem, setRejectModalItem] = useState<AccessRequestItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Position not currently hiring for this jurisdiction.');

  // Review Details & Selection State
  const [reviewModalItem, setReviewModalItem] = useState<AccessRequestItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [bulkRejectVisible, setBulkRejectVisible] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/more');
    }
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  // 1. Fetch Access Requests
  const {
    data,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery<AccessRequestsPayload>({
    queryKey: ['admin-access-requests', statusFilter],
    enabled: isAdmin,
    queryFn: async () => {
      const url = `${ENDPOINTS.ADMIN_ACCESS_REQUESTS}?status=${statusFilter}`;
      const res = await apiClient.get<AccessRequestsPayload>(url);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to load access requests');
      }
      return res.data;
    },
  });

  // 2. Approve Mutation
  const approveMutation = useMutation({
    mutationFn: async ({ id, role, note }: { id: string; role: string; note: string }) => {
      const res = await apiClient.post(ENDPOINTS.ADMIN_ACCESS_REQUEST_APPROVE(id), {
        role,
        note,
      });
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to approve request');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-access-requests'] });
      queryClient.invalidateQueries({ queryKey: ['workspace', 'dashboard'] });
      setApproveModalItem(null);
      setToastMessage('Access request approved. Account credentials activated.');
    },
    onError: (err: Error) => {
      setToastMessage(err.message);
    },
  });

  // 3. Reject Mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await apiClient.post(ENDPOINTS.ADMIN_ACCESS_REQUEST_REJECT(id), {
        reason,
      });
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to reject request');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-access-requests'] });
      queryClient.invalidateQueries({ queryKey: ['workspace', 'dashboard'] });
      setRejectModalItem(null);
      setToastMessage('Access request marked as rejected.');
    },
    onError: (err: Error) => {
      setToastMessage(err.message);
    },
  });

  const requests = data?.requests || [];
  const counts = data?.counts || { total: 0, pending: 0, approved: 0, rejected: 0 };

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      return (
        r.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.position.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [requests, searchQuery]);

  const pendingFiltered = useMemo(
    () => filteredRequests.filter((r) => r.status === 'PENDING'),
    [filteredRequests]
  );

  const allPendingSelected =
    pendingFiltered.length > 0 && pendingFiltered.every((r) => selectedIds.has(r._id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allPendingSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(pendingFiltered.map((r) => r._id)));
    }
  };

  const handleBulkApprove = async () => {
    const targets = pendingFiltered.filter((r) => selectedIds.has(r._id));
    if (targets.length === 0) return;
    setBulkProcessing(true);
    let succeeded = 0;
    let lastError = '';
    for (const item of targets) {
      const res = await apiClient.post(ENDPOINTS.ADMIN_ACCESS_REQUEST_APPROVE(item._id), {
        role: item.requestedRole || 'RECRUITER',
      });
      if (res.success) succeeded += 1;
      else lastError = res.error?.message || 'Approval failed';
    }
    setBulkProcessing(false);
    setSelectedIds(new Set());
    queryClient.invalidateQueries({ queryKey: ['admin-access-requests'] });
    queryClient.invalidateQueries({ queryKey: ['workspace', 'dashboard'] });
    setToastMessage(
      succeeded > 0
        ? `Approved ${succeeded} access request(s).`
        : lastError || 'Failed to approve selected requests.'
    );
  };

  const handleBulkReject = async () => {
    const targets = pendingFiltered.filter((r) => selectedIds.has(r._id));
    if (targets.length === 0 || rejectionReason.trim().length < 10) {
      setToastMessage('Rejection reason must be at least 10 characters.');
      return;
    }
    setBulkProcessing(true);
    let succeeded = 0;
    let lastError = '';
    for (const item of targets) {
      const res = await apiClient.post(ENDPOINTS.ADMIN_ACCESS_REQUEST_REJECT(item._id), {
        reason: rejectionReason.trim(),
      });
      if (res.success) succeeded += 1;
      else lastError = res.error?.message || 'Rejection failed';
    }
    setBulkProcessing(false);
    setBulkRejectVisible(false);
    setSelectedIds(new Set());
    queryClient.invalidateQueries({ queryKey: ['admin-access-requests'] });
    queryClient.invalidateQueries({ queryKey: ['workspace', 'dashboard'] });
    setToastMessage(
      succeeded > 0
        ? `Rejected ${succeeded} access request(s).`
        : lastError || 'Failed to reject selected requests.'
    );
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable
            style={styles.backBtn}
            onPress={handleBack}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <ArrowLeft size={20} color={colors.navy.primary} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.pageTitle}>Access Requests</Text>
            <Text style={styles.pageSubtitle}>
              {counts.pending} pending corporate onboarding applicants
            </Text>
          </View>
          </View>

        {/* Search */}
        <TextField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Filter by applicant name, email, or role..."
          containerStyle={styles.searchField}
        />

        {/* Filter Chips */}
        <View style={styles.filterChipRow}>
          {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((s) => {
            const isSelected = statusFilter === s;
            const count =
              s === 'PENDING'
                ? counts.pending
                : s === 'APPROVED'
                ? counts.approved
                : s === 'REJECTED'
                ? counts.rejected
                : counts.total;

            return (
              <Pressable
                key={s}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => {
                  setStatusFilter(s);
                  setSelectedIds(new Set());
                }}
                accessibilityRole="button"
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {s} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Bulk Selection Bar */}
        {isAdmin && pendingFiltered.length > 0 && (
          <View style={styles.bulkBar}>
            <Pressable
              onPress={toggleSelectAll}
              style={styles.selectAllBtn}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: allPendingSelected }}
            >
              {allPendingSelected ? (
                <CheckSquare size={16} color={colors.navy.primary} />
              ) : (
                <Square size={16} color={colors.slate.muted} />
              )}
              <Text style={styles.selectAllText}>
                {allPendingSelected ? 'Deselect All' : `Select All (${pendingFiltered.length})`}
              </Text>
            </Pressable>

            {selectedIds.size > 0 && (
              <View style={styles.bulkActions}>
                <Button
                  label={`Approve (${selectedIds.size})`}
                  variant="primary"
                  size="sm"
                  loading={bulkProcessing}
                  disabled={bulkProcessing}
                  onPress={handleBulkApprove}
                />
                <Button
                  label={`Reject (${selectedIds.size})`}
                  variant="outline"
                  size="sm"
                  disabled={bulkProcessing}
                  onPress={() => {
                    setRejectionReason('Position not currently hiring for this jurisdiction.');
                    setBulkRejectVisible(true);
                  }}
                  style={styles.rejectBtn}
                />
              </View>
            )}
          </View>
        )}
      </View>

      {/* Main Content */}
      {!isAdmin ? (
        <ErrorPanel
          title="Access Denied"
          message="Administrator privileges are required to manage access requests."
          onRetry={handleBack}
        />
      ) : isLoading && !requests.length ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          </View>
      ) : error && !requests.length ? (
        <ErrorPanel
          title="Access Requests Unavailable"
          message={error.message}
          onRetry={refetch}
        />
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={<UserCheck size={36} color={colors.navy.primary} />}
          title="No Access Requests"
          description={`There are no ${statusFilter.toLowerCase()} corporate lateral onboarding requests.`}
        />
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.navy.primary}
            />
          }
          renderItem={({ item }) => {
            const isPending = item.status === 'PENDING';
            const isSelected = selectedIds.has(item._id);
            const dateStr = item.submittedAt || item.createdAt;
            const formattedDate = dateStr
              ? new Date(dateStr).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Recently';

            return (
              <Card style={[styles.requestCard, isSelected && styles.requestCardSelected]}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.applicantInfo}>
                    {isPending && (
                      <Pressable
                        onPress={() => toggleSelect(item._id)}
                        hitSlop={8}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isSelected }}
                        accessibilityLabel={`Select ${item.fullName}`}
                      >
                        {isSelected ? (
                          <CheckSquare size={18} color={colors.navy.primary} />
                        ) : (
                          <Square size={18} color={colors.slate.muted} />
                        )}
                      </Pressable>
                    )}
                    <Text style={styles.applicantName}>{item.fullName}</Text>
                    <Badge
                      label={item.status}
                      variant={
                        item.status === 'APPROVED'
                          ? 'success'
                          : item.status === 'REJECTED'
                          ? 'error'
                          : 'warning'
                      }
                      size="sm"
                    />
                  </View>
                  <Text style={styles.submittedDate}>{formattedDate}</Text>
                </View>

                {/* Details */}
                <View style={styles.metaCol}>
                  <View style={styles.metaRow}>
                    <Mail size={14} color={colors.slate.muted} />
                    <Text style={styles.metaText}>{item.email}</Text>
                  </View>
                  {item.phone && (
                    <View style={styles.metaRow}>
                      <Phone size={14} color={colors.slate.muted} />
                      <Text style={styles.metaText}>{item.phone}</Text>
                    </View>
                  )}
                  <View style={styles.metaRow}>
                    <Briefcase size={14} color={colors.slate.muted} />
                    <Text style={styles.metaText}>
                      Position: {item.position} {item.currentFirm ? `at ${item.currentFirm}` : ''}
                    </Text>
                  </View>
                  {item.requestedRole && (
                    <View style={styles.metaRow}>
                      <Shield size={14} color={colors.slate.muted} />
                      <Text style={styles.metaText}>Requested Role: {item.requestedRole}</Text>
                    </View>
                  )}
                </View>

                {item.rejectionReason && (
                  <View style={styles.rejectionBox}>
                    <AlertCircle size={14} color={colors.semantic.error} />
                    <Text style={styles.rejectionText}>Reason: {item.rejectionReason}</Text>
                  </View>
                )}

                {/* Actions for Pending Requests */}
                {isPending && (
                  <View style={styles.actionButtonsRow}>
                    <Button
                      label="Review"
                      variant="outline"
                      size="sm"
                      onPress={() => setReviewModalItem(item)}
                      style={styles.actionBtn}
                    />
                    <Button
                      label="Approve"
                      variant="primary"
                      size="sm"
                      icon={<Check size={14} color={colors.white} />}
                      onPress={() => {
                        setApproveModalItem(item);
                        setAssignedRole(item.requestedRole || 'RECRUITER');
                        setApprovalNote('');
                      }}
                      style={styles.actionBtn}
                    />
                    <Button
                      label="Reject"
                      variant="outline"
                      size="sm"
                      icon={<X size={14} color={colors.semantic.error} />}
                      onPress={() => {
                        setRejectModalItem(item);
                        setRejectionReason('Position not currently hiring for this jurisdiction.');
                      }}
                      style={[styles.actionBtn, styles.rejectBtn]}
                    />
          </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {/* Approve Modal */}
      <BottomSheet
        visible={Boolean(approveModalItem)}
        onClose={() => setApproveModalItem(null)}
        title="Approve Access & Assign Role"
      >
        <View>
          <Text style={styles.modalSub}>
            Authorizing access for {approveModalItem?.fullName} ({approveModalItem?.email}).
          </Text>

          <Text style={styles.rolePickerLabel}>Select Authorized Platform Role:</Text>
          <View style={styles.roleChipsGrid}>
            {ROLES_CHOICES.map((r) => {
              const isSelected = assignedRole === r;
              return (
                <Pressable
                  key={r}
                  style={[styles.roleChip, isSelected && styles.roleChipSelected]}
                  onPress={() => setAssignedRole(r)}
                  accessibilityRole="button"
                >
                  <Text style={[styles.roleChipText, isSelected && styles.roleChipTextSelected]}>
                    {r.replace(/_/g, ' ')}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextField
            label="Internal Approval Note"
            value={approvalNote}
            onChangeText={setApprovalNote}
            placeholder="e.g. SRA background vetting cleared, approved by Admin."
            multiline
            numberOfLines={2}
            containerStyle={{ marginTop: spacing.md }}
          />

          <Button
            label="Confirm & Activate Account"
            variant="primary"
            loading={approveMutation.isPending}
            disabled={approveMutation.isPending}
            onPress={() => {
              if (approveModalItem) {
                approveMutation.mutate({
                  id: approveModalItem._id,
                  role: assignedRole,
                  note: approvalNote,
                });
              }
            }}
            style={styles.modalSubmitBtn}
          />
          </View>
      </BottomSheet>

      {/* Reject Modal */}
      <BottomSheet
        visible={Boolean(rejectModalItem)}
        onClose={() => setRejectModalItem(null)}
        title="Reject Access Request"
      >
        <View>
          <Text style={styles.modalSub}>
            Declining access request for {rejectModalItem?.fullName}.
          </Text>

          <TextField
            label="Rejection Reason *"
            value={rejectionReason}
            onChangeText={setRejectionReason}
            placeholder="Explain why the request is declined..."
            multiline
            numberOfLines={3}
          />

          <Button
            label="Confirm Rejection"
            variant="danger"
            loading={rejectMutation.isPending}
            disabled={rejectMutation.isPending || !rejectionReason.trim()}
            onPress={() => {
              if (rejectModalItem) {
                rejectMutation.mutate({
                  id: rejectModalItem._id,
                  reason: rejectionReason,
                });
              }
            }}
            style={styles.modalSubmitBtn}
          />
          </View>
      </BottomSheet>

      {/* Review Details Modal */}
      <BottomSheet
        visible={Boolean(reviewModalItem)}
        onClose={() => setReviewModalItem(null)}
        title="Review Access Request"
      >
        {reviewModalItem && (
          <View>
            <View style={styles.metaCol}>
              <Text style={styles.applicantName}>{reviewModalItem.fullName}</Text>
              <Text style={styles.metaText}>Email: {reviewModalItem.email}</Text>
              {reviewModalItem.phone ? (
                <Text style={styles.metaText}>Phone: {reviewModalItem.phone}</Text>
              ) : null}
              <Text style={styles.metaText}>Position: {reviewModalItem.position}</Text>
              {reviewModalItem.requestedRole ? (
                <Text style={styles.metaText}>Requested Role: {reviewModalItem.requestedRole}</Text>
              ) : null}
              {reviewModalItem.currentFirm ? (
                <Text style={styles.metaText}>Organization: {reviewModalItem.currentFirm}</Text>
              ) : null}
              <Text style={styles.metaText}>Status: {reviewModalItem.status}</Text>
            </View>
            {reviewModalItem.status === 'PENDING' && (
              <View style={styles.actionButtonsRow}>
                <Button
                  label="Approve"
                  variant="primary"
                  size="sm"
                  onPress={() => {
                    const target = reviewModalItem;
                    setReviewModalItem(null);
                    setApproveModalItem(target);
                    setAssignedRole(target.requestedRole || 'RECRUITER');
                    setApprovalNote('');
                  }}
                  style={styles.actionBtn}
                />
                <Button
                  label="Reject"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    const target = reviewModalItem;
                    setReviewModalItem(null);
                    setRejectModalItem(target);
                    setRejectionReason('Position not currently hiring for this jurisdiction.');
                  }}
                  style={[styles.actionBtn, styles.rejectBtn]}
                />
              </View>
            )}
          </View>
        )}
      </BottomSheet>

      {/* Bulk Reject Modal */}
      <BottomSheet
        visible={bulkRejectVisible}
        onClose={() => setBulkRejectVisible(false)}
        title={`Reject ${selectedIds.size} Selected Request(s)`}
      >
        <View>
          <TextField
            label="Rejection Reason *"
            value={rejectionReason}
            onChangeText={setRejectionReason}
            placeholder="Explain why the requests are declined..."
            multiline
            numberOfLines={3}
          />
          <Button
            label="Confirm Bulk Rejection"
            variant="danger"
            loading={bulkProcessing}
            disabled={bulkProcessing || rejectionReason.trim().length < 10}
            onPress={handleBulkReject}
            style={styles.modalSubmitBtn}
          />
        </View>
      </BottomSheet>

      {Boolean(toastMessage) && (
        <Toast
          message={toastMessage || ''}
          visible={Boolean(toastMessage)}
          onDismiss={() => setToastMessage(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
  },
  header: {
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  backBtn: {
    padding: spacing.xs,
  },
  headerTitleCol: {
    flex: 1,
  },
  pageTitle: {
    ...typography.h2,
    color: colors.navy.primary,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  searchField: {
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  filterChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  chipSelected: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  chipText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  chipTextSelected: {
    color: colors.white,
  },
  loadingArea: {
    padding: spacing.base,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  requestCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  requestCardSelected: {
    borderColor: colors.navy.primary,
    borderWidth: 1.5,
  },
  bulkBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  selectAllText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  bulkActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  applicantInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    marginRight: spacing.xs,
  },
  applicantName: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    flexShrink: 1,
  },
  submittedDate: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  metaCol: {
    gap: 4,
    marginVertical: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    ...typography.bodySmall,
    color: colors.slate.body,
    flex: 1,
  },
  rejectionBox: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.semantic.errorBg,
    borderRadius: radii.sm,
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  rejectionText: {
    ...typography.caption,
    color: colors.semantic.error,
    flex: 1,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  actionBtn: {
    flex: 1,
  },
  rejectBtn: {
    borderColor: colors.semantic.error,
  },
  modalScroll: {
    maxHeight: 460,
  },
  modalSub: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.md,
  },
  rolePickerLabel: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginBottom: spacing.xs,
  },
  roleChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  roleChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  roleChipSelected: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  roleChipText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  roleChipTextSelected: {
    color: colors.white,
  },
  modalSubmitBtn: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
