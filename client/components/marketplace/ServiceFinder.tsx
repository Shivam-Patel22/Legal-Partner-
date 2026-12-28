'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

export interface FinderCatalogueItem {
  _id: string;
  title: string;
  slug: string;
  categoryName: string;
  shortDescription: string;
  pricingModel?: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency?: string;
  providerCount: number;
}

export interface FinderServiceItem {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  categoryId?: { _id: string; name: string; slug: string };
  companyId?: {
    _id: string;
    name: string;
    slug: string;
    headquarters: string;
    verificationStatus: string;
  };
}

interface NeedOption {
  id: string;
  label: string;
  keywords: string[];
}

const NEED_OPTIONS: NeedOption[] = [
  { id: 'company', label: 'Register a new company', keywords: ['company', 'incorporation', 'registration', 'llp', 'startup'] },
  { id: 'contract', label: 'Draft or review a contract', keywords: ['contract', 'agreement', 'nda', 'drafting', 'review'] },
  { id: 'tax', label: 'Manage tax and compliance', keywords: ['gst', 'tax', 'compliance', 'roc', 'statutory'] },
  { id: 'ip', label: 'Protect intellectual property', keywords: ['trademark', 'patent', 'copyright', 'intellectual property', 'ip'] },
  { id: 'hr', label: 'Handle employment & HR matters', keywords: ['employment', 'labour', 'hr', 'policy', 'employee'] },
  { id: 'dispute', label: 'Resolve a commercial dispute', keywords: ['notice', 'dispute', 'arbitration', 'mediation', 'litigation'] },
  { id: 'privacy', label: 'Data privacy & tech contracts', keywords: ['privacy', 'data', 'dpdp', 'technology'] },
  { id: 'advisory', label: 'Startup & business legal advice', keywords: ['startup', 'founder', 'investment', 'fundraising', 'advisory'] },
];

interface ServiceFinderProps {
  catalogue: FinderCatalogueItem[];
  services: FinderServiceItem[];
}

export function ServiceFinder({ catalogue, services }: ServiceFinderProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedNeed, setSelectedNeed] = useState<string>('');
  const [stage, setStage] = useState<string>('NEW');
  const [city, setCity] = useState<string>('');
  const [helpMode, setHelpMode] = useState(false);
  const [backendRecs, setBackendRecs] = useState<
    Array<{
      kind: string;
      title: string;
      subtitle?: string;
      suggestedAction: string;
      explanation: string;
    }>
  >([]);

  const mapNeedToArea = (needId: string) => {
    if (needId === 'startup') return 'COMPANY_SETUP';
    if (needId === 'tax' || needId === 'compliance') return 'COMPLIANCE_TAX';
    if (needId === 'contracts') return 'CONTRACTS';
    if (needId === 'trademark') return 'IP_TRADEMARK';
    if (needId === 'employment') return 'EMPLOYMENT';
    if (needId === 'property') return 'PROPERTY';
    if (needId === 'disputes') return 'DISPUTE_LITIGATION';
    return 'OTHER';
  };

  const evaluateRecommendations = async () => {
    setStep(3);
    const res = await apiClient<{
      recommendations: Array<{
        kind: string;
        title: string;
        subtitle?: string;
        suggestedAction: string;
        explanation: string;
      }>;
    }>('/recommendations/evaluate', {
      method: 'POST',
      body: JSON.stringify({
        userType: stage === 'INDIVIDUAL' ? 'INDIVIDUAL' : stage === 'NEW' ? 'STARTUP' : 'SME',
        needArea: mapNeedToArea(selectedNeed),
        urgency: 'THIS_WEEK',
        budgetBand: 'FLEXIBLE',
        city: city.trim() || undefined,
      }),
    });
    if (res.success && res.data?.recommendations) {
      setBackendRecs(res.data.recommendations);
    }
  };

  const activeNeed = NEED_OPTIONS.find((n) => n.id === selectedNeed);

  const matches = useMemo(() => {
    if (!activeNeed) return { catMatches: [] as FinderCatalogueItem[], svcMatches: [] as FinderServiceItem[] };
    const kws = activeNeed.keywords;
    const scoreText = (text: string) => {
      const lower = text.toLowerCase();
      return kws.reduce((sum, kw) => (lower.includes(kw) ? sum + 1 : sum), 0);
    };

    const catMatches = catalogue
      .map((c) => ({ item: c, score: scoreText(`${c.title} ${c.categoryName} ${c.shortDescription}`) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.item);

    const cityLower = city.trim().toLowerCase();
    const svcMatches = services
      .map((s) => {
        let score = scoreText(`${s.title} ${s.categoryId?.name || ''} ${s.shortDescription}`);
        if (cityLower && (s.companyId?.headquarters || '').toLowerCase().includes(cityLower)) {
          score += 2;
        }
        if (stage === 'NEW' && s.title.toLowerCase().includes('registration')) score += 1;
        return { item: s, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.item);

    return { catMatches, svcMatches };
  }, [activeNeed, catalogue, services, city, stage]);

  const startWizard = (guided: boolean) => {
    setHelpMode(guided);
    setStep(1);
    setOpen(true);
  };

  return (
    <Card className="p-5 sm:p-6 border border-[var(--lp-border)] bg-[var(--lp-surface)]/55 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--lp-primary-highlight)]">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            Guided Discovery
          </p>
          <h2 className="lp-font-serif text-xl sm:text-2xl text-[var(--lp-inverse)]">
            Find the Right Legal Service for Your Needs
          </h2>
          <p className="text-sm text-[var(--lp-muted)]">
            Tell us what you need help with, and discover relevant legal services and professionals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Button variant="primary" onClick={() => startWizard(false)} icon={<Compass className="w-4 h-4" />}>
            Start Service Finder
          </Button>
          <Button variant="outline" onClick={() => startWizard(true)} icon={<Sparkles className="w-4 h-4" />}>
            Help Me Choose
          </Button>
        </div>
      </div>

      {open && (
        <div className="pt-4 border-t border-[var(--lp-border)] space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--lp-muted)]">
              <span className={step >= 1 ? 'text-[var(--lp-accent)]' : ''}>1. Need</span>
              <span>→</span>
              <span className={step >= 2 ? 'text-[var(--lp-accent)]' : ''}>2. Context</span>
              <span>→</span>
              <span className={step === 3 ? 'text-[var(--lp-accent)]' : ''}>3. Matches</span>
              {helpMode && <StatusBadge tone="accent">Guided Match</StatusBadge>}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close service finder"
              className="p-1.5 rounded-lg border border-[var(--lp-border)] text-[var(--lp-muted)] hover:text-[var(--lp-inverse)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm font-bold text-[var(--lp-inverse)]">
                {helpMode
                  ? 'Which situation sounds closest to what you need right now?'
                  : 'What would you like help with?'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {NEED_OPTIONS.map((opt) => {
                  const active = selectedNeed === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedNeed(opt.id)}
                      className={`text-left p-3 rounded-lg border text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--lp-accent)] text-white border-[var(--lp-accent)]'
                          : 'bg-[var(--lp-card)] text-[var(--lp-inverse)] border-[var(--lp-border)] hover:border-[var(--lp-accent)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  disabled={!selectedNeed}
                  onClick={() => setStep(2)}
                  trailingIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continue
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="lp-label mb-1.5">Business Stage</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className="lp-input"
                  >
                    <option value="NEW">Starting a new business</option>
                    <option value="OPERATING">Existing registered business</option>
                    <option value="INDIVIDUAL">Individual / Personal requirement</option>
                  </select>
                </div>
                <div>
                  <label className="lp-label mb-1.5">Preferred City (Optional)</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai, Ahmedabad, Bengaluru"
                    className="lp-input"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Button variant="outline" onClick={() => setStep(1)} icon={<ArrowLeft className="w-4 h-4" />}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  onClick={evaluateRecommendations}
                  trailingIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Show Matching Services
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-[var(--lp-muted)]">
                Rule-based matches for <strong>{activeNeed?.label}</strong>
                {city.trim() ? ` near ${city.trim()}` : ''}. This is a service discovery aid, not legal advice.
              </p>

              {matches.catMatches.length === 0 && matches.svcMatches.length === 0 ? (
                <p className="text-sm text-[var(--lp-muted)]">
                  No direct matches found in the current catalogue. Try browsing all services below.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {matches.svcMatches.map((svc) => (
                    <div
                      key={svc._id}
                      className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-card)] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[var(--lp-muted)]">{svc.categoryId?.name || 'Legal Service'}</span>
                          <span className="font-bold text-[var(--lp-accent)]">
                            {svc.pricingModel === 'QUOTATION' || svc.price === undefined
                              ? 'Custom Quote'
                              : `${svc.currency} ${svc.price.toLocaleString()}`}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[var(--lp-inverse)]">{svc.title}</p>
                        <p className="text-xs text-[var(--lp-text)] line-clamp-2">{svc.shortDescription}</p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--lp-muted)] pt-1">
                          {svc.companyId?.name && (
                            <span className="inline-flex items-center gap-1">
                              {svc.companyId.verificationStatus === 'VERIFIED' && (
                                <ShieldCheck className="w-3.5 h-3.5 text-[var(--lp-accent)]" />
                              )}
                              {svc.companyId.name}
                            </span>
                          )}
                          {svc.companyId?.headquarters && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {svc.companyId.headquarters}
                            </span>
                          )}
                        </div>
                      </div>
                      <Link href={`/services/${svc.slug}`}>
                        <Button variant="compact" className="w-full">
                          View Details
                        </Button>
                      </Link>
                    </div>
                  ))}
                  {matches.svcMatches.length === 0 &&
                    matches.catMatches.map((cat) => (
                      <div
                        key={cat._id}
                        className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-card)] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lp-accent)]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Matches your need
                          </span>
                          <p className="text-sm font-bold text-[var(--lp-inverse)]">{cat.title}</p>
                          <p className="text-xs text-[var(--lp-text)] line-clamp-2">{cat.shortDescription}</p>
                        </div>
                        <Link href={`/services/${cat.slug}`}>
                          <Button variant="compact" className="w-full">
                            Explore Service
                          </Button>
                        </Link>
                      </div>
                    ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="outline" onClick={() => setStep(2)} icon={<ArrowLeft className="w-4 h-4" />}>
                  Edit Answers
                </Button>
                <div className="flex flex-wrap gap-2">
                  {backendRecs.some((r) => r.suggestedAction === 'OPEN_COMPLIANCE_CALENDAR') && (
                    <Link href="/workspace?tab=compliance">
                      <Button variant="outline">
                        Open Compliance Calendar
                      </Button>
                    </Link>
                  )}
                  <Link href="/workspace?tab=engagements">
                    <Button variant="primary">
                      Post Custom Requirement
                    </Button>
                  </Link>
                  <Button variant="ghost" onClick={() => setOpen(false)}>
                    Done
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
