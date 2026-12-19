'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  FileText,
  ArrowLeft,
  Star,
  MapPin,
  Upload,
  X,
  Bookmark,
  ArrowLeftRight,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useServiceLists } from '@/lib/useServiceLists';
import { CompareBar } from '@/components/marketplace/CompareBar';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Stepper } from '@/components/reactbits/Stepper';
import { SpecularButton } from '@/components/reactbits/SpecularButton';

interface ServiceDetail {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  detailedDescription: string;
  scopeOfWork: string[];
  deliverables: string[];
  customerRequirements: string[];
  requiredDocuments: string[];
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  faqs: Array<{ question: string; answer: string }>;
  ratingAverage: number;
  ratingCount: number;
  categoryId?: { name: string; slug: string };
  subcategoryId?: { name: string; slug: string };
  companyId?: {
    _id: string;
    name: string;
    slug: string;
    headquarters: string;
    locations: string[];
    introduction?: string;
    verificationStatus: string;
    ratingAverage?: number;
    ratingCount?: number;
  };
}

interface ReviewItem {
  _id: string;
  overallRating: number;
  comment: string;
  createdAt: string;
  customerId?: { fullName: string };
  providerResponse?: { text: string };
}

interface CatalogueDetail {
  _id: string;
  title: string;
  slug: string;
  categoryName: string;
  shortDescription: string;
  detailedDescription: string;
  subServices: string[];
  scopeOfWork: string[];
  deliverables: string[];
  typicalRequirements: string[];
  faqs: Array<{ question: string; answer: string }>;
}

interface CatalogueProviderOffering {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  companyId?: {
    name: string;
    slug: string;
    headquarters: string;
    verificationStatus: string;
  };
}

export default function ServiceDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { recordRecent, toggleSave, isSaved, toggleCompare, isCompared } = useServiceLists();
  const [catalogueService, setCatalogueService] = useState<CatalogueDetail | null>(null);
  const [providerOfferings, setProviderOfferings] = useState<CatalogueProviderOffering[]>([]);
  const [enquiryForm, setEnquiryForm] = useState({ name: '', email: '', phone: '', requirements: '' });
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquiryResult, setEnquiryResult] = useState('');
  const [service, setService] = useState<ServiceDetail | null>(null);
  const [similarServices, setSimilarServices] = useState<ServiceDetail[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking stepper modal state
  const [bookingModalMode, setBookingModalMode] = useState<'BOOKING' | 'QUOTATION' | null>(null);
  const [bookingStep, setBookingStep] = useState(0);
  const [requirementsSummary, setRequirementsSummary] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [uploadedDocIds, setUploadedDocIds] = useState<Array<{ id: string; fileName: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccessCode, setBookingSuccessCode] = useState('');

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    setError('');
    setCatalogueService(null);
    setService(null);

    // Check Global Service Catalogue first, then fall back to individual provider ServiceListing
    apiClient<{
      catalogueService: CatalogueDetail;
      providerOfferings: CatalogueProviderOffering[];
    }>(`/catalogue/${params.slug}`)
      .then(async (catRes) => {
        if (catRes.success && catRes.data?.catalogueService) {
          const cat = catRes.data.catalogueService;
          const offs = catRes.data.providerOfferings || [];
          setCatalogueService(cat);
          setProviderOfferings(offs);
          const first = offs[0];
          recordRecent({
            id: cat._id,
            slug: cat.slug,
            title: cat.title,
            categoryName: cat.categoryName,
            providerName: first?.companyId?.name,
            verified: first?.companyId?.verificationStatus === 'VERIFIED',
            pricingModel: first?.pricingModel,
            price: first?.price,
            currency: first?.currency,
            timeline: first?.estimatedDeliveryText || (first?.estimatedDeliveryDays ? `${first.estimatedDeliveryDays} days` : undefined),
            location: first?.companyId?.headquarters,
            shortDescription: cat.shortDescription,
          });
          return;
        }
        const svcRes = await apiClient<{
          service: ServiceDetail;
          similarServices: ServiceDetail[];
          reviews: ReviewItem[];
        }>(`/services/${params.slug}`);
        if (svcRes.success && svcRes.data?.service) {
          const s = svcRes.data.service;
          setService(s);
          setSimilarServices(svcRes.data.similarServices || []);
          setReviews(svcRes.data.reviews || []);
          recordRecent({
            id: s._id,
            slug: s.slug,
            title: s.title,
            categoryName: s.categoryId?.name,
            providerName: s.companyId?.name,
            verified: s.companyId?.verificationStatus === 'VERIFIED',
            pricingModel: s.pricingModel,
            price: s.price,
            currency: s.currency,
            timeline: s.estimatedDeliveryText || (s.estimatedDeliveryDays ? `${s.estimatedDeliveryDays} days` : undefined),
            location: s.companyId?.headquarters,
            shortDescription: s.shortDescription,
          });
        } else {
          setError(svcRes.error?.message || 'Service not found.');
        }
      })
      .finally(() => setLoading(false));
  }, [params?.slug, recordRecent]);

  const openBookingModal = (mode: 'BOOKING' | 'QUOTATION') => {
    const rawUser = typeof window !== 'undefined' ? localStorage.getItem('lp_user') : null;
    if (!rawUser) {
      router.push(`/auth/login?redirect=${encodeURIComponent(`/services/${params.slug}`)}`);
      return;
    }
    setBookingStep(0);
    setBookingError('');
    setBookingSuccessCode('');
    setBookingModalMode(mode);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setBookingError('File size must be under 2 MB.');
      return;
    }
    setUploading(true);
    setBookingError('');
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = String(reader.result || '');
      const res = await apiClient<{ _id: string; fileName: string }>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          contentBase64: base64,
          visibility: 'BOOKING_PARTICIPANTS',
        }),
      });
      if (res.success && res.data) {
        setUploadedDocIds((prev) => [...prev, { id: res.data!._id, fileName: res.data!.fileName }]);
      } else {
        setBookingError(res.error?.message || 'Failed to upload document.');
      }
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const validateBookingStep = (stepIndex: number): string | null => {
    setBookingError('');
    if (stepIndex === 2 && requirementsSummary.trim().length < 10) {
      const msg = 'Please describe your legal requirements in at least 10 characters.';
      setBookingError(msg);
      return msg;
    }
    return null;
  };

  const handleSubmitBooking = async () => {
    if (!service || !bookingModalMode) return;
    if (requirementsSummary.trim().length < 10) {
      setBookingError('Please describe your legal requirements in at least 10 characters.');
      return;
    }
    setSubmitting(true);
    setBookingError('');

    const res = await apiClient<{ bookingCode: string }>('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        serviceId: service._id,
        requirementsSummary: requirementsSummary.trim(),
        customerDetails:
          contactPhone || organizationName
            ? { contactPhone: contactPhone || undefined, organizationName: organizationName || undefined }
            : undefined,
        documentIds: uploadedDocIds.map((d) => d.id),
        requestType: bookingModalMode,
      }),
    });

    if (res.success && res.data) {
      setBookingSuccessCode(res.data.bookingCode);
      setRequirementsSummary('');
      setUploadedDocIds([]);
    } else {
      setBookingError(res.error?.message || 'Could not submit booking request.');
    }
    setSubmitting(false);
  };

  return (
    <div className="lp-editorial min-h-screen flex flex-col">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10">
        <Link
          href="/services"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)] hover:text-[var(--lp-primary-highlight)] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back to Services
        </Link>

        {loading ? (
          <div className="h-96 rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 animate-pulse" />
        ) : catalogueService ? (
          (() => {
            const primaryOffering = providerOfferings[0];
            const showOverview =
              catalogueService.detailedDescription &&
              catalogueService.detailedDescription.trim() !==
                (catalogueService.shortDescription || '').trim();

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column — Service Information */}
                <div className="lg:col-span-8 space-y-6">
                  <Card className="p-6 sm:p-8 space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone="neutral">{catalogueService.categoryName}</StatusBadge>
                      {primaryOffering?.companyId?.verificationStatus === 'VERIFIED' && (
                        <StatusBadge tone="accent">
                          <ShieldCheck className="w-3 h-3" /> Verified Provider
                        </StatusBadge>
                      )}
                    </div>

                    <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)] leading-tight">
                      {catalogueService.title}
                    </h1>

                    <p className="text-base text-[var(--lp-text)] leading-relaxed">
                      {catalogueService.shortDescription || catalogueService.detailedDescription}
                    </p>

                    {showOverview && (
                      <div className="pt-4 border-t border-[var(--lp-border)]/40 space-y-3">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                          Service Overview
                        </h2>
                        <p className="text-sm text-[var(--lp-text)] whitespace-pre-line leading-relaxed">
                          {catalogueService.detailedDescription}
                        </p>
                      </div>
                    )}

                    {catalogueService.subServices.length > 0 && (
                      <div className="pt-4 border-t border-[var(--lp-border)]/40 space-y-2.5">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                          Included Sub-Services
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          {catalogueService.subServices.map((sub) => (
                            <span
                              key={sub}
                              className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--lp-surface)] border border-[var(--lp-border)] text-[var(--lp-inverse)]"
                            >
                              {sub}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>

                  {catalogueService.scopeOfWork.length > 0 && (
                    <Card className="p-6 space-y-3">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                        Scope of Work
                      </h2>
                      <ul className="space-y-2">
                        {catalogueService.scopeOfWork.map((s, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm text-[var(--lp-text)]">
                            <CheckCircle2 className="w-4 h-4 text-[var(--lp-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  )}

                  {(catalogueService.deliverables.length > 0 || catalogueService.typicalRequirements.length > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {catalogueService.deliverables.length > 0 && (
                        <Card className="p-6 space-y-3">
                          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                            Deliverables
                          </h2>
                          <ul className="space-y-2 text-sm text-[var(--lp-text)]">
                            {catalogueService.deliverables.map((d, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="font-bold text-[var(--lp-primary-highlight)]">•</span>
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        </Card>
                      )}
                      {catalogueService.typicalRequirements.length > 0 && (
                        <Card className="p-6 space-y-3">
                          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                            Typical Requirements
                          </h2>
                          <ul className="space-y-2 text-sm text-[var(--lp-text)]">
                            {catalogueService.typicalRequirements.map((r, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <FileText className="w-4 h-4 text-[var(--lp-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </Card>
                      )}
                    </div>
                  )}

                  {/* Companies Offering This Service / Enquiry Form */}
                  <section id="service-enquiry" className="space-y-4">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                      Verified Providers Offering This Service ({providerOfferings.length})
                    </h2>

                    {providerOfferings.length === 0 ? (
                      <Card className="p-6 space-y-4 bg-[var(--lp-surface)]/50">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[var(--lp-inverse)]">
                            No service providers available yet. You can submit a service enquiry.
                          </p>
                          <p className="text-xs text-[var(--lp-muted)]">
                            Submitting an enquiry records your interest and is not a confirmed booking.
                          </p>
                        </div>

                        {enquiryResult ? (
                          <p className="text-sm font-bold text-[var(--lp-accent)]">{enquiryResult}</p>
                        ) : (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setEnquirySubmitting(true);
                              const res = await apiClient(`/catalogue/${catalogueService.slug}/enquiry`, {
                                method: 'POST',
                                body: JSON.stringify(enquiryForm),
                              });
                              setEnquirySubmitting(false);
                              if (res.success) {
                                setEnquiryResult('Your service enquiry has been submitted.');
                                setEnquiryForm({ name: '', email: '', phone: '', requirements: '' });
                              }
                            }}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                          >
                            <input
                              required
                              placeholder="Your Name *"
                              value={enquiryForm.name}
                              onChange={(e) => setEnquiryForm((p) => ({ ...p, name: e.target.value }))}
                              className="lp-input"
                            />
                            <input
                              required
                              type="email"
                              placeholder="Email Address *"
                              value={enquiryForm.email}
                              onChange={(e) => setEnquiryForm((p) => ({ ...p, email: e.target.value }))}
                              className="lp-input"
                            />
                            <textarea
                              required
                              minLength={10}
                              rows={3}
                              placeholder="Describe your legal requirements *"
                              value={enquiryForm.requirements}
                              onChange={(e) => setEnquiryForm((p) => ({ ...p, requirements: e.target.value }))}
                              className="lp-input sm:col-span-2"
                            />
                            <div className="sm:col-span-2">
                              <Button type="submit" variant="primary" loading={enquirySubmitting}>
                                Submit Service Enquiry
                              </Button>
                            </div>
                          </form>
                        )}
                      </Card>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {providerOfferings.map((off) => (
                          <Card key={off._id} interactive className="p-5 flex flex-col justify-between gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-[var(--lp-inverse)]">{off.companyId?.name}</span>
                                <span className="font-bold text-[var(--lp-accent)] whitespace-nowrap">
                                  {off.pricingModel === 'QUOTATION' || off.price === undefined
                                    ? 'Custom Quote'
                                    : `${off.currency} ${off.price.toLocaleString()}`}
                                </span>
                              </div>
                              <h3 className="text-base font-bold text-[var(--lp-inverse)]">{off.title}</h3>
                              <p className="text-xs text-[var(--lp-text)] line-clamp-2">{off.shortDescription}</p>
                              {off.companyId?.headquarters && (
                                <p className="text-xs text-[var(--lp-muted)] flex items-center gap-1">
                                  <MapPin className="w-3 h-3" aria-hidden="true" /> {off.companyId.headquarters}
                                </p>
                              )}
                            </div>
                            <Link href={`/services/${off.slug}`}>
                              <Button variant="primary" className="w-full">
                                {off.pricingModel === 'QUOTATION' ? 'Request Quote' : 'Book Service'}
                              </Button>
                            </Link>
                          </Card>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Right Column — Pricing & Service Provider */}
                <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                  <Card className="p-6 space-y-5 bg-[var(--lp-surface)]">
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                        {!primaryOffering
                          ? 'Custom Quote'
                          : primaryOffering.pricingModel === 'FIXED'
                          ? 'Fixed Price'
                          : primaryOffering.pricingModel === 'STARTING_FROM'
                          ? 'Starting Price'
                          : 'Custom Quote'}
                      </p>
                      <p className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
                        {!primaryOffering ||
                        primaryOffering.pricingModel === 'QUOTATION' ||
                        primaryOffering.price === undefined
                          ? 'Request Quote'
                          : `${primaryOffering.currency} ${primaryOffering.price.toLocaleString()}`}
                      </p>
                      {!primaryOffering && (
                        <p className="text-xs text-[var(--lp-muted)] pt-1">
                          Request pricing by submitting a service enquiry.
                        </p>
                      )}
                    </div>

                    {primaryOffering &&
                      (primaryOffering.estimatedDeliveryText || primaryOffering.estimatedDeliveryDays) && (
                        <div className="flex items-center gap-2 text-sm text-[var(--lp-inverse)]">
                          <Clock className="w-4 h-4 text-[var(--lp-accent)]" aria-hidden="true" />
                          <span>
                            Estimated timeline:{' '}
                            <strong>
                              {primaryOffering.estimatedDeliveryText ||
                                `${primaryOffering.estimatedDeliveryDays} days`}
                            </strong>
                          </span>
                        </div>
                      )}

                    <div className="space-y-2.5 pt-2">
                      {primaryOffering ? (
                        <>
                          <Link href={`/services/${primaryOffering.slug}`} className="block">
                            <SpecularButton className="w-full">
                              {primaryOffering.pricingModel === 'QUOTATION'
                                ? 'Request a Custom Quote'
                                : 'Book This Service'}
                            </SpecularButton>
                          </Link>
                          {primaryOffering.pricingModel !== 'QUOTATION' && (
                            <Link href={`/services/${primaryOffering.slug}`} className="block">
                              <Button variant="secondary" className="w-full">
                                Request a Custom Quote
                              </Button>
                            </Link>
                          )}
                        </>
                      ) : (
                        <a href="#service-enquiry" className="block">
                          <SpecularButton className="w-full">
                            Request a Custom Quote
                          </SpecularButton>
                        </a>
                      )}
                    </div>
                  </Card>

                  {primaryOffering?.companyId && (
                    <Card className="p-6 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                        Service Provider
                      </p>
                      <h3 className="text-lg font-bold text-[var(--lp-inverse)]">
                        {primaryOffering.companyId.name}
                      </h3>
                      {primaryOffering.companyId.verificationStatus === 'VERIFIED' && (
                        <StatusBadge tone="accent">
                          <ShieldCheck className="w-3 h-3" /> Verified Provider
                        </StatusBadge>
                      )}
                      {primaryOffering.companyId.headquarters && (
                        <p className="text-xs text-[var(--lp-muted)] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />{' '}
                          {primaryOffering.companyId.headquarters}
                        </p>
                      )}
                      <Link href={`/companies/${primaryOffering.companyId.slug}`} className="block pt-1">
                        <Button variant="outline" className="w-full">
                          View Company Profile
                        </Button>
                      </Link>
                    </Card>
                  )}
                </div>
              </div>
            );
          })()
        ) : error || !service ? (
          <Card className="p-10 text-center space-y-3">
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Service Unavailable</h1>
            <p className="text-sm text-[var(--lp-text)]">{error || 'This service listing could not be found.'}</p>
            <Link href="/services">
              <Button variant="primary">Browse All Services</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main Content */}
            <div className="lg:col-span-8 space-y-6">
              <Card className="p-6 sm:p-8 space-y-5 bg-[var(--lp-background)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {service.categoryId?.name && <StatusBadge tone="neutral">{service.categoryId.name}</StatusBadge>}
                    {service.subcategoryId?.name && <StatusBadge tone="neutral">{service.subcategoryId.name}</StatusBadge>}
                    {service.companyId?.verificationStatus === 'VERIFIED' && (
                      <StatusBadge tone="accent">
                        <ShieldCheck className="w-3 h-3" /> Verified Provider
                      </StatusBadge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleSave({
                          id: service._id,
                          slug: service.slug,
                          title: service.title,
                          categoryName: service.categoryId?.name,
                          providerName: service.companyId?.name,
                          verified: service.companyId?.verificationStatus === 'VERIFIED',
                          pricingModel: service.pricingModel,
                          price: service.price,
                          currency: service.currency,
                          timeline: service.estimatedDeliveryText || (service.estimatedDeliveryDays ? `${service.estimatedDeliveryDays} days` : undefined),
                          location: service.companyId?.headquarters,
                          shortDescription: service.shortDescription,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        isSaved(service.slug)
                          ? 'bg-[var(--lp-accent)] text-white border-[var(--lp-accent)]'
                          : 'bg-[var(--lp-background)] text-[var(--lp-muted)] border-[var(--lp-border-neutral)] hover:border-[var(--lp-accent)]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved(service.slug) ? 'fill-current' : ''}`} />
                      {isSaved(service.slug) ? 'Saved' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toggleCompare({
                          id: service._id,
                          slug: service.slug,
                          title: service.title,
                          categoryName: service.categoryId?.name,
                          providerName: service.companyId?.name,
                          verified: service.companyId?.verificationStatus === 'VERIFIED',
                          pricingModel: service.pricingModel,
                          price: service.price,
                          currency: service.currency,
                          timeline: service.estimatedDeliveryText || (service.estimatedDeliveryDays ? `${service.estimatedDeliveryDays} days` : undefined),
                          location: service.companyId?.headquarters,
                          shortDescription: service.shortDescription,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        isCompared(service.slug)
                          ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)] border-[var(--lp-inverse)]'
                          : 'bg-[var(--lp-background)] text-[var(--lp-muted)] border-[var(--lp-border-neutral)] hover:border-[var(--lp-accent)]'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      {isCompared(service.slug) ? 'Comparing' : 'Compare'}
                    </button>
                  </div>
                </div>

                <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)] leading-tight">
                  {service.title}
                </h1>

                <p className="text-base text-[var(--lp-text)] leading-relaxed">{service.shortDescription}</p>

                <div className="pt-4 border-t border-[var(--lp-border)]/30 space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                    Service Overview
                  </h2>
                  <p className="text-sm text-[var(--lp-text)] whitespace-pre-line leading-relaxed">
                    {service.detailedDescription}
                  </p>
                </div>
              </Card>

              {service.scopeOfWork.length > 0 && (
                <Card className="p-6 space-y-3 bg-[var(--lp-background)]">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                    Scope of Work
                  </h2>
                  <ul className="space-y-2">
                    {service.scopeOfWork.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-[var(--lp-text)]">
                        <CheckCircle2 className="w-4 h-4 text-[var(--lp-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {service.deliverables.length > 0 && (
                  <Card className="p-6 space-y-3 bg-[var(--lp-background)]">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                      Deliverables
                    </h2>
                    <ul className="space-y-2 text-sm text-[var(--lp-text)]">
                      {service.deliverables.map((d, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-bold text-[var(--lp-primary-highlight)]">•</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                {(service.customerRequirements.length > 0 || service.requiredDocuments.length > 0) && (
                  <Card className="p-6 space-y-3 bg-[var(--lp-background)]">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                      Requirements & Documents
                    </h2>
                    <ul className="space-y-2 text-sm text-[var(--lp-text)]">
                      {service.customerRequirements.map((r, i) => (
                        <li key={`req-${i}`} className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-[var(--lp-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{r}</span>
                        </li>
                      ))}
                      {service.requiredDocuments.map((doc, i) => (
                        <li key={`doc-${i}`} className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-[var(--lp-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </div>

              {service.faqs.length > 0 && (
                <Card className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                      Before You Book
                    </h2>
                    <button
                      type="button"
                      onClick={() => openBookingModal('QUOTATION')}
                      className="text-xs font-semibold text-[var(--lp-accent)] hover:underline"
                    >
                      Still have a question? Contact the Service Provider
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {service.faqs.map((faq, idx) => (
                      <details
                        key={idx}
                        className="group p-3.5 rounded-xl bg-[var(--lp-surface)]/50 border border-[var(--lp-border)]/60"
                      >
                        <summary className="text-sm font-bold text-[var(--lp-inverse)] cursor-pointer list-none flex items-center justify-between gap-2">
                          <span>{faq.question}</span>
                          <span className="text-[var(--lp-muted)] group-open:rotate-45 transition-transform text-base leading-none">+</span>
                        </summary>
                        <p className="text-sm text-[var(--lp-text)] mt-2 pt-2 border-t border-[var(--lp-border)]/40">
                          {faq.answer}
                        </p>
                      </details>
                    ))}
                  </div>
                </Card>
              )}

              {/* Reviews */}
              <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                    Client Reviews ({reviews.length})
                  </h2>
                  {service.ratingCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-[var(--lp-inverse)]">
                      <Star className="w-4 h-4 fill-current text-[var(--lp-primary-highlight)]" />
                      {service.ratingAverage.toFixed(1)}
                    </span>
                  )}
                </div>

                {reviews.length === 0 ? (
                  <p className="text-sm text-[var(--lp-muted)]">No client reviews yet for this service.</p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((rev) => (
                      <div key={rev._id} className="p-4 rounded-xl border border-[var(--lp-border)]/40 bg-[var(--lp-surface)]/40 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[var(--lp-inverse)]">
                            {rev.customerId?.fullName || 'Verified Client'}
                          </span>
                          <span className="font-bold text-[var(--lp-accent)]">{rev.overallRating} / 5</span>
                        </div>
                        <p className="text-sm text-[var(--lp-text)]">{rev.comment}</p>
                        {rev.providerResponse?.text && (
                          <div className="pl-3 border-l-2 border-[var(--lp-accent)] text-xs text-[var(--lp-muted)]">
                            <span className="font-bold text-[var(--lp-inverse)]">Provider response: </span>
                            {rev.providerResponse.text}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Sidebar Booking & Provider Card */}
            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <Card className="p-6 space-y-5 bg-[var(--lp-surface)]">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                    {service.pricingModel === 'FIXED'
                      ? 'Fixed Price'
                      : service.pricingModel === 'STARTING_FROM'
                      ? 'Starting Price'
                      : 'Custom Quotation'}
                  </p>
                  <p className="lp-font-serif text-3xl text-[var(--lp-inverse)]">
                    {service.pricingModel === 'QUOTATION' || service.price === undefined
                      ? 'Request Quote'
                      : `${service.currency} ${service.price.toLocaleString()}`}
                  </p>
                </div>

                {(service.estimatedDeliveryText || service.estimatedDeliveryDays) && (
                  <div className="flex items-center gap-2 text-sm text-[var(--lp-inverse)]">
                    <Clock className="w-4 h-4 text-[var(--lp-accent)]" aria-hidden="true" />
                    <span>
                      Estimated timeline:{' '}
                      <strong>
                        {service.estimatedDeliveryText || `${service.estimatedDeliveryDays} days`}
                      </strong>
                    </span>
                  </div>
                )}

                <div className="space-y-2.5 pt-2">
                  <SpecularButton
                    className="w-full"
                    onClick={() =>
                      openBookingModal(service.pricingModel === 'QUOTATION' ? 'QUOTATION' : 'BOOKING')
                    }
                  >
                    {service.pricingModel === 'QUOTATION' ? 'Request a Custom Quote' : 'Book This Service'}
                  </SpecularButton>
                  {service.pricingModel !== 'QUOTATION' && (
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => openBookingModal('QUOTATION')}
                    >
                      Request a Custom Quote
                    </Button>
                  )}
                </div>
              </Card>

              {service.companyId && (
                <Card className="p-6 space-y-3 bg-[var(--lp-background)]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                    Service Provider
                  </p>
                  <h3 className="text-lg font-bold text-[var(--lp-inverse)]">{service.companyId.name}</h3>
                  <p className="text-xs text-[var(--lp-muted)] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {service.companyId.headquarters}
                  </p>
                  {service.companyId.introduction && (
                    <p className="text-sm text-[var(--lp-text)]">{service.companyId.introduction}</p>
                  )}
                  <Link href={`/companies/${service.companyId.slug}`} className="block pt-1">
                    <Button variant="outline" className="w-full">
                      View Company Profile
                    </Button>
                  </Link>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Similar Services */}
        {similarServices.length > 0 && (
          <section className="mt-14 space-y-5">
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Similar Legal Services</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {similarServices.map((sim) => (
                <Card key={sim._id} interactive className="p-4 flex flex-col justify-between gap-3 bg-[var(--lp-background)]">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--lp-inverse)]">{sim.title}</h3>
                    <p className="text-xs text-[var(--lp-muted)] mt-1">{sim.companyId?.name}</p>
                  </div>
                  <Link href={`/services/${sim.slug}`}>
                    <Button variant="compact" className="w-full">
                      View Service
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      <CompareBar />

      {/* Booking / Quote Request Modal */}
      {bookingModalMode && service && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submit Service Request"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-2xl p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex items-center justify-between">
              <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
                {bookingModalMode === 'QUOTATION' ? 'Request Custom Quotation' : 'Book Legal Service'}
              </h2>
              <button
                type="button"
                onClick={() => setBookingModalMode(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg border border-[var(--lp-border)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookingSuccessCode ? (
              <div className="space-y-4 py-2">
                <StatusBadge tone="accent">Request Submitted</StatusBadge>
                <p className="text-sm text-[var(--lp-inverse)]">
                  Your booking reference is <strong>{bookingSuccessCode}</strong>. You can track status updates, quotations, and messages in your dashboard.
                </p>
                <div className="flex gap-3">
                  <Link href="/workspace" className="flex-1">
                    <Button variant="primary" className="w-full">
                      Go to My Bookings
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={() => setBookingModalMode(null)}>
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <Stepper
                currentStep={bookingStep}
                onStepChange={(next) => {
                  setBookingError('');
                  setBookingStep(next);
                }}
                onValidateStep={validateBookingStep}
                onComplete={handleSubmitBooking}
                submitting={submitting}
                error={bookingError}
                completeLabel={bookingModalMode === 'QUOTATION' ? 'Submit Quote Request' : 'Confirm & Submit Booking'}
                steps={[
                  {
                    title: 'Service',
                    content: (
                      <div className="p-4 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] space-y-2 text-xs">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                          Selected Service
                        </p>
                        <p className="text-base font-bold text-[var(--lp-inverse)]">{service.title}</p>
                        <p className="text-[var(--lp-text)]">Provider: {service.companyId?.name}</p>
                        <p className="font-bold text-[var(--lp-accent)]">
                          {bookingModalMode === 'BOOKING' && service.price !== undefined
                            ? `Fixed / Starting Price: ${service.currency} ${service.price.toLocaleString()}`
                            : 'Mode: Custom Quotation Request'}
                        </p>
                      </div>
                    ),
                  },
                  {
                    title: 'Details',
                    content: (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <label className="lp-label" htmlFor="org-name">
                            Company / Organization Name (optional)
                          </label>
                          <input
                            id="org-name"
                            type="text"
                            value={organizationName}
                            onChange={(e) => setOrganizationName(e.target.value)}
                            placeholder="Acme Technologies Pvt Ltd"
                            className="lp-input"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="lp-label" htmlFor="contact-phone">
                            Contact Phone (optional)
                          </label>
                          <input
                            id="contact-phone"
                            type="text"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            placeholder="+91 98..."
                            className="lp-input"
                          />
                        </div>
                      </div>
                    ),
                  },
                  {
                    title: 'Requirements',
                    content: (
                      <div className="space-y-1.5">
                        <label className="lp-label" htmlFor="req-summary">
                          Describe Your Legal Requirements *
                        </label>
                        <textarea
                          id="req-summary"
                          required
                          minLength={10}
                          rows={4}
                          value={requirementsSummary}
                          onChange={(e) => setRequirementsSummary(e.target.value)}
                          placeholder="Provide context, jurisdiction, timeline, or specific questions for the provider..."
                          className="lp-input"
                        />
                      </div>
                    ),
                  },
                  {
                    title: 'Documents',
                    content: (
                      <div className="space-y-2">
                        <label className="lp-label">Supporting Documents (optional, max 2 MB)</label>
                        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs font-bold cursor-pointer">
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          {uploading ? 'Uploading...' : 'Attach Document'}
                          <input type="file" className="sr-only" onChange={handleFileUpload} disabled={uploading} />
                        </label>
                        {uploadedDocIds.length > 0 && (
                          <ul className="text-xs text-[var(--lp-accent)] space-y-1 pt-1">
                            {uploadedDocIds.map((d) => (
                              <li key={d.id}>Attached: {d.fileName}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ),
                  },
                  {
                    title: 'Confirm',
                    content: (
                      <div className="p-4 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] space-y-2 text-xs">
                        <p className="font-bold text-sm text-[var(--lp-inverse)]">Review Before Submitting</p>
                        <p><strong>Service:</strong> {service.title}</p>
                        <p><strong>Request Type:</strong> {bookingModalMode === 'QUOTATION' ? 'Custom Quotation' : 'Fixed-Price Booking'}</p>
                        <p><strong>Requirements:</strong> {requirementsSummary}</p>
                        <p><strong>Attached Files:</strong> {uploadedDocIds.length}</p>
                      </div>
                    ),
                  },
                ]}
              />
            )}
          </Card>
        </div>
      )}

      <MarketplaceFooter />
    </div>
  );
}
