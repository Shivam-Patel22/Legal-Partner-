'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ShieldCheck,
  MapPin,
  Globe,
  Mail,
  Clock,
  ArrowLeft,
  ArrowRight,
  Star,
  Users,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface CompanyProfile {
  _id: string;
  name: string;
  slug: string;
  legalEntityType: string;
  introduction?: string;
  description?: string;
  headquarters: string;
  locations: string[];
  contactEmail: string;
  contactPhone?: string;
  website?: string;
  practiceAreas: string[];
  teamMembers: Array<{ name: string; title: string; practiceArea?: string; bio?: string }>;
  operatingHours?: string;
  verificationStatus: string;
  ratingAverage: number;
  ratingCount: number;
}

interface CompanyService {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryText?: string;
  estimatedDeliveryDays?: number;
  categoryId?: { name: string };
}

interface CompanyReview {
  _id: string;
  overallRating: number;
  comment: string;
  createdAt: string;
  customerId?: { fullName: string };
  serviceId?: { title: string; slug: string };
}

export default function CompanyProfilePage() {
  const params = useParams<{ slug: string }>();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [services, setServices] = useState<CompanyService[]>([]);
  const [reviews, setReviews] = useState<CompanyReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    apiClient<{
      company: CompanyProfile;
      services: CompanyService[];
      reviews: CompanyReview[];
    }>(`/companies/${params.slug}`)
      .then((res) => {
        if (res.success && res.data?.company) {
          setCompany(res.data.company);
          setServices(res.data.services || []);
          setReviews(res.data.reviews || []);
        } else {
          setError(res.error?.message || 'Company profile not found.');
        }
      })
      .finally(() => setLoading(false));
  }, [params?.slug]);

  return (
    <div className="lp-editorial min-h-screen flex flex-col">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)] hover:text-[var(--lp-primary-highlight)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back to Law Firms
        </Link>

        {loading ? (
          <div className="h-80 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 animate-pulse" />
        ) : error || !company ? (
          <Card className="p-10 text-center space-y-3">
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Provider Not Found</h1>
            <p className="text-sm text-[var(--lp-text)]">{error}</p>
            <Link href="/companies">
              <Button variant="primary">Browse Verified Providers</Button>
            </Link>
          </Card>
        ) : (
          <>
            {/* Header Card */}
            <Card className="p-6 sm:p-8 bg-[var(--lp-surface)] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="accent">
                      <ShieldCheck className="w-3 h-3" /> Verified Provider
                    </StatusBadge>
                    <StatusBadge tone="neutral">{company.legalEntityType}</StatusBadge>
                  </div>
                  <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)]">
                    {company.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[var(--lp-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {company.headquarters}
                    </span>
                    {company.website && (
                      <span className="inline-flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" /> {company.website}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {company.contactEmail}
                    </span>
                    {company.operatingHours && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {company.operatingHours}
                      </span>
                    )}
                  </div>
                </div>

                {company.ratingCount > 0 && (
                  <div className="px-4 py-2.5 rounded-xl bg-[var(--lp-background)] border border-[var(--lp-border)] text-center">
                    <div className="inline-flex items-center gap-1 text-lg font-bold text-[var(--lp-inverse)]">
                      <Star className="w-4 h-4 fill-current text-[var(--lp-primary-highlight)]" />
                      {company.ratingAverage.toFixed(1)}
                    </div>
                    <p className="text-[11px] text-[var(--lp-muted)]">{company.ratingCount} reviews</p>
                  </div>
                )}
              </div>

              {company.introduction && (
                <p className="text-base text-[var(--lp-inverse)] font-medium">{company.introduction}</p>
              )}
              {company.description && (
                <p className="text-sm text-[var(--lp-text)] whitespace-pre-line leading-relaxed">
                  {company.description}
                </p>
              )}

              {company.practiceAreas.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {company.practiceAreas.map((area) => (
                    <span
                      key={area}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--lp-background)] border border-[var(--lp-border)] text-[var(--lp-inverse)]"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              )}
            </Card>

            {/* Published Services */}
            <section className="space-y-4">
              <h2 className="lp-font-serif text-2xl sm:text-3xl text-[var(--lp-inverse)]">
                Services Offered ({services.length})
              </h2>
              {services.length === 0 ? (
                <Card className="p-6 text-sm text-[var(--lp-muted)] bg-[var(--lp-background)]">
                  This provider has no active service listings published yet.
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {services.map((svc) => (
                    <Card key={svc._id} interactive className="p-5 flex flex-col justify-between gap-4 bg-[var(--lp-background)]">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          {svc.categoryId?.name && <StatusBadge tone="neutral">{svc.categoryId.name}</StatusBadge>}
                          <span className="text-xs font-bold text-[var(--lp-accent)]">
                            {svc.pricingModel === 'QUOTATION' || svc.price === undefined
                              ? 'Custom Quote'
                              : `${svc.currency} ${svc.price.toLocaleString()}`}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[var(--lp-inverse)]">{svc.title}</h3>
                        <p className="text-sm text-[var(--lp-text)] line-clamp-2">{svc.shortDescription}</p>
                      </div>
                      <Link href={`/services/${svc.slug}`}>
                        <Button variant="primary" className="w-full" trailingIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                          Book Service
                        </Button>
                      </Link>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {/* Team Members */}
            {company.teamMembers.length > 0 && (
              <section className="space-y-4">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[var(--lp-accent)]" /> Team & Legal Experts
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {company.teamMembers.map((member, idx) => (
                    <Card key={idx} className="p-5 space-y-1.5 bg-[var(--lp-background)]">
                      <h3 className="text-base font-bold text-[var(--lp-inverse)]">{member.name}</h3>
                      <p className="text-xs font-semibold text-[var(--lp-primary-highlight)]">{member.title}</p>
                      {member.practiceArea && (
                        <p className="text-xs text-[var(--lp-muted)]">{member.practiceArea}</p>
                      )}
                      {member.bio && <p className="text-sm text-[var(--lp-text)] pt-1">{member.bio}</p>}
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Reviews */}
            {reviews.length > 0 && (
              <section className="space-y-4">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Client Reviews</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reviews.map((rev) => (
                    <Card key={rev._id} className="p-5 space-y-2 bg-[var(--lp-background)]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--lp-inverse)]">
                          {rev.customerId?.fullName || 'Verified Client'}
                        </span>
                        <span className="font-bold text-[var(--lp-accent)]">{rev.overallRating} / 5</span>
                      </div>
                      {rev.serviceId?.title && (
                        <p className="text-[11px] text-[var(--lp-muted)]">Service: {rev.serviceId.title}</p>
                      )}
                      <p className="text-sm text-[var(--lp-text)]">{rev.comment}</p>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
