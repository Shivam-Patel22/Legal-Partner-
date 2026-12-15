'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import { PasswordStrengthChecklist, evaluatePassword } from '@/components/ui/PasswordStrengthChecklist';

interface UserSession {
  id?: string;
  email?: string;
  fullName?: string;
  role?: string;
  firmName?: string;
}

interface AccountReviewItem {
  id: string;
  email: string;
  fullName: string;
  role: string;
  privilegeTier: string;
  mfaEnabled: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AccessReviewData {
  accounts: AccountReviewItem[];
  totalAccounts: number;
  privilegedAccounts: number;
  mfaEnforcedRate: number;
  reviewedAt: string;
  standard: string;
}

interface ComplianceSettings {
  COMPLIANCE_RETENTION_DAYS: number;
  SRA_AUDIT_AUTO_VERIFY: boolean;
  STRICT_PORTABILITY_VERIFICATION: boolean;
  ETHICAL_WALL_AUTO_NOTIFICATION: boolean;
  DPDP_72H_BREACH_ALERT_RECIPIENT: string;
  MANDATE_COMPLIANCE_OVERSIGHT: boolean;
}

interface UserPreferences {
  emailAlerts?: boolean;
  complianceDigest?: boolean;
  conflictNotification?: boolean;
  securityAlerts?: boolean;
}

interface SettingsAccessViewProps {
  user: UserSession | null;
  actualRole: string;
  activeRole: string;
  roleName: string;
  roleDescription: string;
  onEmailUpdated?: (newEmail: string, token?: string) => void;
}

export function SettingsAccessView({
  user,
  actualRole,
  activeRole,
  roleName,
  roleDescription,
  onEmailUpdated,
}: SettingsAccessViewProps) {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [accessReview, setAccessReview] = useState<AccessReviewData | null>(null);
  const [complianceSettings, setComplianceSettings] = useState<ComplianceSettings | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    emailAlerts: true,
    complianceDigest: true,
    conflictNotification: true,
    securityAlerts: true,
  });

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSuccess, setPrefsSuccess] = useState<string | null>(null);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Change Email state
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isComplianceOrAdmin = ['COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(actualRole);

  const fetchData = useCallback(async () => {
    try {
      // 1. Fetch permissions
      const permRes = await apiClient<{ permissions: string[] }>('/auth/permissions');
      if (permRes.success && permRes.data) {
        setPermissions(permRes.data.permissions || []);
      }

      // 2. Fetch user preferences
      const prefRes = await apiClient<{ preferences: UserPreferences }>('/auth/preferences');
      if (prefRes.success && prefRes.data?.preferences) {
        setPreferences(prefRes.data.preferences);
      }

      // 3. If compliance or admin, fetch access review & compliance settings
      if (isComplianceOrAdmin) {
        const [reviewRes, settingsRes] = await Promise.all([
          apiClient<AccessReviewData>('/compliance/access-review'),
          apiClient<{ settings: ComplianceSettings }>('/settings/compliance'),
        ]);

        if (reviewRes.success && reviewRes.data) {
          setAccessReview(reviewRes.data);
        }
        if (settingsRes.success && settingsRes.data) {
          setComplianceSettings(settingsRes.data.settings);
        }
      }
    } catch {
      // Fallback
    }
  }, [isComplianceOrAdmin]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complianceSettings) return;

    try {
      setSavingSettings(true);
      setSettingsSuccess(null);
      const res = await apiClient.put('/settings/compliance', complianceSettings);
      if (res.success) {
        setSettingsSuccess('Compliance parameters successfully committed to governance register.');
        setTimeout(() => setSettingsSuccess(null), 4000);
      }
    } catch {
      alert('Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSavePreferences = async (newPrefs: UserPreferences) => {
    try {
      setSavingPrefs(true);
      setPrefsSuccess(null);
      setPreferences(newPrefs);
      const res = await apiClient.put('/auth/preferences', { preferences: newPrefs });
      if (res.success) {
        setPrefsSuccess('Preferences updated.');
        setTimeout(() => setPrefsSuccess(null), 3000);
      }
    } catch {
      // Handled
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'All password fields are required.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    const pwdEval = evaluatePassword(newPassword, 10);
    if (!pwdEval.allMet || pwdEval.isCommonWeak) {
      setPasswordFeedback({
        type: 'error',
        text: 'Please satisfy all password requirements and avoid common patterns.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiClient.post<{ message: string }>('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (res.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPasswordFeedback({
          type: 'success',
          text: res.data?.message || 'Password updated successfully.',
        });
      } else {
        setPasswordFeedback({
          type: 'error',
          text: res.error?.message || 'Failed to update password.',
        });
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailFeedback(null);
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!emailPassword) {
      setEmailFeedback({ type: 'error', text: 'Current password is required to verify your identity.' });
      return;
    }

    setSavingEmail(true);
    try {
      const res = await apiClient.post<{
        pendingEmail: string;
        devVerificationCode?: string;
      }>('/auth/request-email-change', {
        newEmail: trimmed,
        currentPassword: emailPassword,
      });
      if (res.success && res.data) {
        setPendingEmail(res.data.pendingEmail);
        setDevOtpHint(res.data.devVerificationCode || null);
        setEmailOtp('');
        setEmailFeedback({
          type: 'success',
          text: `Verification OTP generated for ${res.data.pendingEmail}.`,
        });
      } else {
        setEmailFeedback({
          type: 'error',
          text: res.error?.message || 'Failed to initiate email change.',
        });
      }
    } finally {
      setSavingEmail(false);
    }
  };

  const handleConfirmEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailFeedback(null);
    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setEmailFeedback({ type: 'error', text: 'Enter the 6-digit verification code.' });
      return;
    }

    setSavingEmail(true);
    try {
      const res = await apiClient.post<{ user: UserSession; token?: string }>(
        '/auth/confirm-email-change',
        { code: emailOtp.trim() }
      );
      if (res.success && res.data?.user?.email) {
        onEmailUpdated?.(res.data.user.email, res.data.token);
        setNewEmail('');
        setEmailPassword('');
        setEmailOtp('');
        setPendingEmail(null);
        setDevOtpHint(null);
        setEmailFeedback({
          type: 'success',
          text: `Registered email updated to ${res.data.user.email}.`,
        });
      } else {
        setEmailFeedback({
          type: 'error',
          text: res.error?.message || 'Failed to verify email change.',
        });
      }
    } finally {
      setSavingEmail(false);
    }
  };

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
      {/* HEADER */}
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#14213D]">Security Governance, Access &amp; Compliance</h2>
        <p className="text-xs text-[#64748B]">
          ISO 27001 Access Control, SRA Standards &amp; Regulations 2019, and Statutory DPDP Configuration.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: ACCOUNT DETAILS & PREFERENCES (1 col) */}
        <div className="space-y-6">
          {/* CARD 1: ACCOUNT & SESSION */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-4">
            <h3 className="font-serif text-base font-bold text-[#14213D] pb-3 border-b border-[#E2E8F0]">
              Account &amp; Session Integrity
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Full Name:</span>
                <span className="font-semibold text-[#14213D]">{user?.fullName || 'Placement Professional'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Primary Email:</span>
                <span className="font-mono text-[#14213D]">{user?.email || 'user@legalpartner.internal'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Active Role Scope:</span>
                <span className="font-mono font-bold text-[#14213D]">{activeRole}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Actual Account Role:</span>
                <span className="font-mono text-[#64748B]">{actualRole}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Retained Organization:</span>
                <span className="font-semibold text-[#14213D]">{user?.firmName || 'Apex Legal Advisory'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Session Encryption:</span>
                <span className="text-emerald-700 font-mono font-semibold">TLS 1.3 &bull; AES-256-GCM</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#64748B]">Access Standard:</span>
                <span className="text-emerald-700 font-mono font-semibold">ISO 27001 / SRA A.9</span>
              </div>
            </div>
          </div>

          {/* CARD 1B: CHANGE PASSWORD */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-3">
            <h3 className="font-serif text-base font-bold text-[#14213D] pb-2 border-b border-[#E2E8F0]">
              Change Password
            </h3>
            {passwordFeedback && (
              <div
                className={`p-2 rounded text-[11px] font-medium border ${
                  passwordFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {passwordFeedback.text}
              </div>
            )}
            <form onSubmit={handleChangePassword} className="space-y-2.5 text-xs">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
              <input
                type="password"
                value={newPassword}
                onFocus={() => setPasswordFocused(true)}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 10 chars, upper, lower, digit, symbol)"
                className="w-full px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
              <input
                type="password"
                value={confirmPassword}
                onFocus={() => setPasswordFocused(true)}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
              <PasswordStrengthChecklist
                password={newPassword}
                confirmPassword={confirmPassword}
                visible={passwordFocused || newPassword.length > 0 || confirmPassword.length > 0}
                minLength={10}
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="w-full py-1.5 px-3 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition disabled:opacity-50 cursor-pointer"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* CARD 1C: CHANGE EMAIL ADDRESS */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-3">
            <h3 className="font-serif text-base font-bold text-[#14213D] pb-2 border-b border-[#E2E8F0]">
              Change Email Address
            </h3>
            <div className="text-[11px] text-[#64748B]">
              Current: <span className="font-mono font-semibold text-[#14213D]">{user?.email || '—'}</span>
            </div>
            {emailFeedback && (
              <div
                className={`p-2 rounded text-[11px] font-medium border ${
                  emailFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {emailFeedback.text}
                {devOtpHint && <span className="block font-mono mt-0.5">Dev OTP: {devOtpHint}</span>}
              </div>
            )}
            {!pendingEmail ? (
              <form onSubmit={handleRequestEmailChange} className="space-y-2.5 text-xs">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="New email address"
                  className="w-full px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
                <input
                  type="password"
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Current password for verification"
                  className="w-full px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="w-full py-1.5 px-3 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition disabled:opacity-50 cursor-pointer"
                >
                  {savingEmail ? 'Sending Code...' : 'Send Verification Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmEmailChange} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value)}
                  placeholder="Enter 6-digit verification code"
                  className="w-full px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs font-mono text-[#14213D] focus:outline-none focus:border-[#14213D]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingEmail}
                    className="flex-1 py-1.5 px-3 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition disabled:opacity-50 cursor-pointer"
                  >
                    {savingEmail ? 'Verifying...' : 'Verify & Update'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingEmail(null);
                      setEmailOtp('');
                      setDevOtpHint(null);
                      setEmailFeedback(null);
                    }}
                    className="py-1.5 px-3 border border-[#E2E8F0] text-[#64748B] hover:text-[#14213D] text-xs font-semibold rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* CARD 2: NOTIFICATION PREFERENCES */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h3 className="font-serif text-base font-bold text-[#14213D]">Compliance Alerts &amp; Digest</h3>
              {prefsSuccess && <span className="text-[10px] text-emerald-700 font-bold">&check; Saved</span>}
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-semibold text-[#14213D] block">Lateral Conflict Alerts</span>
                  <span className="text-[10px] text-[#64748B]">Immediate notice on adverse party screening triggers</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!preferences.conflictNotification}
                  disabled={savingPrefs}
                  onChange={(e) =>
                    handleSavePreferences({ ...preferences, conflictNotification: e.target.checked })
                  }
                  className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-semibold text-[#14213D] block">DPDP Consent Expiry Digest</span>
                  <span className="text-[10px] text-[#64748B]">Weekly summary of candidates reaching 180-day retention</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!preferences.complianceDigest}
                  disabled={savingPrefs}
                  onChange={(e) =>
                    handleSavePreferences({ ...preferences, complianceDigest: e.target.checked })
                  }
                  className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-semibold text-[#14213D] block">Cryptographic Chain Verification</span>
                  <span className="text-[10px] text-[#64748B]">Alert on audit log hash chain verification discrepancy</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!preferences.securityAlerts}
                  disabled={savingPrefs}
                  onChange={(e) =>
                    handleSavePreferences({ ...preferences, securityAlerts: e.target.checked })
                  }
                  className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PERMISSIONS, ACCESS REVIEW & COMPLIANCE SETTINGS (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* CARD 3: ROLE PERMISSIONS MATRIX */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-[#14213D]">
                  Role Scoping &amp; Active Capability Matrix
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-[#14213D] font-bold border border-[#E2E8F0]">
                  {permissions.length} CAPABILITIES AUTHORIZED
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">{roleDescription}</p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#E2E8F0]">
              {permissions.map((perm) => (
                <span
                  key={perm}
                  className="px-2.5 py-1 rounded bg-[#F8FAFC] text-[#14213D] text-[11px] font-mono font-medium border border-[#E2E8F0] flex items-center gap-1.5"
                >
                  <span className="text-emerald-600 font-bold">&check;</span>
                  <span>{perm}</span>
                </span>
              ))}
            </div>
          </div>

          {/* CARD 4: ACCESS REVIEW (COMPLIANCE / ADMIN ONLY) */}
          {isComplianceOrAdmin && accessReview && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="font-serif text-base font-bold text-[#14213D]">
                    Periodic Account Access Review (Control A.9)
                  </h3>
                  <p className="text-xs text-[#64748B]">Audited user privileges, MFA enforcement, and dormant account controls</p>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                    MFA: {accessReview.mfaEnforcedRate}% Enforced
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[10px] font-mono uppercase text-[#64748B] bg-[#F8FAFC]">
                      <th className="py-2 px-3">User</th>
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 px-3">Privilege Tier</th>
                      <th className="py-2 px-3 text-center">MFA</th>
                      <th className="py-2 px-3 text-right">Last Login</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {accessReview.accounts.slice(0, 6).map((acc) => (
                      <tr key={acc.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#14213D] block">{acc.fullName}</span>
                          <span className="text-[10px] font-mono text-[#64748B]">{acc.email}</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#334155]">{acc.role}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium ${
                              acc.privilegeTier.includes('Privileged')
                                ? 'bg-purple-50 text-purple-800 border border-purple-200'
                                : acc.privilegeTier.includes('Oversight')
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : 'bg-gray-50 text-gray-700'
                            }`}
                          >
                            {acc.privilegeTier}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {acc.mfaEnabled ? (
                            <span className="text-emerald-700 font-bold">&check;</span>
                          ) : (
                            <span className="text-amber-600 font-bold">&times;</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[10px] text-[#64748B]">
                          {acc.lastLoginAt ? new Date(acc.lastLoginAt).toLocaleDateString() : 'Never'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CARD 5: STATUTORY COMPLIANCE SETTINGS (COMPLIANCE / ADMIN ONLY) */}
          {isComplianceOrAdmin && complianceSettings && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="font-serif text-base font-bold text-[#14213D]">
                    Statutory Governance &amp; Compliance Configuration
                  </h3>
                  <p className="text-xs text-[#64748B]">Persisted system-wide compliance thresholds and alert parameters</p>
                </div>
                {settingsSuccess && (
                  <span className="text-xs text-emerald-700 font-bold animate-pulse">&check; {settingsSuccess}</span>
                )}
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[#14213D] mb-1">
                      DPDP Data Retention Limit (Days)
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={730}
                      value={complianceSettings.COMPLIANCE_RETENTION_DAYS}
                      onChange={(e) =>
                        setComplianceSettings({
                          ...complianceSettings,
                          COMPLIANCE_RETENTION_DAYS: parseInt(e.target.value) || 180,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] font-mono focus:outline-none focus:border-[#14213D]"
                    />
                    <span className="text-[10px] text-[#64748B] mt-0.5 block">
                      Statutory maximum unbundled consent retention window.
                    </span>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#14213D] mb-1">
                      DPDP 72h Breach Alert Inbox
                    </label>
                    <input
                      type="email"
                      value={complianceSettings.DPDP_72H_BREACH_ALERT_RECIPIENT}
                      onChange={(e) =>
                        setComplianceSettings({
                          ...complianceSettings,
                          DPDP_72H_BREACH_ALERT_RECIPIENT: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] font-mono focus:outline-none focus:border-[#14213D]"
                    />
                    <span className="text-[10px] text-[#64748B] mt-0.5 block">
                      Designated statutory data protection officer email.
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={complianceSettings.SRA_AUDIT_AUTO_VERIFY}
                      onChange={(e) =>
                        setComplianceSettings({
                          ...complianceSettings,
                          SRA_AUDIT_AUTO_VERIFY: e.target.checked,
                        })
                      }
                      className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[#14213D] font-medium">
                      Automated HMAC-SHA256 Merkle chain verification on every audit journal write
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={complianceSettings.STRICT_PORTABILITY_VERIFICATION}
                      onChange={(e) =>
                        setComplianceSettings({
                          ...complianceSettings,
                          STRICT_PORTABILITY_VERIFICATION: e.target.checked,
                        })
                      }
                      className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[#14213D] font-medium">
                      Enforce strict portability verification (alert on uncertified dimensions with score &ge; 80)
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={complianceSettings.ETHICAL_WALL_AUTO_NOTIFICATION}
                      onChange={(e) =>
                        setComplianceSettings({
                          ...complianceSettings,
                          ETHICAL_WALL_AUTO_NOTIFICATION: e.target.checked,
                        })
                      }
                      className="rounded border-[#CBD5E1] text-[#14213D] focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[#14213D] font-medium">
                      Mandatory ethical wall alert notification on adverse party conflict detection
                    </span>
                  </label>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold rounded transition shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    {savingSettings ? 'Saving Governance Parameters...' : 'Commit Compliance Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
