'use client';

import { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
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

interface BookingTarget {
  _id: string;
  title: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  companyId?: { name: string };
}

export default function ServiceDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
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

  // Single-screen booking modal state
  const [bookingModalMode, setBookingModalMode] = useState<'BOOKING' | 'QUOTATION' | null>(null);
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);
  const [requirementsSummary, setRequirementsSummary] = useState('');
  const [uploadedDocIds, setUploadedDocIds] = useState<
    Array<{ id: string; fileName: string; mimeType: string; sizeBytes: number }>
  >([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccessCode, setBookingSuccessCode] = useState('');
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const createIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `bk-${crypto.randomUUID()}`;
    }
    return `bk-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  };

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
          setCatalogueService(catRes.data.catalogueService);
          setProviderOfferings(catRes.data.providerOfferings || []);
          return;
        }
        const svcRes = await apiClient<{
          service: ServiceDetail;
          similarServices: ServiceDetail[];
          reviews: ReviewItem[];
        }>(`/services/${params.slug}`);
        if (svcRes.success && svcRes.data?.service) {
          setService(svcRes.data.service);
          setSimilarServices(svcRes.data.similarServices || []);
          setReviews(svcRes.data.reviews || []);
        } else {
          setError(svcRes.error?.message || 'Service not found.');
        }
      })
      .finally(() => setLoading(false));
  }, [params?.slug]);

  const openBookingModal = (mode: 'BOOKING' | 'QUOTATION', target?: BookingTarget) => {
    const rawUser = typeof window !== 'undefined' ? localStorage.getItem('lp_user') : null;
    if (!rawUser) {
      router.push(`/auth/login?redirect=${encodeURIComponent(`/services/${params.slug}`)}`);
      return;
    }
    const resolvedTarget = target ?? service;
    if (!resolvedTarget) return;
    setBookingTarget(resolvedTarget);
    submitLockRef.current = false;
    idempotencyKeyRef.current = createIdempotencyKey();
    setBookingError('');
    setBookingSuccessCode('');
    setBookingModalMode(mode);
  };

  const ALLOWED_DOC_MIMES = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ]);

  const formatFileSize = (bytes: number) =>
    bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  const uploadSingleFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const resolvedMime =
      file.type ||
      (ext === 'pdf'
        ? 'application/pdf'
        : ext === 'doc'
        ? 'application/msword'
        : ext === 'docx'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : ext === 'png'
        ? 'image/png'
        : ext === 'jpg' || ext === 'jpeg'
        ? 'image/jpeg'
        : '');

    if (!ALLOWED_DOC_MIMES.has(resolvedMime)) {
      setBookingError('Unsupported file type. Allowed formats: PDF, DOC, DOCX, JPG, JPEG, PNG.');
      return;
    }
    if (file.size === 0 || file.size > 2 * 1024 * 1024) {
      setBookingError('File size must be under 2 MB.');
      return;
    }

    setUploading(true);
    setBookingError('');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const res = await apiClient<{ _id: string; fileName: string }>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: file.name,
          fileName: file.name,
          mimeType: resolvedMime,
          contentBase64: base64,
          visibility: 'BOOKING_PARTICIPANTS',
        }),
      });
      if (res.success && res.data) {
        setUploadedDocIds((prev) => [
          ...prev,
          { id: res.data!._id, fileName: res.data!.fileName, mimeType: resolvedMime, sizeBytes: file.size },
        ]);
      } else {
        setBookingError(res.error?.message || 'Failed to upload document.');
      }
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const file of files) {
      await uploadSingleFile(file);
    }
  };

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    const files = Array.from(e.dataTransfer.files || []);
    for (const file of files) {
      await uploadSingleFile(file);
    }
  };

  const handleSubmitBooking = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitLockRef.current || submitting || !bookingTarget || !bookingModalMode) return;
    if (requirementsSummary.trim().length === 0 && uploadedDocIds.length === 0) {
      setBookingError('Please describe your requirements or upload a supporting document.');
      return;
    }
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey();
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setBookingError('');

    try {
      const requestKey = idempotencyKeyRef.current;
      const res = await apiClient<{ bookingCode: string }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: bookingTarget._id,
          requirementsSummary: requirementsSummary.trim(),
          documentIds: uploadedDocIds.map((d) => d.id),
          requestType: bookingModalMode,
          idempotencyKey: requestKey,
        }),
      });

      if (res.success && res.data) {
        idempotencyKeyRef.current = '';
        setBookingSuccessCode(res.data.bookingCode);
        setRequirementsSummary('');
        setUploadedDocIds([]);
      } else {
        setBookingError(res.error?.message || 'Could not submit booking request.');
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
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
                            <Button
                              type="button"
                              variant="primary"
                              className="w-full"
                              onClick={() =>
                                openBookingModal(off.pricingModel === 'QUOTATION' ? 'QUOTATION' : 'BOOKING', off)
                              }
                            >
                              {off.pricingModel === 'QUOTATION' ? 'Request Quote' : 'Book Service'}
                            </Button>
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
                          <SpecularButton
                            className="w-full"
                            onClick={() =>
                              openBookingModal(
                                primaryOffering.pricingModel === 'QUOTATION' ? 'QUOTATION' : 'BOOKING',
                                primaryOffering
                              )
                            }
                          >
                            {primaryOffering.pricingModel === 'QUOTATION'
                              ? 'Request a Custom Quote'
                              : 'Book This Service'}
                          </SpecularButton>
                          {primaryOffering.pricingModel !== 'QUOTATION' && (
                            <Button
                              type="button"
                              variant="secondary"
                              className="w-full"
                              onClick={() => openBookingModal('QUOTATION', primaryOffering)}
                            >
                              Request a Custom Quote
                            </Button>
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
                <div className="flex flex-wrap items-center gap-2">
                  {service.categoryId?.name && <StatusBadge tone="neutral">{service.categoryId.name}</StatusBadge>}
                  {service.subcategoryId?.name && <StatusBadge tone="neutral">{service.subcategoryId.name}</StatusBadge>}
                  {service.companyId?.verificationStatus === 'VERIFIED' && (
                    <StatusBadge tone="accent">
                      <ShieldCheck className="w-3 h-3" /> Verified Provider
                    </StatusBadge>
                  )}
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
                <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                    Service FAQs
                  </h2>
                  <div className="space-y-3">
                    {service.faqs.map((faq, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-[var(--lp-surface)]/50 border border-[var(--lp-border)]/40">
                        <p className="text-sm font-bold text-[var(--lp-inverse)]">{faq.question}</p>
                        <p className="text-sm text-[var(--lp-text)] mt-1">{faq.answer}</p>
                      </div>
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

      {/* Single-Screen Book Service / Quote Request Modal */}
      {bookingModalMode && bookingTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submit Service Request"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4"
        >
          <Card className="w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5 bg-[var(--lp-background)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="lp-font-serif text-xl sm:text-2xl text-[var(--lp-inverse)]">
                {bookingModalMode === 'QUOTATION' ? 'Request Custom Quotation' : 'Book Legal Service'}
              </h2>
              <button
                type="button"
                onClick={() => setBookingModalMode(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg border border-[var(--lp-border)] hover:bg-[var(--lp-surface)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookingSuccessCode ? (
              <div className="space-y-4 py-2">
                <StatusBadge tone="accent">Request Submitted</StatusBadge>
                <p className="text-sm text-[var(--lp-inverse)] leading-relaxed">
                  Your booking reference is <strong>{bookingSuccessCode}</strong>. You can track status updates, quotations, and messages in your dashboard.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/workspace" className="flex-1 min-w-[160px]">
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
              <form onSubmit={handleSubmitBooking} className="space-y-5">
                {/* A. Selected Service Information */}
                <div className="p-4 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                    Selected Service
                  </p>
                  <p className="text-base font-bold text-[var(--lp-inverse)]">{bookingTarget.title}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--lp-text)] pt-0.5">
                    <span>
                      Provider: <strong>{bookingTarget.companyId?.name || 'Verified Provider'}</strong>
                    </span>
                    <span className="font-bold text-[var(--lp-accent)]">
                      {bookingModalMode === 'BOOKING' && bookingTarget.price !== undefined
                        ? `${bookingTarget.currency} ${bookingTarget.price.toLocaleString()}`
                        : 'Custom Quotation'}
                    </span>
                  </div>
                </div>

                {/* B. Comment / Requirements */}
                <div className="space-y-1.5">
                  <label className="lp-label" htmlFor="req-summary">
                    Describe Your Requirements
                  </label>
                  <textarea
                    id="req-summary"
                    rows={4}
                    maxLength={4000}
                    value={requirementsSummary}
                    onChange={(e) => setRequirementsSummary(e.target.value)}
                    placeholder="Explain what legal service you need, describe your situation, or share any specific requirements..."
                    className="lp-input"
                  />
                </div>

                {/* C. Document Upload */}
                <div className="space-y-2.5">
                  <label className="lp-label">Upload Supporting Documents (Optional)</label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDropFiles}
                    className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                      isDragging
                        ? 'border-[var(--lp-accent)] bg-[var(--lp-surface)]'
                        : 'border-[var(--lp-border)] bg-[var(--lp-surface)]/50'
                    }`}
                  >
                    <Upload className="w-5 h-5 mx-auto mb-1.5 text-[var(--lp-accent)]" aria-hidden="true" />
                    <p className="text-xs text-[var(--lp-text)] mb-2">
                      Drag and drop files here, or browse from your device (PDF, DOC, DOCX, JPG, JPEG, PNG · max 2 MB)
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      className="sr-only"
                      onChange={handleFileUpload}
                      disabled={uploading}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                    >
                      {uploading ? 'Uploading...' : 'Browse Files'}
                    </Button>
                  </div>

                  {uploadedDocIds.length > 0 && (
                    <ul className="space-y-1.5">
                      {uploadedDocIds.map((doc) => (
                        <li
                          key={doc.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-card)] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-[var(--lp-accent)] shrink-0" aria-hidden="true" />
                            <span className="font-semibold text-[var(--lp-inverse)] truncate">
                              {doc.fileName}
                            </span>
                            <span className="text-[11px] text-[var(--lp-muted)] shrink-0">
                              ({doc.mimeType.split('/').pop()?.toUpperCase()}, {formatFileSize(doc.sizeBytes)})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setUploadedDocIds((prev) => prev.filter((item) => item.id !== doc.id))
                            }
                            aria-label={`Remove ${doc.fileName}`}
                            className="p-1 rounded hover:bg-[var(--lp-surface)] text-[var(--lp-muted)] hover:text-[var(--lp-inverse)] shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {bookingError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                  >
                    {bookingError}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-[var(--lp-border)]">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setBookingModalMode(null)}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    disabled={uploading}
                    loadingText="Submitting..."
                  >
                    {bookingModalMode === 'QUOTATION' ? 'Submit Quote Request' : 'Book Service'}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      )}

      <MarketplaceFooter />
    </div>
  );
}
