'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PasswordStrengthChecklist } from '@/components/ui/PasswordStrengthChecklist';

interface Props {
  initialName: string;
  email?: string;
  onNameUpdated?: (newName: string) => void;
  showToast?: (type: 'success' | 'error', text: string) => void;
}

export function AccountProfileSettings({ initialName, email, onNameUpdated, showToast }: Props) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  useEffect(() => {
    setFullName(initialName);
  }, [initialName]);
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingName) return;
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setNameMsg({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    setSavingName(true);
    setNameMsg(null);
    try {
      const res = await apiClient<{ user: { id: string; email: string; role: string; fullName: string } }>(
        '/auth/profile',
        { method: 'PATCH', body: JSON.stringify({ fullName: trimmed }) }
      );
      if (!res.success || !res.data?.user) {
        const msg = res.error?.message || 'Failed to update name.';
        setNameMsg({ type: 'error', text: msg });
        showToast?.('error', msg);
        return;
      }
      try {
        const stored = JSON.parse(localStorage.getItem('lp_user') || '{}');
        localStorage.setItem('lp_user', JSON.stringify({ ...stored, fullName: res.data.user.fullName }));
      } catch {
        // Ignore storage parse issue
      }
      setFullName(res.data.user.fullName);
      onNameUpdated?.(res.data.user.fullName);
      setNameMsg({ type: 'success', text: 'Profile name updated successfully.' });
      showToast?.('success', 'Profile name updated successfully.');
    } catch {
      setNameMsg({ type: 'error', text: 'Unable to update name. Please try again.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPwd) return;
    setPwdMsg(null);
    if (!currentPassword) {
      setPwdMsg({ type: 'error', text: 'Current password is required.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (currentPassword === newPassword) {
      setPwdMsg({ type: 'error', text: 'New password must be different from your current password.' });
      return;
    }
    setSavingPwd(true);
    try {
      const res = await apiClient<{ message: string; sessionRevoked?: boolean }>(
        '/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
        }
      );
      if (!res.success) {
        const msg = res.error?.message || 'Failed to update password.';
        setPwdMsg({ type: 'error', text: msg });
        showToast?.('error', msg);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      localStorage.removeItem('lp_token');
      localStorage.removeItem('lp_user');
      const okMsg = 'Password updated! Redirecting to sign in...';
      setPwdMsg({ type: 'success', text: okMsg });
      showToast?.('success', okMsg);
      setTimeout(() => router.push('/auth/login?reason=session_expired'), 1200);
    } catch {
      setPwdMsg({ type: 'error', text: 'Unable to update password. Please try again.' });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
        <div>
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Account Profile</h2>
          {email && <p className="text-xs text-[var(--lp-muted)]">{email}</p>}
        </div>
        {nameMsg && (
          <p className={`text-xs font-semibold ${nameMsg.type === 'error' ? 'text-red-600' : 'text-[var(--lp-accent)]'}`}>
            {nameMsg.text}
          </p>
        )}
        <form onSubmit={handleSaveName} className="space-y-3">
          <div>
            <label className="lp-label" htmlFor="account-full-name">Full Name</label>
            <input
              id="account-full-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="lp-input"
            />
          </div>
          <Button type="submit" variant="primary" loading={savingName} disabled={savingName}>
            Save Name
          </Button>
        </form>
      </Card>

      <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
        <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Change Password</h2>
        {pwdMsg && (
          <p className={`text-xs font-semibold ${pwdMsg.type === 'error' ? 'text-red-600' : 'text-[var(--lp-accent)]'}`}>
            {pwdMsg.text}
          </p>
        )}
        <form onSubmit={handleChangePassword} className="space-y-3">
          <div>
            <label className="lp-label" htmlFor="current-password">Current Password</label>
            <div className="relative">
              <input
                id="current-password"
                type={showPwd ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="lp-input pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide passwords' : 'Show passwords'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="lp-label" htmlFor="new-password">New Password</label>
            <input
              id="new-password"
              type={showPwd ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="lp-input"
            />
          </div>
          <div>
            <label className="lp-label" htmlFor="confirm-new-password">Confirm New Password</label>
            <input
              id="confirm-new-password"
              type={showPwd ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="lp-input"
            />
          </div>
          <PasswordStrengthChecklist
            password={newPassword}
            confirmPassword={confirmPassword}
            visible={newPassword.length > 0 || confirmPassword.length > 0}
            minLength={10}
          />
          <Button type="submit" variant="primary" loading={savingPwd} disabled={savingPwd}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}
