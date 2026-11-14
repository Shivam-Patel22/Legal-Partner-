'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

interface UserSession {
  id: string;
  email: string;
  role: string;
  fullName: string;
  firmId?: string;
}

const ROLE_PERMISSIONS: Record<string, { title: string; description: string; modules: string[] }> = {
  PLATFORM_ADMIN: {
    title: 'Platform Administrator',
    description: 'Full system management, user provisioning, immutable audit trail oversight, and system security.',
    modules: ['User & Role Management', 'System Health & Metrics', 'Audit Log Inspection', 'Data Retention Policies'],
  },
  RECRUITER: {
    title: 'Recruiter Workspace',
    description: 'Active lateral mandates, candidate shortlists, staged disclosure management, and partner assessment scorecards.',
    modules: ['Mandates & Briefs', 'Anonymised Candidate Search', 'Explainable Shortlisting', 'Portability Assessments', 'Interview Scheduling'],
  },
  RESEARCH_ANALYST: {
    title: 'Research Analyst',
    description: 'Market mapping, firm profile research, practice area intelligence, and structured taxonomy maintenance.',
    modules: ['Firm Profiles', 'Market Records', 'Taxonomy Management', 'Candidate Sourcing Data (No Direct Identifiers)'],
  },
  ACCOUNT_MANAGER: {
    title: 'Account Manager',
    description: 'Client relationship management, mandate health oversight, and post-placement integration reviews.',
    modules: ['Client Firm Portfolios', 'Active Mandate Pipeline', '30/90/180/365-Day Placement Check-ins', 'Retention Tracking'],
  },
  FIRM_USER: {
    title: 'Law Firm Hiring Committee Portal',
    description: 'Authorised law firm portal for reviewing anonymised candidate shortlists and approving confidential interest.',
    modules: ['Active Mandates for Your Firm', 'Anonymised Partner Shortlists', 'Decision Packs', 'Stage 2 Consent Requests'],
  },
  CANDIDATE: {
    title: 'Candidate Confidential Portal',
    description: 'Senior partner and counsel self-service portal for managing profile visibility and individual disclosure consent.',
    modules: ['My Anonymised Profile', 'Firm Visibility Settings', 'Pending Disclosure Consent Requests', 'Consent Withdrawal'],
  },
  COMPLIANCE_OFFICER: {
    title: 'Compliance & Confidentiality Office',
    description: 'Independent oversight of consent registers, data-protection requests, and immutable audit logs.',
    modules: ['Consent Register', 'NDA Status Records', 'Disclosure Audit Trail', 'Conflict Clearance Log (Read-Only)'],
  },
};

export default function WorkspacePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await apiClient<{ user: UserSession }>('/auth/me');
        if (res.success && res.data?.user) {
          setUser(res.data.user);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to local storage for synthetic session
      }

      const stored = localStorage.getItem('lp_user');
      if (stored) {
        try {
          setUser(JSON.parse(stored));
          setLoading(false);
          return;
        } catch {
          // parse error
        }
      }

      // Unauthenticated -> redirect to login
      router.push('/auth/login?redirect=/workspace');
    }

    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('lp_user');
    localStorage.removeItem('lp_token');
    router.push('/');
    router.refresh();
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-100">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-400">Verifying session credentials...</p>
        </div>
      </main>
    );
  }

  if (!user) return null;

  const roleInfo = ROLE_PERMISSIONS[user.role] || {
    title: user.role,
    description: 'Standard authorized platform access.',
    modules: ['Workspace Modules'],
  };

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        {/* Top Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-slate-800 gap-4">
          <div>
            <div className="flex items-center gap-3">
              <Link href="/" className="text-xs font-semibold text-amber-400 uppercase tracking-wider hover:text-amber-300">
                Legal Partner
              </Link>
              <span className="text-slate-600">&bull;</span>
              <span className="text-xs text-slate-400 font-medium">Stage 1 MVP Workspace</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
              {roleInfo.title}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-200">{user.fullName}</div>
              <div className="text-xs text-slate-400 font-mono">{user.email}</div>
            </div>
            <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-md border border-amber-500/40 bg-amber-950/40 text-amber-300">
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Role Briefing Banner */}
        <div className="my-8 rounded-xl border border-slate-800 bg-slate-800/30 p-6">
          <h2 className="text-base font-semibold text-slate-200 mb-1">Role Scope & Authorization</h2>
          <p className="text-sm text-slate-400">{roleInfo.description}</p>
        </div>

        {/* Permitted Modules Grid */}
        <div className="mb-10">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
            Permitted Workspace Modules
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {roleInfo.modules.map((mod, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-800 bg-slate-800/40 p-5 hover:border-slate-700 transition"
              >
                <div className="text-amber-400 text-xs font-bold font-mono mb-2">0{idx + 1}</div>
                <h4 className="text-sm font-semibold text-slate-200 mb-1">{mod}</h4>
                <p className="text-xs text-slate-400">Authorized for {user.role} scope.</p>
              </div>
            ))}
          </div>
        </div>

        {/* Workspace Quick Actions */}
        <div className="rounded-xl border border-slate-800 bg-slate-800/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-200">Session Verified</div>
            <div className="text-xs text-slate-400">
              User ID: <span className="font-mono text-slate-300">{user.id}</span> &bull; Direct URL refresh enabled
            </div>
          </div>
          <div className="flex gap-3">
            <Link
              href="/"
              className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-semibold transition"
            >
              Back to Home
            </Link>
            <Link
              href="/auth/login"
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition"
            >
              Switch Role
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
