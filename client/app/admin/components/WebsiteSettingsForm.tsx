'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface Props {
  showToast: (type: 'success' | 'error', text: string) => void;
}

export function WebsiteSettingsForm({ showToast }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [siteTitle, setSiteTitle] = useState('');
  const [siteDescription, setSiteDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [socialLinksJson, setSocialLinksJson] = useState('[]');
  const [featureFlags, setFeatureFlags] = useState({
    showTestimonials: true,
    showBlog: true,
    showCareers: true,
    showPricing: true,
    showAnnouncements: true,
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient<Record<string, unknown>>('/cms-admin/pages/settings');
      if (res.success && res.data) {
        setStatus((res.data.status as 'DRAFT' | 'PUBLISHED') || 'DRAFT');
        setSiteTitle(String(res.data.siteTitle || ''));
        setSiteDescription(String(res.data.siteDescription || ''));
        setSeoTitle(String(res.data.seoTitle || ''));
        setSeoDescription(String(res.data.seoDescription || ''));
        setLogoUrl(String(res.data.logoUrl || ''));
        setContactEmail(String(res.data.contactEmail || ''));
        setContactPhone(String(res.data.contactPhone || ''));
        setSocialLinksJson(JSON.stringify(res.data.socialLinks || [], null, 2));
        const flags = (res.data.featureFlags as Record<string, boolean>) || {};
        setFeatureFlags({
          showTestimonials: flags.showTestimonials !== false,
          showBlog: flags.showBlog !== false,
          showCareers: flags.showCareers !== false,
          showPricing: flags.showPricing !== false,
          showAnnouncements: flags.showAnnouncements !== false,
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (nextStatus: 'DRAFT' | 'PUBLISHED') => {
    if (saving) return;
    let socialLinks: Array<{ label: string; url: string }> = [];
    try {
      const parsed = JSON.parse(socialLinksJson || '[]');
      if (!Array.isArray(parsed)) throw new Error('Social links must be an array');
      socialLinks = parsed;
    } catch {
      showToast('error', 'Social links must be valid JSON array of { "label", "url" }.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient('/cms-admin/pages/settings', {
        method: 'PUT',
        body: JSON.stringify({
          status: nextStatus,
          siteTitle,
          siteDescription,
          seoTitle,
          seoDescription,
          logoUrl,
          contactEmail,
          contactPhone,
          socialLinks,
          featureFlags,
        }),
      });
      if (res.success) {
        setStatus(nextStatus);
        showToast('success', nextStatus === 'PUBLISHED' ? 'Website settings published.' : 'Website settings saved as draft.');
      } else {
        showToast('error', res.error?.message || 'Failed to save website settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6 bg-[var(--lp-background)]">
        <p className="text-xs text-[var(--lp-muted)]">Loading website settings...</p>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Website Configuration</h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Manage branding, SEO metadata, public contact channels, social links, and section visibility.
          </p>
        </div>
        <StatusBadge tone={status === 'PUBLISHED' ? 'accent' : 'neutral'}>{status}</StatusBadge>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="lp-label">Website Title</label>
          <input value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} placeholder="My Legal Team" className="lp-input" />
        </div>
        <div>
          <label className="lp-label">Logo Asset URL</label>
          <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="/brand/my-legal-team-logo-1.png" className="lp-input" />
        </div>
        <div className="sm:col-span-2">
          <label className="lp-label">Website Description</label>
          <textarea rows={2} value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} className="lp-input" />
        </div>
        <div>
          <label className="lp-label">SEO Title</label>
          <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="lp-input" />
        </div>
        <div>
          <label className="lp-label">Support Email</label>
          <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="lp-input" />
        </div>
        <div className="sm:col-span-2">
          <label className="lp-label">SEO Meta Description</label>
          <textarea rows={2} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className="lp-input" />
        </div>
        <div>
          <label className="lp-label">Support Phone</label>
          <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="lp-input" />
        </div>
        <div>
          <label className="lp-label">Social Media Links (JSON)</label>
          <textarea
            rows={2}
            value={socialLinksJson}
            onChange={(e) => setSocialLinksJson(e.target.value)}
            placeholder='[{"label":"LinkedIn","url":"https://linkedin.com"}]'
            className="lp-input font-mono text-xs"
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="lp-label">Feature Visibility</p>
        <div className="flex flex-wrap gap-5 text-xs">
          {(
            [
              ['showPricing', 'Provider Pricing'],
              ['showBlog', 'Insights & Articles'],
              ['showTestimonials', 'Testimonials'],
              ['showCareers', 'Careers'],
              ['showAnnouncements', 'Announcements'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featureFlags[key]}
                onChange={(e) => setFeatureFlags((prev) => ({ ...prev, [key]: e.target.checked }))}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={saving} onClick={() => handleSave('DRAFT')}>
          Save Draft
        </Button>
        <Button variant="primary" disabled={saving} onClick={() => handleSave('PUBLISHED')}>
          {saving ? 'Saving...' : 'Publish Settings'}
        </Button>
      </div>
    </Card>
  );
}
