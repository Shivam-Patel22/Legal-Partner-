'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient, getApiBaseUrl } from '@/lib/api';
import { getCmsMediaFileUrl } from '@/lib/cms';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PricingPlansManager } from './PricingPlansManager';

type CmsSubTab =
  | 'home'
  | 'about'
  | 'contact'
  | 'footer'
  | 'pricing'
  | 'media'
  | 'catalogue'
  | 'blog'
  | 'careers'
  | 'applications'
  | 'partners'
  | 'testimonials'
  | 'reviews'
  | 'faqs'
  | 'enquiries'
  | 'legal';

interface Props {
  showToast: (type: 'success' | 'error', text: string) => void;
}

export function AdminCmsSection({ showToast }: Props) {
  const [subTab, setSubTab] = useState<CmsSubTab>('home');
  const [loading, setLoading] = useState(false);

  // Page Configs
  const [homeForm, setHomeForm] = useState({
    status: 'DRAFT',
    heroEyebrow: '',
    heroHeading: '',
    heroDescription: '',
    companyIntro: '',
    vision: '',
    bannerImageUrl: '',
    primaryCtaLabel: '',
    primaryCtaHref: '',
    secondaryCtaLabel: '',
    secondaryCtaHref: '',
  });
  const [footerForm, setFooterForm] = useState({
    status: 'DRAFT',
    footerDescription: '',
    footerCopyright: '',
    footerTagline: '',
  });
  const [aboutForm, setAboutForm] = useState({
    status: 'DRAFT',
    eyebrow: '',
    title: '',
    intro: '',
    history: '',
    journey: '',
    mission: '',
    vision: '',
    teamMembersJson: '[]',
    achievementsJson: '[]',
    milestonesJson: '[]',
  });
  const [contactForm, setContactForm] = useState({
    status: 'DRAFT',
    eyebrow: '',
    title: '',
    intro: '',
    contactEmail: '',
    contactPhone: '',
    businessAddress: '',
    businessHours: '',
    supportInfo: '',
  });

  // Media
  const [mediaItems, setMediaItems] = useState<Array<{ _id: string; title: string; fileName: string; kind: string; category: string; mimeType: string; externalUrl?: string; altText?: string }>>([]);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCategory, setMediaCategory] = useState('GENERAL');
  const [mediaAlt, setMediaAlt] = useState('');
  const [mediaVideoUrl, setMediaVideoUrl] = useState('');

  // Catalogue Services
  const [catalogueItems, setCatalogueItems] = useState<Array<{ _id: string; title: string; slug: string; categoryName: string; shortDescription: string; pricingModel?: string; price?: number; currency?: string; status: string; order: number }>>([]);
  const [catTitle, setCatTitle] = useState('');
  const [catCategoryName, setCatCategoryName] = useState('Corporate & Business');
  const [catShortDesc, setCatShortDesc] = useState('');
  const [catDetailedDesc, setCatDetailedDesc] = useState('');
  const [catPricingModel, setCatPricingModel] = useState<'FIXED' | 'STARTING_FROM' | 'QUOTATION'>('FIXED');
  const [catPrice, setCatPrice] = useState('');
  const [catStatus, setCatStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  // Blog
  const [blogPosts, setBlogPosts] = useState<Array<{ _id: string; title: string; slug: string; type: string; category: string; authorName: string; status: string }>>([]);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogType, setBlogType] = useState<'ARTICLE' | 'INSIGHT' | 'NEWS' | 'ANNOUNCEMENT'>('ARTICLE');
  const [blogCategory, setBlogCategory] = useState('Legal Insights');
  const [blogAuthor, setBlogAuthor] = useState('');
  const [blogImage, setBlogImage] = useState('');

  // Careers & Applications
  const [careers, setCareers] = useState<Array<{ _id: string; title: string; slug: string; department: string; employmentType: string; location: string; status: string }>>([]);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDept, setJobDept] = useState('Legal Operations');
  const [jobType, setJobType] = useState<'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT'>('FULL_TIME');
  const [jobLocation, setJobLocation] = useState('Remote / Hybrid');
  const [jobExp, setJobExp] = useState('1-3 years');
  const [jobDesc, setJobDesc] = useState('');
  const [applications, setApplications] = useState<Array<{ _id: string; openingTitle: string; applicantName: string; email: string; phone: string; qualifications: string; experience: string; resumeFileName: string; status: string; createdAt: string }>>([]);

  // Partners
  const [partners, setPartners] = useState<Array<{ _id: string; name: string; type: string; description: string; logoUrl?: string; websiteUrl?: string; status: string }>>([]);
  const [partnerName, setPartnerName] = useState('');
  const [partnerType, setPartnerType] = useState<'CLIENT' | 'PARTNER' | 'ALLIANCE' | 'COLLABORATION'>('PARTNER');
  const [partnerDesc, setPartnerDesc] = useState('');
  const [partnerLogo, setPartnerLogo] = useState('');
  const [partnerUrl, setPartnerUrl] = useState('');

  // Testimonials & Provider Reviews
  const [testimonials, setTestimonials] = useState<Array<{ _id: string; authorName: string; authorRole?: string; companyName?: string; quote: string; rating?: number; featured: boolean; status: string }>>([]);
  const [testAuthor, setTestAuthor] = useState('');
  const [testRole, setTestRole] = useState('');
  const [testCompany, setTestCompany] = useState('');
  const [testQuote, setTestQuote] = useState('');
  const [testRating, setTestRating] = useState('5');
  const [providerReviews, setProviderReviews] = useState<Array<{ _id: string; overallRating: number; comment: string; status: string; companyId?: { name: string }; serviceId?: { title: string }; customerId?: { fullName: string } }>>([]);

  // FAQs
  const [faqs, setFaqs] = useState<Array<{ _id: string; question: string; answer: string; category: string; showOnHome: boolean; status: string }>>([]);
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');
  const [faqCat, setFaqCat] = useState('General');
  const [faqHome, setFaqHome] = useState(true);

  // Enquiries
  const [enquiries, setEnquiries] = useState<Array<{ _id: string; name: string; email: string; phone?: string; subject: string; message: string; status: string; createdAt: string }>>([]);
  const [enquiriesError, setEnquiriesError] = useState<string | null>(null);

  // Legal
  const [legalType, setLegalType] = useState<'privacy' | 'terms'>('privacy');
  const [legalTitle, setLegalTitle] = useState('Privacy Policy');
  const [legalEffective, setLegalEffective] = useState('');
  const [legalSectionsJson, setLegalSectionsJson] = useState('[{"heading":"1. Overview","body":"Draft policy text."}]');
  const [legalStatus, setLegalStatus] = useState('DRAFT');
  const [legalVersion, setLegalVersion] = useState(0);

  const loadSectionData = useCallback(async (tab: CmsSubTab) => {
    setLoading(true);
    try {
      if (tab === 'home') {
        const res = await apiClient<Record<string, unknown>>('/cms-admin/pages/home');
        if (res.success && res.data) {
          setHomeForm({
            status: String(res.data.status || 'DRAFT'),
            heroEyebrow: String(res.data.heroEyebrow || ''),
            heroHeading: String(res.data.heroHeading || ''),
            heroDescription: String(res.data.heroDescription || ''),
            companyIntro: String(res.data.companyIntro || ''),
            vision: String(res.data.vision || ''),
            bannerImageUrl: String(res.data.bannerImageUrl || ''),
            primaryCtaLabel: String(res.data.primaryCtaLabel || ''),
            primaryCtaHref: String(res.data.primaryCtaHref || ''),
            secondaryCtaLabel: String(res.data.secondaryCtaLabel || ''),
            secondaryCtaHref: String(res.data.secondaryCtaHref || ''),
          });
        }
      } else if (tab === 'footer') {
        const res = await apiClient<Record<string, unknown>>('/cms-admin/pages/footer');
        if (res.success && res.data) {
          setFooterForm({
            status: String(res.data.status || 'DRAFT'),
            footerDescription: String(res.data.footerDescription || ''),
            footerCopyright: String(res.data.footerCopyright || ''),
            footerTagline: String(res.data.footerTagline || ''),
          });
        }
      } else if (tab === 'about') {
        const res = await apiClient<Record<string, unknown>>('/cms-admin/pages/about');
        if (res.success && res.data) {
          setAboutForm({
            status: String(res.data.status || 'DRAFT'),
            eyebrow: String(res.data.eyebrow || ''),
            title: String(res.data.title || ''),
            intro: String(res.data.intro || ''),
            history: String(res.data.history || ''),
            journey: String(res.data.journey || ''),
            mission: String(res.data.mission || ''),
            vision: String(res.data.vision || ''),
            teamMembersJson: JSON.stringify(res.data.teamMembers || [], null, 2),
            achievementsJson: JSON.stringify(res.data.achievements || [], null, 2),
            milestonesJson: JSON.stringify(res.data.milestones || [], null, 2),
          });
        }
      } else if (tab === 'contact') {
        const res = await apiClient<Record<string, unknown>>('/cms-admin/pages/contact');
        if (res.success && res.data) {
          setContactForm({
            status: String(res.data.status || 'DRAFT'),
            eyebrow: String(res.data.eyebrow || ''),
            title: String(res.data.title || ''),
            intro: String(res.data.intro || ''),
            contactEmail: String(res.data.contactEmail || ''),
            contactPhone: String(res.data.contactPhone || ''),
            businessAddress: String(res.data.businessAddress || ''),
            businessHours: String(res.data.businessHours || ''),
            supportInfo: String(res.data.supportInfo || ''),
          });
        }
      } else if (tab === 'media') {
        const res = await apiClient<typeof mediaItems>('/cms-admin/media');
        if (res.success && Array.isArray(res.data)) setMediaItems(res.data);
      } else if (tab === 'catalogue') {
        const res = await apiClient<typeof catalogueItems>('/catalogue/admin/all');
        if (res.success && Array.isArray(res.data)) setCatalogueItems(res.data);
      } else if (tab === 'blog') {
        const res = await apiClient<typeof blogPosts>('/cms-admin/blog');
        if (res.success && Array.isArray(res.data)) setBlogPosts(res.data);
      } else if (tab === 'careers') {
        const res = await apiClient<typeof careers>('/cms-admin/careers');
        if (res.success && Array.isArray(res.data)) setCareers(res.data);
      } else if (tab === 'applications') {
        const res = await apiClient<typeof applications>('/cms-admin/applications');
        if (res.success && Array.isArray(res.data)) setApplications(res.data);
      } else if (tab === 'partners') {
        const res = await apiClient<typeof partners>('/cms-admin/partners');
        if (res.success && Array.isArray(res.data)) setPartners(res.data);
      } else if (tab === 'testimonials') {
        const res = await apiClient<typeof testimonials>('/cms-admin/testimonials');
        if (res.success && Array.isArray(res.data)) setTestimonials(res.data);
      } else if (tab === 'reviews') {
        const res = await apiClient<typeof providerReviews>('/marketplace-admin/reviews');
        if (res.success && Array.isArray(res.data)) setProviderReviews(res.data);
      } else if (tab === 'faqs') {
        const res = await apiClient<typeof faqs>('/cms-admin/faqs');
        if (res.success && Array.isArray(res.data)) setFaqs(res.data);
      } else if (tab === 'enquiries') {
        setEnquiriesError(null);
        const res = await apiClient<typeof enquiries>('/cms-admin/enquiries');
        if (res.success && Array.isArray(res.data)) {
          setEnquiries(res.data);
        } else {
          setEnquiriesError(res.error?.message || 'Failed to load contact enquiries.');
        }
      } else if (tab === 'legal') {
        const res = await apiClient<{ title: string; effectiveDate?: string; draftSections?: unknown[]; status: string; version: number }>(`/cms-admin/legal/${legalType}`);
        if (res.success && res.data) {
          setLegalTitle(res.data.title || (legalType === 'privacy' ? 'Privacy Policy' : 'Terms of Service'));
          setLegalEffective(res.data.effectiveDate ? String(res.data.effectiveDate).slice(0, 10) : '');
          setLegalSectionsJson(JSON.stringify(res.data.draftSections?.length ? res.data.draftSections : [{ heading: '1. Overview', body: '' }], null, 2));
          setLegalStatus(res.data.status || 'DRAFT');
          setLegalVersion(res.data.version || 0);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [legalType]);

  useEffect(() => {
    loadSectionData(subTab);
  }, [subTab, loadSectionData]);

  const SUB_TABS: Array<[CmsSubTab, string]> = [
    ['home', 'Home Page'],
    ['about', 'About Us'],
    ['contact', 'Contact Info'],
    ['footer', 'Footer & CTAs'],
    ['pricing', 'Pricing Plans'],
    ['enquiries', 'Enquiries'],
    ['catalogue', 'Services & Pricing'],
    ['blog', 'Blog & News'],
    ['careers', 'Careers'],
    ['applications', 'Applications'],
    ['partners', 'Clients & Partners'],
    ['testimonials', 'Testimonials'],
    ['reviews', 'Provider Reviews'],
    ['faqs', 'FAQs'],
    ['media', 'Media Library'],
    ['legal', 'Privacy & Terms'],
  ];

  const handleMediaImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('error', 'Only PNG, JPG, and WebP images are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('error', 'Image must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await apiClient('/cms-admin/media', {
        method: 'POST',
        timeoutMs: 60000,
        body: JSON.stringify({
          title: mediaTitle.trim() || file.name,
          fileName: file.name,
          mimeType: file.type,
          kind: 'IMAGE',
          category: mediaCategory,
          altText: mediaAlt.trim() || undefined,
          contentBase64: String(reader.result || ''),
        }),
      });
      if (res.success) {
        showToast('success', 'Media uploaded to library.');
        setMediaTitle('');
        setMediaAlt('');
        loadSectionData('media');
      } else {
        showToast('error', res.error?.message || 'Upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {SUB_TABS.map(([id, label]) => (
          <Button
            key={id}
            variant={subTab === id ? 'primary' : 'outline'}
            onClick={() => setSubTab(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      {loading && <p className="text-xs text-[var(--lp-muted)]">Loading CMS section...</p>}

      {subTab === 'home' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <div className="flex items-center justify-between">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Home Page CMS</h2>
            <StatusBadge tone={homeForm.status === 'PUBLISHED' ? 'accent' : 'neutral'}>{homeForm.status}</StatusBadge>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="lp-label">Hero Eyebrow</label>
              <input value={homeForm.heroEyebrow} onChange={(e) => setHomeForm((p) => ({ ...p, heroEyebrow: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Banner Image URL (from Media Library)</label>
              <input value={homeForm.bannerImageUrl} onChange={(e) => setHomeForm((p) => ({ ...p, bannerImageUrl: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Hero Heading</label>
              <input value={homeForm.heroHeading} onChange={(e) => setHomeForm((p) => ({ ...p, heroHeading: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Hero Description</label>
              <textarea rows={2} value={homeForm.heroDescription} onChange={(e) => setHomeForm((p) => ({ ...p, heroDescription: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Company Introduction</label>
              <textarea rows={2} value={homeForm.companyIntro} onChange={(e) => setHomeForm((p) => ({ ...p, companyIntro: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Company Vision</label>
              <textarea rows={2} value={homeForm.vision} onChange={(e) => setHomeForm((p) => ({ ...p, vision: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Primary CTA Text</label>
              <input value={homeForm.primaryCtaLabel} onChange={(e) => setHomeForm((p) => ({ ...p, primaryCtaLabel: e.target.value }))} placeholder="Explore Services" className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Primary CTA Link</label>
              <input value={homeForm.primaryCtaHref} onChange={(e) => setHomeForm((p) => ({ ...p, primaryCtaHref: e.target.value }))} placeholder="/services" className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Secondary CTA Text</label>
              <input value={homeForm.secondaryCtaLabel} onChange={(e) => setHomeForm((p) => ({ ...p, secondaryCtaLabel: e.target.value }))} placeholder="Register as a Provider" className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Secondary CTA Link</label>
              <input value={homeForm.secondaryCtaHref} onChange={(e) => setHomeForm((p) => ({ ...p, secondaryCtaHref: e.target.value }))} placeholder="/auth/signup?role=PROVIDER" className="lp-input" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                const res = await apiClient('/cms-admin/pages/home', { method: 'PUT', body: JSON.stringify({ ...homeForm, status: 'DRAFT' }) });
                if (res.success) { showToast('success', 'Home draft saved.'); loadSectionData('home'); } else showToast('error', res.error?.message || 'Save failed.');
              }}
            >
              Save Draft
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                const res = await apiClient('/cms-admin/pages/home', { method: 'PUT', body: JSON.stringify({ ...homeForm, status: 'PUBLISHED' }) });
                if (res.success) { showToast('success', 'Home page published live.'); loadSectionData('home'); } else showToast('error', res.error?.message || 'Publish failed.');
              }}
            >
              Publish Home Page
            </Button>
          </div>
        </Card>
      )}

      {subTab === 'about' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <div className="flex items-center justify-between">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">About Us CMS</h2>
            <StatusBadge tone={aboutForm.status === 'PUBLISHED' ? 'accent' : 'neutral'}>{aboutForm.status}</StatusBadge>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="lp-label">Eyebrow</label>
              <input value={aboutForm.eyebrow} onChange={(e) => setAboutForm((p) => ({ ...p, eyebrow: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Page Title</label>
              <input value={aboutForm.title} onChange={(e) => setAboutForm((p) => ({ ...p, title: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Company Introduction</label>
              <textarea rows={2} value={aboutForm.intro} onChange={(e) => setAboutForm((p) => ({ ...p, intro: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Mission</label>
              <textarea rows={2} value={aboutForm.mission} onChange={(e) => setAboutForm((p) => ({ ...p, mission: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Vision</label>
              <textarea rows={2} value={aboutForm.vision} onChange={(e) => setAboutForm((p) => ({ ...p, vision: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Company History</label>
              <textarea rows={2} value={aboutForm.history} onChange={(e) => setAboutForm((p) => ({ ...p, history: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Company Journey</label>
              <textarea rows={2} value={aboutForm.journey} onChange={(e) => setAboutForm((p) => ({ ...p, journey: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Team Members JSON (name, designation, bio, photoUrl, order, visible)</label>
              <textarea rows={3} value={aboutForm.teamMembersJson} onChange={(e) => setAboutForm((p) => ({ ...p, teamMembersJson: e.target.value }))} className="lp-input font-mono text-xs" />
            </div>
            <div>
              <label className="lp-label">Achievements JSON</label>
              <textarea rows={3} value={aboutForm.achievementsJson} onChange={(e) => setAboutForm((p) => ({ ...p, achievementsJson: e.target.value }))} className="lp-input font-mono text-xs" />
            </div>
            <div>
              <label className="lp-label">Milestones JSON</label>
              <textarea rows={3} value={aboutForm.milestonesJson} onChange={(e) => setAboutForm((p) => ({ ...p, milestonesJson: e.target.value }))} className="lp-input font-mono text-xs" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['DRAFT', 'PUBLISHED'] as const).map((targetStatus) => (
              <Button
                key={targetStatus}
                variant={targetStatus === 'PUBLISHED' ? 'primary' : 'outline'}
                onClick={async () => {
                  try {
                    const payload = {
                      status: targetStatus,
                      eyebrow: aboutForm.eyebrow,
                      title: aboutForm.title,
                      intro: aboutForm.intro,
                      history: aboutForm.history,
                      journey: aboutForm.journey,
                      mission: aboutForm.mission,
                      vision: aboutForm.vision,
                      teamMembers: JSON.parse(aboutForm.teamMembersJson),
                      achievements: JSON.parse(aboutForm.achievementsJson),
                      milestones: JSON.parse(aboutForm.milestonesJson),
                    };
                    const res = await apiClient('/cms-admin/pages/about', { method: 'PUT', body: JSON.stringify(payload) });
                    if (res.success) { showToast('success', `About Us saved (${targetStatus}).`); loadSectionData('about'); } else showToast('error', res.error?.message || 'Failed.');
                  } catch {
                    showToast('error', 'Invalid JSON in team members, achievements, or milestones.');
                  }
                }}
              >
                {targetStatus === 'PUBLISHED' ? 'Publish About Us' : 'Save Draft'}
              </Button>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'contact' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <div className="flex items-center justify-between">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Contact Information CMS</h2>
            <StatusBadge tone={contactForm.status === 'PUBLISHED' ? 'accent' : 'neutral'}>{contactForm.status}</StatusBadge>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="lp-label">Contact Email</label>
              <input value={contactForm.contactEmail} onChange={(e) => setContactForm((p) => ({ ...p, contactEmail: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Contact Phone</label>
              <input value={contactForm.contactPhone} onChange={(e) => setContactForm((p) => ({ ...p, contactPhone: e.target.value }))} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Business Address</label>
              <input value={contactForm.businessAddress} onChange={(e) => setContactForm((p) => ({ ...p, businessAddress: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Business Hours</label>
              <input value={contactForm.businessHours} onChange={(e) => setContactForm((p) => ({ ...p, businessHours: e.target.value }))} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Support Information</label>
              <input value={contactForm.supportInfo} onChange={(e) => setContactForm((p) => ({ ...p, supportInfo: e.target.value }))} className="lp-input" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={async () => {
              const res = await apiClient('/cms-admin/pages/contact', { method: 'PUT', body: JSON.stringify({ ...contactForm, status: 'DRAFT' }) });
              if (res.success) { showToast('success', 'Contact draft saved.'); loadSectionData('contact'); } else showToast('error', res.error?.message || 'Failed.');
            }}>Save Draft</Button>
            <Button variant="primary" onClick={async () => {
              const res = await apiClient('/cms-admin/pages/contact', { method: 'PUT', body: JSON.stringify({ ...contactForm, status: 'PUBLISHED' }) });
              if (res.success) { showToast('success', 'Contact info published.'); loadSectionData('contact'); } else showToast('error', res.error?.message || 'Failed.');
            }}>Publish Contact Info</Button>
          </div>
        </Card>
      )}

      {subTab === 'pricing' && <PricingPlansManager showToast={showToast} />}

      {subTab === 'footer' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <div className="flex items-center justify-between">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Footer Content CMS</h2>
            <StatusBadge tone={footerForm.status === 'PUBLISHED' ? 'accent' : 'neutral'}>{footerForm.status}</StatusBadge>
          </div>
          <div className="space-y-4">
            <div>
              <label className="lp-label">Footer Brand Description</label>
              <textarea rows={2} value={footerForm.footerDescription} onChange={(e) => setFooterForm((p) => ({ ...p, footerDescription: e.target.value }))} className="lp-input" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="lp-label">Copyright Line</label>
                <input value={footerForm.footerCopyright} onChange={(e) => setFooterForm((p) => ({ ...p, footerCopyright: e.target.value }))} className="lp-input" />
              </div>
              <div>
                <label className="lp-label">Footer Tagline</label>
                <input value={footerForm.footerTagline} onChange={(e) => setFooterForm((p) => ({ ...p, footerTagline: e.target.value }))} className="lp-input" />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={async () => {
              const res = await apiClient('/cms-admin/pages/footer', { method: 'PUT', body: JSON.stringify({ ...footerForm, status: 'DRAFT' }) });
              if (res.success) { showToast('success', 'Footer draft saved.'); loadSectionData('footer'); } else showToast('error', res.error?.message || 'Failed.');
            }}>Save Draft</Button>
            <Button variant="primary" onClick={async () => {
              const res = await apiClient('/cms-admin/pages/footer', { method: 'PUT', body: JSON.stringify({ ...footerForm, status: 'PUBLISHED' }) });
              if (res.success) { showToast('success', 'Footer published.'); loadSectionData('footer'); } else showToast('error', res.error?.message || 'Failed.');
            }}>Publish Footer</Button>
          </div>
        </Card>
      )}

      {subTab === 'enquiries' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Contact Us Enquiries ({enquiries.length})</h2>
            <Button variant="compact" onClick={() => loadSectionData('enquiries')} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
          {enquiriesError ? (
            <p className="text-xs text-red-600 font-medium">{enquiriesError}</p>
          ) : loading && enquiries.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">Loading contact enquiries...</p>
          ) : enquiries.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No contact enquiries submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {enquiries.map((enq) => (
                <div key={enq._id} className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[var(--lp-inverse)]">{enq.subject}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[var(--lp-muted)]">
                        {new Date(enq.createdAt).toLocaleString()}
                      </span>
                      <StatusBadge tone={enq.status === 'RESOLVED' ? 'accent' : 'highlight'}>{enq.status}</StatusBadge>
                    </div>
                  </div>
                  <p className="text-[var(--lp-muted)]">{enq.name} ({enq.email}{enq.phone ? ` · ${enq.phone}` : ''})</p>
                  <p>{enq.message}</p>
                  <div className="flex gap-2">
                    {(['IN_PROGRESS', 'RESOLVED', 'ARCHIVED'] as const).map((st) => (
                      <Button key={st} variant="compact" onClick={async () => {
                        const res = await apiClient(`/cms-admin/enquiries/${enq._id}`, { method: 'PATCH', body: JSON.stringify({ status: st }) });
                        if (res.success) { showToast('success', `Marked ${st}`); loadSectionData('enquiries'); }
                      }}>{st}</Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {subTab === 'media' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Admin Media Library</h2>
          <div className="grid sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="lp-label">Media Title</label>
              <input value={mediaTitle} onChange={(e) => setMediaTitle(e.target.value)} className="lp-input" placeholder="Hero banner" />
            </div>
            <div>
              <label className="lp-label">Category</label>
              <select value={mediaCategory} onChange={(e) => setMediaCategory(e.target.value)} className="lp-input">
                <option value="GENERAL">General</option>
                <option value="BANNER">Banner</option>
                <option value="TEAM">Team</option>
                <option value="PARTNER">Partner</option>
                <option value="BLOG">Blog</option>
                <option value="TESTIMONIAL">Testimonial</option>
              </select>
            </div>
            <div>
              <label className="lp-label">Alt Text</label>
              <input value={mediaAlt} onChange={(e) => setMediaAlt(e.target.value)} className="lp-input" placeholder="Accessible description" />
            </div>
            <label className="lp-btn lp-btn-primary text-center cursor-pointer">
              Upload Image (PNG/JPG/WebP)
              <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="sr-only" onChange={handleMediaImageUpload} />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 items-end">
            <div className="flex-1 min-w-[220px]">
              <label className="lp-label">Or Add External Video Reference URL</label>
              <input value={mediaVideoUrl} onChange={(e) => setMediaVideoUrl(e.target.value)} className="lp-input" placeholder="https://..." />
            </div>
            <Button variant="outline" onClick={async () => {
              if (!mediaVideoUrl.trim()) return;
              const res = await apiClient('/cms-admin/media', {
                method: 'POST',
                body: JSON.stringify({
                  title: mediaTitle.trim() || 'Video Reference',
                  fileName: 'video-ref',
                  mimeType: 'video/external',
                  kind: 'VIDEO_REF',
                  category: mediaCategory,
                  externalUrl: mediaVideoUrl.trim(),
                }),
              });
              if (res.success) { showToast('success', 'Video reference added.'); setMediaVideoUrl(''); loadSectionData('media'); } else showToast('error', res.error?.message || 'Failed.');
            }}>Add Video URL</Button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {mediaItems.map((m) => {
              const url = m.kind === 'IMAGE' ? getCmsMediaFileUrl(m._id) : m.externalUrl || '';
              return (
                <div key={m._id} className="p-3 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 space-y-2 text-xs">
                  {m.kind === 'IMAGE' && (
                    <img src={url} alt={m.altText || m.title} className="w-full h-28 object-cover rounded border border-[var(--lp-border)]" />
                  )}
                  <p className="font-bold text-[var(--lp-inverse)] truncate">{m.title}</p>
                  <p className="text-[11px] text-[var(--lp-muted)]">{m.category} · {m.kind}</p>
                  <input readOnly value={url} onClick={(e) => (e.target as HTMLInputElement).select()} className="lp-input text-[11px] font-mono !py-1" />
                  <Button variant="compact" onClick={async () => {
                    const res = await apiClient(`/cms-admin/media/${m._id}`, { method: 'PATCH', body: JSON.stringify({ isArchived: true }) });
                    if (res.success) { showToast('success', 'Media archived.'); loadSectionData('media'); }
                  }}>Archive</Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {subTab === 'catalogue' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Services & Pricing (Catalogue CMS)</h2>
          <form className="grid sm:grid-cols-3 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiClient('/catalogue/admin', {
              method: 'POST',
              body: JSON.stringify({
                title: catTitle,
                categoryName: catCategoryName,
                shortDescription: catShortDesc,
                detailedDescription: catDetailedDesc || catShortDesc,
                pricingModel: catPricingModel,
                price: catPrice ? Number(catPrice) : undefined,
                status: catStatus,
              }),
            });
            if (res.success) { showToast('success', 'Catalogue service saved.'); setCatTitle(''); setCatShortDesc(''); setCatDetailedDesc(''); setCatPrice(''); loadSectionData('catalogue'); }
            else showToast('error', res.error?.message || 'Failed.');
          }}>
            <input required value={catTitle} onChange={(e) => setCatTitle(e.target.value)} placeholder="Service title *" className="lp-input" />
            <input required value={catCategoryName} onChange={(e) => setCatCategoryName(e.target.value)} placeholder="Category name *" className="lp-input" />
            <select value={catPricingModel} onChange={(e) => setCatPricingModel(e.target.value as 'FIXED' | 'STARTING_FROM' | 'QUOTATION')} className="lp-input">
              <option value="FIXED">Fixed Price</option>
              <option value="STARTING_FROM">Starting From</option>
              <option value="QUOTATION">Custom Quotation</option>
            </select>
            <input type="number" min={0} value={catPrice} onChange={(e) => setCatPrice(e.target.value)} placeholder="Price (INR)" className="lp-input" />
            <select value={catStatus} onChange={(e) => setCatStatus(e.target.value as 'ACTIVE' | 'INACTIVE')} className="lp-input">
              <option value="ACTIVE">Published (ACTIVE)</option>
              <option value="INACTIVE">Unpublished (INACTIVE)</option>
            </select>
            <Button type="submit" variant="primary">Add Catalogue Service</Button>
            <input required minLength={10} value={catShortDesc} onChange={(e) => setCatShortDesc(e.target.value)} placeholder="Short description (min 10 chars) *" className="lp-input sm:col-span-3" />
            <textarea rows={2} value={catDetailedDesc} onChange={(e) => setCatDetailedDesc(e.target.value)} placeholder="Detailed description" className="lp-input sm:col-span-3" />
          </form>

          <div className="space-y-2">
            {catalogueItems.map((item) => (
              <div key={item._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[var(--lp-inverse)]">{item.title} ({item.categoryName})</p>
                  <p className="text-[var(--lp-muted)]">
                    {item.pricingModel ? `${item.pricingModel}${item.price !== undefined ? ` · ${item.currency || 'INR'} ${item.price}` : ''}` : 'No pricing set'} · {item.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="compact" onClick={async () => {
                    const next = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
                    const res = await apiClient(`/catalogue/admin/${item._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                    if (res.success) { showToast('success', `Updated to ${next}`); loadSectionData('catalogue'); }
                  }}>{item.status === 'ACTIVE' ? 'Unpublish' : 'Publish'}</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'blog' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Blog, Insights & Announcements</h2>
          <form className="grid sm:grid-cols-2 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiClient('/cms-admin/blog', {
              method: 'POST',
              body: JSON.stringify({
                title: blogTitle,
                excerpt: blogExcerpt,
                content: blogContent,
                type: blogType,
                category: blogCategory,
                authorName: blogAuthor,
                featuredImageUrl: blogImage || undefined,
                status: 'PUBLISHED',
              }),
            });
            if (res.success) { showToast('success', 'Article published.'); setBlogTitle(''); setBlogExcerpt(''); setBlogContent(''); loadSectionData('blog'); }
            else showToast('error', res.error?.message || 'Failed.');
          }}>
            <input required minLength={3} value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} placeholder="Article title *" className="lp-input" />
            <input required minLength={2} value={blogAuthor} onChange={(e) => setBlogAuthor(e.target.value)} placeholder="Author name *" className="lp-input" />
            <select value={blogType} onChange={(e) => setBlogType(e.target.value as 'ARTICLE' | 'INSIGHT' | 'NEWS' | 'ANNOUNCEMENT')} className="lp-input">
              <option value="ARTICLE">Article</option>
              <option value="INSIGHT">Insight</option>
              <option value="NEWS">Company News</option>
              <option value="ANNOUNCEMENT">Announcement</option>
            </select>
            <input value={blogCategory} onChange={(e) => setBlogCategory(e.target.value)} placeholder="Category" className="lp-input" />
            <input value={blogImage} onChange={(e) => setBlogImage(e.target.value)} placeholder="Featured image URL (optional)" className="lp-input sm:col-span-2" />
            <input required minLength={10} value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} placeholder="Short excerpt (min 10 chars) *" className="lp-input sm:col-span-2" />
            <textarea required minLength={20} rows={3} value={blogContent} onChange={(e) => setBlogContent(e.target.value)} placeholder="Article content (min 20 chars) *" className="lp-input sm:col-span-2" />
            <div><Button type="submit" variant="primary">Create & Publish Article</Button></div>
          </form>

          <div className="space-y-2">
            {blogPosts.map((p) => (
              <div key={p._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[var(--lp-inverse)]">{p.title}</p>
                  <p className="text-[var(--lp-muted)]">{p.type} · {p.category} · {p.authorName} · {p.status}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="compact" onClick={async () => {
                    const next = p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
                    const res = await apiClient(`/cms-admin/blog/${p._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                    if (res.success) { showToast('success', `Marked ${next}`); loadSectionData('blog'); }
                  }}>{p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</Button>
                  <Button variant="compact" onClick={async () => {
                    const res = await apiClient(`/cms-admin/blog/${p._id}`, { method: 'PATCH', body: JSON.stringify({ status: 'ARCHIVED' }) });
                    if (res.success) { showToast('success', 'Archived'); loadSectionData('blog'); }
                  }}>Archive</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'careers' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Careers & Internships CMS</h2>
          <form className="grid sm:grid-cols-3 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiClient('/cms-admin/careers', {
              method: 'POST',
              body: JSON.stringify({
                title: jobTitle,
                department: jobDept,
                employmentType: jobType,
                location: jobLocation,
                experienceRequired: jobExp,
                description: jobDesc,
                status: 'PUBLISHED',
              }),
            });
            if (res.success) { showToast('success', 'Career opening published.'); setJobTitle(''); setJobDesc(''); loadSectionData('careers'); }
            else showToast('error', res.error?.message || 'Failed.');
          }}>
            <input required minLength={3} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Job / Internship title *" className="lp-input" />
            <input required value={jobDept} onChange={(e) => setJobDept(e.target.value)} placeholder="Department *" className="lp-input" />
            <select value={jobType} onChange={(e) => setJobType(e.target.value as 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT')} className="lp-input">
              <option value="FULL_TIME">Full Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
            </select>
            <input required value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} placeholder="Location *" className="lp-input" />
            <input required value={jobExp} onChange={(e) => setJobExp(e.target.value)} placeholder="Experience *" className="lp-input" />
            <Button type="submit" variant="primary">Publish Opening</Button>
            <textarea required minLength={20} rows={3} value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} placeholder="Role description (min 20 chars) *" className="lp-input sm:col-span-3" />
          </form>

          <div className="space-y-2">
            {careers.map((c) => (
              <div key={c._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[var(--lp-inverse)]">{c.title}</p>
                  <p className="text-[var(--lp-muted)]">{c.employmentType} · {c.department} · {c.location} · {c.status}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="compact" onClick={async () => {
                    const next = c.status === 'PUBLISHED' ? 'CLOSED' : 'PUBLISHED';
                    const res = await apiClient(`/cms-admin/careers/${c._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                    if (res.success) { showToast('success', `Marked ${next}`); loadSectionData('careers'); }
                  }}>{c.status === 'PUBLISHED' ? 'Close' : 'Publish'}</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'applications' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Submitted Job Applications ({applications.length})</h2>
          {applications.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No applications received yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div key={app._id} className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[var(--lp-inverse)]">{app.applicantName} — {app.openingTitle}</span>
                    <StatusBadge tone={app.status === 'SHORTLISTED' ? 'accent' : 'neutral'}>{app.status}</StatusBadge>
                  </div>
                  <p className="text-[var(--lp-muted)]">{app.email} · {app.phone} · {app.qualifications} ({app.experience})</p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`${getApiBaseUrl()}/cms-admin/applications/${app._id}/resume`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-bold text-[var(--lp-inverse)]"
                    >
                      Download Resume ({app.resumeFileName})
                    </a>
                    {(['SHORTLISTED', 'INTERVIEW', 'REJECTED', 'ARCHIVED'] as const).map((st) => (
                      <Button key={st} variant="compact" onClick={async () => {
                        const res = await apiClient(`/cms-admin/applications/${app._id}`, { method: 'PATCH', body: JSON.stringify({ status: st }) });
                        if (res.success) { showToast('success', `Marked ${st}`); loadSectionData('applications'); }
                      }}>{st}</Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {subTab === 'partners' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Clients & Strategic Partners</h2>
          <form className="grid sm:grid-cols-2 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiClient('/cms-admin/partners', {
              method: 'POST',
              body: JSON.stringify({
                name: partnerName,
                type: partnerType,
                description: partnerDesc,
                logoUrl: partnerLogo || undefined,
                websiteUrl: partnerUrl || undefined,
                status: 'PUBLISHED',
              }),
            });
            if (res.success) { showToast('success', 'Partner published.'); setPartnerName(''); setPartnerDesc(''); setPartnerLogo(''); setPartnerUrl(''); loadSectionData('partners'); }
            else showToast('error', res.error?.message || 'Failed.');
          }}>
            <input required value={partnerName} onChange={(e) => setPartnerName(e.target.value)} placeholder="Client / Partner name *" className="lp-input" />
            <select value={partnerType} onChange={(e) => setPartnerType(e.target.value as 'CLIENT' | 'PARTNER' | 'ALLIANCE' | 'COLLABORATION')} className="lp-input">
              <option value="CLIENT">Client</option>
              <option value="PARTNER">Business Partner</option>
              <option value="ALLIANCE">Strategic Alliance</option>
              <option value="COLLABORATION">Collaboration</option>
            </select>
            <input value={partnerLogo} onChange={(e) => setPartnerLogo(e.target.value)} placeholder="Logo URL (from Media Library)" className="lp-input" />
            <input value={partnerUrl} onChange={(e) => setPartnerUrl(e.target.value)} placeholder="Website URL (https://...)" className="lp-input" />
            <textarea required rows={2} value={partnerDesc} onChange={(e) => setPartnerDesc(e.target.value)} placeholder="Description *" className="lp-input sm:col-span-2" />
            <div><Button type="submit" variant="primary">Add & Publish</Button></div>
          </form>

          <div className="space-y-2">
            {partners.map((pt) => (
              <div key={pt._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span><strong>{pt.name}</strong> ({pt.type}) · {pt.status}</span>
                <div className="flex gap-2">
                  <Button variant="compact" onClick={async () => {
                    const next = pt.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
                    const res = await apiClient(`/cms-admin/partners/${pt._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                    if (res.success) { showToast('success', `Marked ${next}`); loadSectionData('partners'); }
                  }}>{pt.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'testimonials' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Company Testimonials & Success Stories</h2>
          <form className="grid sm:grid-cols-2 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiClient('/cms-admin/testimonials', {
              method: 'POST',
              body: JSON.stringify({
                authorName: testAuthor,
                authorRole: testRole || undefined,
                companyName: testCompany || undefined,
                quote: testQuote,
                rating: Number(testRating) || undefined,
                status: 'PUBLISHED',
              }),
            });
            if (res.success) { showToast('success', 'Testimonial published.'); setTestAuthor(''); setTestQuote(''); loadSectionData('testimonials'); }
            else showToast('error', res.error?.message || 'Failed.');
          }}>
            <input required value={testAuthor} onChange={(e) => setTestAuthor(e.target.value)} placeholder="Customer name *" className="lp-input" />
            <input value={testRole} onChange={(e) => setTestRole(e.target.value)} placeholder="Role / Title" className="lp-input" />
            <input value={testCompany} onChange={(e) => setTestCompany(e.target.value)} placeholder="Company name" className="lp-input" />
            <select value={testRating} onChange={(e) => setTestRating(e.target.value)} className="lp-input">
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
            </select>
            <textarea required minLength={10} rows={2} value={testQuote} onChange={(e) => setTestQuote(e.target.value)} placeholder="Approved testimonial quote *" className="lp-input sm:col-span-2" />
            <div><Button type="submit" variant="primary">Publish Testimonial</Button></div>
          </form>

          <div className="space-y-2">
            {testimonials.map((t) => (
              <div key={t._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span><strong>{t.authorName}</strong>: &ldquo;{t.quote.slice(0, 80)}...&rdquo; ({t.status})</span>
                <Button variant="compact" onClick={async () => {
                  const next = t.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
                  const res = await apiClient(`/cms-admin/testimonials/${t._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                  if (res.success) { showToast('success', `Marked ${next}`); loadSectionData('testimonials'); }
                }}>{t.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'reviews' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Marketplace Provider Review Moderation</h2>
          {providerReviews.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No provider reviews found.</p>
          ) : (
            <div className="space-y-2">
              {providerReviews.map((r) => (
                <div key={r._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[var(--lp-inverse)]">{r.serviceId?.title || 'Service'} — {r.overallRating}/5 ({r.status})</p>
                    <p className="text-[var(--lp-muted)]">{r.comment}</p>
                  </div>
                  <div className="flex gap-2">
                    {(['PUBLISHED', 'HIDDEN', 'REMOVED'] as const).map((st) => (
                      <Button key={st} variant="compact" onClick={async () => {
                        const res = await apiClient(`/marketplace-admin/reviews/${r._id}/moderate`, { method: 'PATCH', body: JSON.stringify({ status: st }) });
                        if (res.success) { showToast('success', `Review marked ${st}`); loadSectionData('reviews'); }
                      }}>{st}</Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {subTab === 'faqs' && (
        <Card className="p-6 space-y-5 bg-[var(--lp-background)]">
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">FAQs CMS</h2>
          <form className="grid sm:grid-cols-2 gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiClient('/cms-admin/faqs', {
              method: 'POST',
              body: JSON.stringify({ question: faqQ, answer: faqA, category: faqCat, showOnHome: faqHome, status: 'PUBLISHED' }),
            });
            if (res.success) { showToast('success', 'FAQ published.'); setFaqQ(''); setFaqA(''); loadSectionData('faqs'); }
            else showToast('error', res.error?.message || 'Failed.');
          }}>
            <input required minLength={5} value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="Question *" className="lp-input sm:col-span-2" />
            <input required value={faqCat} onChange={(e) => setFaqCat(e.target.value)} placeholder="Category *" className="lp-input" />
            <label className="flex items-center gap-2 text-xs font-bold">
              <input type="checkbox" checked={faqHome} onChange={(e) => setFaqHome(e.target.checked)} />
              Show on Home Page
            </label>
            <textarea required minLength={5} rows={2} value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Answer *" className="lp-input sm:col-span-2" />
            <div><Button type="submit" variant="primary">Add & Publish FAQ</Button></div>
          </form>

          <div className="space-y-2">
            {faqs.map((f) => (
              <div key={f._id} className="p-3 rounded-xl border border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[var(--lp-inverse)]">{f.question}</p>
                  <p className="text-[var(--lp-muted)]">{f.category} · {f.showOnHome ? 'Home + FAQs' : 'FAQs only'} · {f.status}</p>
                </div>
                <Button variant="compact" onClick={async () => {
                  const next = f.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
                  const res = await apiClient(`/cms-admin/faqs/${f._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                  if (res.success) { showToast('success', `Marked ${next}`); loadSectionData('faqs'); }
                }}>{f.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'legal' && (
        <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Legal Policies CMS</h2>
            <div className="flex gap-2">
              <Button variant={legalType === 'privacy' ? 'primary' : 'outline'} onClick={() => setLegalType('privacy')}>Privacy Policy</Button>
              <Button variant={legalType === 'terms' ? 'primary' : 'outline'} onClick={() => setLegalType('terms')}>Terms of Service</Button>
            </div>
          </div>
          <p className="text-xs text-[var(--lp-muted)]">
            Status: <strong>{legalStatus}</strong> · Published Version: <strong>v{legalVersion}</strong>
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="lp-label">Policy Title</label>
              <input value={legalTitle} onChange={(e) => setLegalTitle(e.target.value)} className="lp-input" />
            </div>
            <div>
              <label className="lp-label">Effective Date</label>
              <input type="date" value={legalEffective} onChange={(e) => setLegalEffective(e.target.value)} className="lp-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="lp-label">Draft Sections JSON (array of {`{ heading, body }`})</label>
              <textarea rows={6} value={legalSectionsJson} onChange={(e) => setLegalSectionsJson(e.target.value)} className="lp-input font-mono text-xs" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['SAVE_DRAFT', 'SUBMIT_APPROVAL', 'PUBLISH'] as const).map((action) => (
              <Button
                key={action}
                variant={action === 'PUBLISH' ? 'primary' : 'outline'}
                onClick={async () => {
                  try {
                    const draftSections = JSON.parse(legalSectionsJson);
                    const res = await apiClient(`/cms-admin/legal/${legalType}`, {
                      method: 'PUT',
                      body: JSON.stringify({
                        title: legalTitle,
                        effectiveDate: legalEffective || null,
                        draftSections,
                        action,
                      }),
                    });
                    if (res.success) { showToast('success', `Legal policy action (${action}) succeeded.`); loadSectionData('legal'); }
                    else showToast('error', res.error?.message || 'Failed.');
                  } catch {
                    showToast('error', 'Invalid JSON format in policy sections.');
                  }
                }}
              >
                {action === 'SAVE_DRAFT' ? 'Save Draft' : action === 'SUBMIT_APPROVAL' ? 'Submit for Approval' : 'Publish Approved Version'}
              </Button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
