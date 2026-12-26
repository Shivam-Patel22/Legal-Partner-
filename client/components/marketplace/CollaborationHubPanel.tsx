'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, CheckCircle2, FileText, Lock, Activity } from 'lucide-react';
import { apiClient, API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface WorkspaceRow {
  _id: string;
  workspaceCode: string;
  name: string;
  businessName: string;
  objective: string;
  status: string;
  myMembership?: { _id: string; invitationStatus: string; responsibility: string } | null;
}

interface WorkspaceDetail {
  workspace: WorkspaceRow;
  isOwner: boolean;
  members: Array<{
    _id: string;
    userId: string;
    professionalName: string;
    professionalClassification: string;
    responsibility: string;
    invitationStatus: string;
  }>;
  tasks: Array<{
    _id: string;
    title: string;
    assignedName?: string;
    priority: string;
    status: string;
    dueDate?: string;
  }>;
  documents: Array<{
    _id: string;
    title: string;
    documentId: { _id: string; fileName: string };
    allowedMemberUserIds: string[];
  }>;
  activities: Array<{ _id: string; actorName: string; summary: string; createdAt: string }>;
  progress: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionPercent: number;
  };
}

export function CollaborationHubPanel({ role }: { role: 'CUSTOMER' | 'PROVIDER' }) {
  const [workspaces, setWorkspaces] = useState<WorkspaceRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<WorkspaceDetail | null>(null);
  const [companies, setCompanies] = useState<Array<{ _id: string; name: string }>>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsBiz, setWsBiz] = useState('');
  const [wsObj, setWsObj] = useState('');
  const [wsDesc, setWsDesc] = useState('');

  const [invCompanyId, setInvCompanyId] = useState('');
  const [invResp, setInvResp] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [allowedDocUsers, setAllowedDocUsers] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadList = useCallback(async () => {
    const res = await apiClient<WorkspaceRow[]>('/collaboration/workspaces');
    if (res.success && Array.isArray(res.data)) setWorkspaces(res.data);
    if (role === 'CUSTOMER') {
      const cRes = await apiClient<Array<{ _id: string; name: string }>>('/companies?limit=50');
      if (cRes.success && Array.isArray(cRes.data)) setCompanies(cRes.data);
    }
  }, [role]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const loadDetail = async (id: string) => {
    setSelectedId(id);
    const res = await apiClient<WorkspaceDetail>(`/collaboration/workspaces/${id}`);
    if (res.success && res.data) setDetail(res.data);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await apiClient<WorkspaceRow>('/collaboration/workspaces', {
      method: 'POST',
      body: JSON.stringify({
        name: wsName.trim(),
        businessName: wsBiz.trim(),
        objective: wsObj.trim(),
        description: wsDesc.trim(),
      }),
    });
    if (res.success && res.data) {
      setShowCreate(false);
      setWsName('');
      setWsBiz('');
      setWsObj('');
      setWsDesc('');
      setFeedback('Legal Team workspace created.');
      await loadList();
      await loadDetail(res.data._id);
    } else {
      setError(res.error?.message || 'Unable to create workspace.');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !invCompanyId) return;
    const res = await apiClient(`/collaboration/workspaces/${selectedId}/invitations`, {
      method: 'POST',
      body: JSON.stringify({ companyId: invCompanyId, responsibility: invResp.trim() }),
    });
    if (res.success) {
      setInvResp('');
      setFeedback('Invitation sent to verified professional.');
      await loadDetail(selectedId);
    } else {
      setError(res.error?.message || 'Unable to send invitation.');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    const res = await apiClient(`/collaboration/workspaces/${selectedId}/tasks`, {
      method: 'POST',
      body: JSON.stringify({
        title: taskTitle.trim(),
        assignedUserId: taskAssignee || undefined,
      }),
    });
    if (res.success) {
      setTaskTitle('');
      await loadDetail(selectedId);
    }
  };

  const handleShareDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const up = await apiClient<{ _id: string }>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: file.name,
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          contentBase64: String(reader.result || ''),
          visibility: 'PRIVATE',
        }),
      });
      if (up.success && up.data) {
        await apiClient(`/collaboration/workspaces/${selectedId}/documents`, {
          method: 'POST',
          body: JSON.stringify({
            documentId: up.data._id,
            title: file.name,
            allowedMemberUserIds: allowedDocUsers,
          }),
        });
        setFeedback('Document shared with selected team members.');
        await loadDetail(selectedId);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold flex items-center gap-2">
            <Users className="w-4 h-4 text-[#4F9692]" /> Build Your Legal Team — Collaboration Hub
          </h3>
          <p className="text-xs text-[var(--lp-muted)]">
            Coordinate multiple independently engaged professionals with per-document confidentiality.
          </p>
        </div>
        {role === 'CUSTOMER' && (
          <Button variant="primary" onClick={() => setShowCreate((p) => !p)} icon={<Plus className="w-3.5 h-3.5" />}>
            New Team Workspace
          </Button>
        )}
      </div>

      {feedback && <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-800">{feedback}</div>}
      {error && <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800">{error}</div>}

      {role === 'CUSTOMER' && showCreate && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input required value={wsName} onChange={(e) => setWsName(e.target.value)} placeholder="Workspace Name (e.g., Series A Readiness)" className="lp-input" />
            <input required value={wsBiz} onChange={(e) => setWsBiz(e.target.value)} placeholder="Business / Project Name" className="lp-input" />
            <input required value={wsObj} onChange={(e) => setWsObj(e.target.value)} placeholder="Primary Objective" className="md:col-span-2 lp-input" />
            <textarea required rows={2} value={wsDesc} onChange={(e) => setWsDesc(e.target.value)} placeholder="Project description..." className="md:col-span-2 lp-input" />
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Create Workspace</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2.5">
          <p className="text-xs font-bold uppercase text-[var(--lp-muted)]">Workspaces ({workspaces.length})</p>
          {workspaces.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No workspaces yet.</p>
          ) : (
            workspaces.map((ws) => (
              <div key={ws._id} className="space-y-2">
                <button
                  type="button"
                  onClick={() => loadDetail(ws._id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                    selectedId === ws._id ? 'border-[#4F9692] bg-[#4F9692]/5' : 'border-[var(--lp-border)]'
                  }`}
                >
                  <span className="font-mono text-[#4F9692]">{ws.workspaceCode}</span>
                  <p className="font-bold text-sm mt-0.5">{ws.name}</p>
                  <p className="text-[var(--lp-muted)]">{ws.businessName}</p>
                </button>
                {ws.myMembership?.invitationStatus === 'INVITED' && (
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      onClick={async () => {
                        await apiClient(`/collaboration/workspaces/${ws._id}/invitations/${ws.myMembership!._id}/respond`, {
                          method: 'POST',
                          body: JSON.stringify({ decision: 'ACCEPTED' }),
                        });
                        await loadList();
                        await loadDetail(ws._id);
                      }}
                    >
                      Accept Invite
                    </Button>
                    <Button
                      variant="outline"
                      onClick={async () => {
                        await apiClient(`/collaboration/workspaces/${ws._id}/invitations/${ws.myMembership!._id}/respond`, {
                          method: 'POST',
                          body: JSON.stringify({ decision: 'DECLINED' }),
                        });
                        await loadList();
                      }}
                    >
                      Decline
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </Card>

        <div className="lg:col-span-2 space-y-4">
          {!detail ? (
            <Card className="p-6 text-xs text-[var(--lp-muted)]">
              Select a workspace to manage participating professionals, tasks, progress, and confidential documents.
            </Card>
          ) : (
            <>
              <Card className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-[#4F9692]">{detail.workspace.workspaceCode}</span>
                    <h4 className="text-lg font-bold">{detail.workspace.name}</h4>
                  </div>
                  <StatusBadge tone="accent">{detail.progress.completionPercent}% Complete</StatusBadge>
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div className="p-2 rounded-lg border border-[var(--lp-border)]">Total: <strong>{detail.progress.totalTasks}</strong></div>
                  <div className="p-2 rounded-lg border border-[var(--lp-border)]">Done: <strong>{detail.progress.completedTasks}</strong></div>
                  <div className="p-2 rounded-lg border border-[var(--lp-border)]">Active: <strong>{detail.progress.inProgressTasks}</strong></div>
                  <div className="p-2 rounded-lg border border-[var(--lp-border)]">Pending: <strong>{detail.progress.pendingTasks}</strong></div>
                </div>
              </Card>

              <Card className="p-5 space-y-3 text-xs">
                <h5 className="font-bold text-sm">Team Professionals ({detail.members.length})</h5>
                {detail.isOwner && (
                  <form onSubmit={handleInvite} className="flex flex-wrap gap-2">
                    <select required value={invCompanyId} onChange={(e) => setInvCompanyId(e.target.value)} className="lp-input flex-1 min-w-[160px]">
                      <option value="">Invite verified firm...</option>
                      {companies.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                    <input required value={invResp} onChange={(e) => setInvResp(e.target.value)} placeholder="Responsibility (e.g., GST)" className="lp-input flex-1 min-w-[160px]" />
                    <Button type="submit" variant="primary">Invite</Button>
                  </form>
                )}
                {detail.members.map((m) => (
                  <div key={m._id} className="p-2.5 rounded-lg border border-[var(--lp-border)] flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-bold">{m.professionalName}</span> · <span className="text-[var(--lp-muted)]">{m.responsibility}</span>
                    </div>
                    <StatusBadge tone={m.invitationStatus === 'ACCEPTED' ? 'accent' : 'neutral'}>{m.invitationStatus}</StatusBadge>
                  </div>
                ))}
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4 space-y-3 text-xs">
                  <h5 className="font-bold text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#4F9692]" /> Tasks
                  </h5>
                  <form onSubmit={handleCreateTask} className="space-y-2">
                    <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="New task title..." className="lp-input" />
                    <div className="flex gap-2">
                      <select value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)} className="lp-input flex-1">
                        <option value="">Unassigned</option>
                        {detail.members
                          .filter((m) => m.invitationStatus === 'ACCEPTED')
                          .map((m) => (
                            <option key={m.userId} value={m.userId}>{m.professionalName}</option>
                          ))}
                      </select>
                      <Button type="submit" variant="primary">Add</Button>
                    </div>
                  </form>
                  {detail.tasks.map((t) => (
                    <div key={t._id} className="p-2.5 rounded-lg border border-[var(--lp-border)] flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{t.title}</p>
                        <p className="text-[var(--lp-muted)]">{t.assignedName || 'Unassigned'}</p>
                      </div>
                      <select
                        value={t.status}
                        onChange={async (e) => {
                          await apiClient(`/collaboration/workspaces/${detail.workspace._id}/tasks/${t._id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          await loadDetail(detail.workspace._id);
                        }}
                        className="lp-input max-w-[130px] !py-1"
                      >
                        <option value="NOT_STARTED">Not Started</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="UNDER_REVIEW">Under Review</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    </div>
                  ))}
                </Card>

                <Card className="p-4 space-y-3 text-xs">
                  <h5 className="font-bold text-sm flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-[#4F9692]" /> Permissioned Documents
                  </h5>
                  {detail.isOwner && (
                    <div className="space-y-2 p-2.5 rounded-lg border border-[var(--lp-border)]">
                      <p className="font-semibold">Permit members before upload:</p>
                      <div className="flex flex-wrap gap-2">
                        {detail.members
                          .filter((m) => m.invitationStatus === 'ACCEPTED')
                          .map((m) => (
                            <label key={m.userId} className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={allowedDocUsers.includes(m.userId)}
                                onChange={(e) =>
                                  setAllowedDocUsers((prev) =>
                                    e.target.checked ? [...prev, m.userId] : prev.filter((id) => id !== m.userId)
                                  )
                                }
                              />
                              {m.professionalName}
                            </label>
                          ))}
                      </div>
                      <input type="file" onChange={handleShareDoc} className="block w-full text-xs" />
                    </div>
                  )}
                  {detail.documents.map((d) => (
                    <div key={d._id} className="p-2.5 rounded-lg border border-[var(--lp-border)] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 truncate">
                        <FileText className="w-3.5 h-3.5 text-[#4F9692]" /> {d.title}
                      </span>
                      <a
                        href={`${API_BASE_URL}/documents/${d.documentId._id}/download`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#4F9692] hover:underline"
                      >
                        Download
                      </a>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[var(--lp-border)]">
                    <p className="font-bold flex items-center gap-1 mb-1">
                      <Activity className="w-3.5 h-3.5 text-[#4F9692]" /> Recent Activity
                    </p>
                    {detail.activities.slice(0, 5).map((a) => (
                      <p key={a._id} className="text-[11px] text-[var(--lp-muted)]">
                        <strong>{a.actorName}:</strong> {a.summary}
                      </p>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
