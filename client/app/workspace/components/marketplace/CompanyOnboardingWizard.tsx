'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Plus,
  Trash2,
  Edit3,
  Upload,
  CheckCircle2,
  AlertCircle,
  Building2,
  Briefcase,
  Users,
  MapPin,
  ShieldCheck,
  X,
  Save,
  FileText,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import {
  calculateProfileCompletion,
  requiresRegistrationNumber,
  type OnboardingCompanyInput,
} from '@/lib/profileCompletion';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Stepper } from '@/components/reactbits/Stepper';

export interface WizardCategory {
  _id: string;
  name: string;
  slug: string;
  subcategories?: Array<{ _id: string; name: string; slug: string }>;
}

export interface WizardService {
  _id: string;
  title: string;
  categoryId?: string | { _id: string; name?: string };
  subcategoryId?: string | { _id: string; name?: string };
  isCustom?: boolean;
  suggestedCategoryName?: string;
  suggestedCategoryStatus?: string;
  shortDescription: string;
  detailedDescription?: string;
  scopeOfWork?: string[];
  deliverables?: string[];
  customerRequirements?: string[];
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
  currency: string;
  estimatedDeliveryDays?: number;
  estimatedDeliveryText?: string;
  status: string;
}

export interface WizardCompany extends OnboardingCompanyInput {
  _id?: string;
  slug?: string;
  yearEstablished?: number;
  logoUrl?: string;
  website?: string;
  industriesServed?: string[];
  specializations?: string[];
  languagesSupported?: string[];
  teamMembers?: Array<{
    name: string;
    title: string;
    practiceArea?: string;
    experienceYears?: number;
    bio?: string;
    credentials?: string;
  }>;
  stateProvince?: string;
  postalCode?: string;
  locations?: string[];
  operatingHours?: string;
  preferredContactMethod?: string;
  verificationStatus?: string;
  verificationNotes?: string;
  onboardingStep?: number;
}

interface Props {
  user: { id: string; email: string; fullName: string };
  company: WizardCompany | null;
  categories: WizardCategory[];
  services: WizardService[];
  onReload: () => Promise<void>;
  onCompanyUpdated?: (company: WizardCompany) => void;
  onReloadServices?: () => Promise<void>;
}

const STEP_META = [
  { title: 'Company Details', desc: 'Legal entity identity, registration, and business overview.', icon: Building2 },
  { title: 'Services Offered', desc: 'Select catalogue offerings or create custom legal services.', icon: Briefcase },
  { title: 'Expertise & Team', desc: 'Practice areas, experience, and optional team profiles.', icon: Users },
  { title: 'Contact & Locations', desc: 'Official contact channels and office locations.', icon: MapPin },
  { title: 'Verification & Review', desc: 'Upload verification documents, review, and submit.', icon: ShieldCheck },
];

const ENTITY_TYPES = [
  'Law Firm / LLP',
  'Private Limited Company',
  'Partnership Firm',
  'Sole Proprietorship',
  'Individual Practitioner',
  'Legal Consultancy',
];

export function CompanyOnboardingWizard({
  user,
  company,
  categories,
  services,
  onReload,
  onCompanyUpdated,
  onReloadServices,
}: Props) {
  const prefersReduced = useReducedMotion();
  const formTopRef = useRef<HTMLDivElement>(null);
  const savingDraftRef = useRef(false);
  const skipNextCompanySyncRef = useRef(false);
  const addingCatalogueRef = useRef<string | null>(null);
  const deletingServiceRef = useRef<string | null>(null);
  const pendingFocusKeyRef = useRef<string | null>(null);

  const [currentStep, setCurrentStep] = useState<number>(() => company?.onboardingStep ?? 0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [stepError, setStepError] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Step 1 state
  const [name, setName] = useState(company?.name || '');
  const [logoUrl, setLogoUrl] = useState(company?.logoUrl || '');
  const [description, setDescription] = useState(company?.description || '');
  const [legalEntityType, setLegalEntityType] = useState(company?.legalEntityType || 'Law Firm / LLP');
  const [registrationNumber, setRegistrationNumber] = useState(company?.registrationNumber || '');
  const [yearEstablished, setYearEstablished] = useState(
    company?.yearEstablished ? String(company.yearEstablished) : ''
  );
  const [website, setWebsite] = useState(company?.website || '');
  const [registrationCountry, setRegistrationCountry] = useState(company?.registrationCountry || 'India');
  const [registeredAddress, setRegisteredAddress] = useState(company?.registeredAddress || '');

  // Step 3 state
  const [practiceAreasStr, setPracticeAreasStr] = useState((company?.practiceAreas || []).join(', '));
  const [industriesStr, setIndustriesStr] = useState((company?.industriesServed || []).join(', '));
  const [yearsExperience, setYearsExperience] = useState(
    typeof company?.yearsExperience === 'number' ? String(company.yearsExperience) : ''
  );
  const [specializationsStr, setSpecializationsStr] = useState((company?.specializations || []).join(', '));
  const [languagesStr, setLanguagesStr] = useState((company?.languagesSupported || ['English']).join(', '));
  const [teamSize, setTeamSize] = useState(company?.teamSize || '2–10');
  const [teamMembers, setTeamMembers] = useState<NonNullable<WizardCompany['teamMembers']>>(
    company?.teamMembers || []
  );
  const [memberDraft, setMemberDraft] = useState({ name: '', title: '', practiceArea: '', experienceYears: '', bio: '', credentials: '' });

  // Step 4 state
  const [contactEmail, setContactEmail] = useState(company?.contactEmail || user.email);
  const [contactPhone, setContactPhone] = useState(company?.contactPhone || '');
  const [primaryOfficeAddress, setPrimaryOfficeAddress] = useState(company?.primaryOfficeAddress || '');
  const [city, setCity] = useState(company?.city || (company?.headquarters !== 'Pending' ? company?.headquarters : '') || '');
  const [stateProvince, setStateProvince] = useState(company?.stateProvince || '');
  const [country, setCountry] = useState(company?.country || 'India');
  const [postalCode, setPostalCode] = useState(company?.postalCode || '');
  const [additionalLocations, setAdditionalLocations] = useState<string[]>(company?.locations || []);
  const [newLocationInput, setNewLocationInput] = useState('');
  const [operatingHours, setOperatingHours] = useState(company?.operatingHours || 'Mon–Fri, 9:30 AM – 6:30 PM');
  const [preferredContactMethod, setPreferredContactMethod] = useState(company?.preferredContactMethod || 'Portal & Email');

  // Step 5 state
  const [repName, setRepName] = useState(company?.authorizedRepresentative?.name || user.fullName);
  const [repTitle, setRepTitle] = useState(company?.authorizedRepresentative?.title || 'Managing Partner');
  const [repEmail, setRepEmail] = useState(company?.authorizedRepresentative?.email || user.email);
  const [verificationDocs, setVerificationDocs] = useState<
    Array<{ title?: string; documentId?: string; fileName?: string }>
  >(company?.verificationDocuments || []);
  const [docUploading, setDocUploading] = useState(false);

  // Step 2: Service catalogue & custom service modal
  const [globalCatalogue, setGlobalCatalogue] = useState<
    Array<{
      _id: string;
      title: string;
      slug: string;
      categoryId?: string;
      categoryName: string;
      shortDescription: string;
      detailedDescription: string;
      scopeOfWork: string[];
      deliverables: string[];
      typicalRequirements: string[];
    }>
  >([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState(categories[0]?._id || '');
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcForm, setSvcForm] = useState({
    catalogueServiceId: '',
    isCustom: true,
    title: '',
    categoryId: categories[0]?._id || '',
    suggestNewCategory: false,
    suggestedCategoryName: '',
    shortDescription: '',
    detailedDescription: '',
    scopeStr: '',
    deliverablesStr: '',
    reqsStr: '',
    pricingModel: 'FIXED' as 'FIXED' | 'STARTING_FROM' | 'QUOTATION',
    price: '',
    currency: 'INR',
    deliveryDays: '7',
  });
  const [svcSaving, setSvcSaving] = useState(false);
  const [svcModalError, setSvcModalError] = useState('');

  // Sync incoming company prop when reloaded
  useEffect(() => {
    if (!company) return;
    if (skipNextCompanySyncRef.current) {
      skipNextCompanySyncRef.current = false;
      return;
    }
    setName(company.name || '');
    setLogoUrl(company.logoUrl || '');
    setDescription(company.description || '');
    setLegalEntityType(company.legalEntityType || 'Law Firm / LLP');
    setRegistrationNumber(company.registrationNumber || '');
    setYearEstablished(company.yearEstablished ? String(company.yearEstablished) : '');
    setWebsite(company.website || '');
    setRegistrationCountry(company.registrationCountry || 'India');
    setRegisteredAddress(company.registeredAddress || '');
    setPracticeAreasStr((company.practiceAreas || []).join(', '));
    setIndustriesStr((company.industriesServed || []).join(', '));
    setYearsExperience(typeof company.yearsExperience === 'number' ? String(company.yearsExperience) : '');
    setSpecializationsStr((company.specializations || []).join(', '));
    setLanguagesStr((company.languagesSupported || ['English']).join(', '));
    setTeamSize(company.teamSize || '2–10');
    setTeamMembers(company.teamMembers || []);
    setContactEmail(company.contactEmail || user.email);
    setContactPhone(company.contactPhone || '');
    setPrimaryOfficeAddress(company.primaryOfficeAddress || '');
    setCity(company.city || (company.headquarters !== 'Pending' ? company.headquarters : '') || '');
    setStateProvince(company.stateProvince || '');
    setCountry(company.country || 'India');
    setPostalCode(company.postalCode || '');
    setAdditionalLocations(company.locations || []);
    setOperatingHours(company.operatingHours || 'Mon–Fri, 9:30 AM – 6:30 PM');
    setPreferredContactMethod(company.preferredContactMethod || 'Portal & Email');
    if (company.authorizedRepresentative) {
      setRepName(company.authorizedRepresentative.name || user.fullName);
      setRepTitle(company.authorizedRepresentative.title || 'Managing Partner');
      setRepEmail(company.authorizedRepresentative.email || user.email);
    }
    setVerificationDocs(company.verificationDocuments || []);
    if (typeof company.onboardingStep === 'number') {
      setCurrentStep(company.onboardingStep);
    }
  }, [company, user.email, user.fullName]);

  useEffect(() => {
    apiClient<typeof globalCatalogue>('/catalogue').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setGlobalCatalogue(res.data);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedCategoryFilter && categories.length > 0) {
      setSelectedCategoryFilter(categories[0]._id);
    }
    if (!svcForm.categoryId && categories.length > 0) {
      setSvcForm((prev) => ({ ...prev, categoryId: categories[0]._id }));
    }
  }, [categories, selectedCategoryFilter, svcForm.categoryId]);

  const splitCsv = (str: string) =>
    str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const liveCompanyState: OnboardingCompanyInput = useMemo(
    () => ({
      name: name.trim(),
      legalEntityType,
      registrationNumber: registrationNumber.trim(),
      description: description.trim(),
      registrationCountry: registrationCountry.trim(),
      registeredAddress: registeredAddress.trim(),
      practiceAreas: splitCsv(practiceAreasStr),
      yearsExperience: yearsExperience !== '' ? Number(yearsExperience) : undefined,
      teamSize: teamSize.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      primaryOfficeAddress: primaryOfficeAddress.trim(),
      city: city.trim(),
      headquarters: city.trim() || 'Pending',
      country: country.trim(),
      authorizedRepresentative: {
        name: repName.trim(),
        title: repTitle.trim(),
        email: repEmail.trim(),
      },
      verificationDocuments: verificationDocs.map((d) => ({
        title: d.title || d.fileName || 'Verification Document',
        documentId: d.documentId,
        fileName: d.fileName,
      })),
    }),
    [
      name,
      legalEntityType,
      registrationNumber,
      description,
      registrationCountry,
      registeredAddress,
      practiceAreasStr,
      yearsExperience,
      teamSize,
      contactEmail,
      contactPhone,
      primaryOfficeAddress,
      city,
      country,
      repName,
      repTitle,
      repEmail,
      verificationDocs,
    ]
  );

  const completion = useMemo(
    () => calculateProfileCompletion(liveCompanyState, services),
    [liveCompanyState, services]
  );

  const persistDraft = async (nextStep = currentStep): Promise<boolean> => {
    if (savingDraftRef.current) return false;
    savingDraftRef.current = true;
    setSaveState('saving');
    try {
      const payload = {
        name: name.trim() || `${user.fullName} Legal Practice`,
        logoUrl: logoUrl || undefined,
        description: description.trim() || undefined,
        introduction: description.trim().slice(0, 280) || undefined,
        legalEntityType,
        registrationNumber: registrationNumber.trim() || undefined,
        yearEstablished: yearEstablished ? Number(yearEstablished) : undefined,
        website: website.trim() || undefined,
        registrationCountry: registrationCountry.trim() || undefined,
        registeredAddress: registeredAddress.trim() || undefined,
        practiceAreas: splitCsv(practiceAreasStr),
        industriesServed: splitCsv(industriesStr),
        yearsExperience: yearsExperience !== '' ? Number(yearsExperience) : undefined,
        specializations: splitCsv(specializationsStr),
        languagesSupported: splitCsv(languagesStr),
        teamSize: teamSize.trim() || undefined,
        teamMembers,
        contactEmail: contactEmail.trim() || user.email,
        contactPhone: contactPhone.trim() || undefined,
        primaryOfficeAddress: primaryOfficeAddress.trim() || undefined,
        city: city.trim() || undefined,
        headquarters: city.trim() || 'Pending',
        stateProvince: stateProvince.trim() || undefined,
        country: country.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        locations: additionalLocations,
        operatingHours: operatingHours.trim() || undefined,
        preferredContactMethod: preferredContactMethod.trim() || undefined,
        authorizedRepresentative: {
          name: repName.trim() || user.fullName,
          title: repTitle.trim() || 'Managing Partner',
          email: repEmail.trim() || user.email,
        },
        verificationDocuments: verificationDocs.map((d) => ({
          title: d.title || d.fileName || 'Verification Document',
          documentId: d.documentId,
          fileName: d.fileName,
        })),
        onboardingStep: nextStep,
        profileCompletion: completion.totalPercent,
      };

      const res = await apiClient<WizardCompany>('/companies/me/draft', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setSaveState('saved');
        if (res.data && onCompanyUpdated) {
          skipNextCompanySyncRef.current = true;
          onCompanyUpdated(res.data);
        } else {
          await onReload();
        }
        return true;
      }
      setSaveState('error');
      if (!applyBackendFieldErrors(res.error?.details)) {
        setStepError(res.error?.message || 'Failed to save draft.');
      }
      return false;
    } finally {
      savingDraftRef.current = false;
    }
  };

  const sanitizePhoneDigits = (value: string) => value.replace(/\D/g, '').slice(0, 10);

  const clearFieldError = (key: string) => {
    if (!fieldErrors[key]) return;
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const FIELD_SCROLL_TARGET_ID: Record<string, string> = {
    verificationDocs: 'wiz-verificationDocs-section',
  };

  const focusFieldByKey = (key: string): boolean => {
    const focusEl = document.getElementById(`wiz-${key}`);
    const scrollEl = document.getElementById(FIELD_SCROLL_TARGET_ID[key] || `wiz-${key}`) || focusEl;
    if (!scrollEl && !focusEl) return false;
    (scrollEl || focusEl)?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
    if (focusEl && typeof focusEl.focus === 'function') {
      focusEl.focus({ preventScroll: true });
    } else if (scrollEl && typeof scrollEl.focus === 'function') {
      scrollEl.focus({ preventScroll: true });
    }
    return true;
  };

  useEffect(() => {
    const key = pendingFocusKeyRef.current;
    if (!key) return;
    let cancelled = false;
    let attempts = 0;
    const tryFocus = () => {
      if (cancelled) return;
      if (focusFieldByKey(key)) {
        pendingFocusKeyRef.current = null;
        return;
      }
      attempts += 1;
      if (attempts < 30) {
        requestAnimationFrame(tryFocus);
      } else {
        pendingFocusKeyRef.current = null;
      }
    };
    requestAnimationFrame(tryFocus);
    return () => {
      cancelled = true;
    };
  }, [currentStep]);

  const BACKEND_FIELD_STEP_MAP: Record<string, { step: number; key: string }> = {
    name: { step: 0, key: 'name' },
    registrationNumber: { step: 0, key: 'registrationNumber' },
    registrationCountry: { step: 0, key: 'registrationCountry' },
    registeredAddress: { step: 0, key: 'registeredAddress' },
    description: { step: 0, key: 'description' },
    practiceAreas: { step: 2, key: 'practiceAreas' },
    yearsExperience: { step: 2, key: 'yearsExperience' },
    teamSize: { step: 2, key: 'teamSize' },
    contactEmail: { step: 3, key: 'contactEmail' },
    contactPhone: { step: 3, key: 'contactPhone' },
    primaryOfficeAddress: { step: 3, key: 'primaryOfficeAddress' },
    city: { step: 3, key: 'city' },
    country: { step: 3, key: 'country' },
    authorizedRepresentative: { step: 4, key: 'repName' },
    verificationDocuments: { step: 4, key: 'verificationDocs' },
  };

  const applyBackendFieldErrors = (details: unknown): boolean => {
    if (!details || typeof details !== 'object') return false;
    const rawFieldErrors = (details as { fieldErrors?: Record<string, string[]> }).fieldErrors;
    if (!rawFieldErrors || typeof rawFieldErrors !== 'object') return false;

    const mappedErrors: Record<string, string> = {};
    let firstTarget: { step: number; key: string; msg: string } | null = null;

    for (const [field, messages] of Object.entries(rawFieldErrors)) {
      const target = BACKEND_FIELD_STEP_MAP[field];
      const msg = Array.isArray(messages) ? messages[0] : undefined;
      if (target && msg) {
        mappedErrors[target.key] = msg;
        if (!firstTarget) {
          firstTarget = { ...target, msg };
        }
      }
    }

    if (!firstTarget) return false;
    setFieldErrors(mappedErrors);
    setStepError(firstTarget.msg);
    if (firstTarget.step !== currentStep) {
      pendingFocusKeyRef.current = firstTarget.key;
      setCurrentStep(firstTarget.step);
    } else {
      focusFieldByKey(firstTarget.key);
    }
    return true;
  };

  const collectStepErrors = (stepIndex: number): Record<string, string> => {
    const errs: Record<string, string> = {};

    if (stepIndex === 0) {
      if (name.trim().length < 2) errs.name = 'Company or firm name is required (min 2 characters).';
      if (requiresRegistrationNumber(legalEntityType) && registrationNumber.trim().length < 2) {
        errs.registrationNumber = 'Registration number is required for this legal entity type.';
      }
      if (registrationCountry.trim().length < 2) errs.registrationCountry = 'Registration country is required.';
      if (registeredAddress.trim().length < 5) errs.registeredAddress = 'Registered business address is required.';
      if (description.trim().length < 20) errs.description = 'Company description must be at least 20 characters.';
    } else if (stepIndex === 1) {
      if (services.length === 0) {
        errs.services = 'Please add at least one legal service (from the catalogue or a custom service).';
      }
    } else if (stepIndex === 2) {
      if (splitCsv(practiceAreasStr).length === 0) errs.practiceAreas = 'Enter at least one legal practice area.';
      if (yearsExperience === '' || Number(yearsExperience) < 0) errs.yearsExperience = 'Years of experience is required.';
      if (!teamSize.trim()) errs.teamSize = 'Team size is required.';
    } else if (stepIndex === 3) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) errs.contactEmail = 'Valid contact email is required.';
      if (!/^\d{10}$/.test(contactPhone.trim())) errs.contactPhone = 'Please enter a valid 10-digit business phone number.';
      if (primaryOfficeAddress.trim().length < 5) errs.primaryOfficeAddress = 'Primary office address is required.';
      if (city.trim().length < 2) errs.city = 'City is required.';
      if (country.trim().length < 2) errs.country = 'Country is required.';
    } else if (stepIndex === 4) {
      if (repName.trim().length < 2) errs.repName = 'Authorized representative name is required.';
      if (repTitle.trim().length < 2) errs.repTitle = 'Authorized representative title is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(repEmail.trim())) errs.repEmail = 'Valid representative email is required.';
      if (verificationDocs.length === 0) errs.verificationDocs = 'Upload at least one verification document.';
    }

    return errs;
  };

  const validateStep = (stepIndex: number, focusImmediately = true): string | null => {
    const errs = collectStepErrors(stepIndex);

    setFieldErrors(errs);
    const firstKey = Object.keys(errs)[0];
    if (firstKey) {
      const firstMsg = errs[firstKey];
      setStepError(firstMsg);
      if (focusImmediately) {
        focusFieldByKey(firstKey);
      }
      return firstMsg;
    }
    setStepError('');
    return null;
  };

  const handleStepChange = (nextStep: number) => {
    if (submitting || nextStep === currentStep) return;
    if (nextStep > currentStep) {
      const err = validateStep(currentStep);
      if (err) return;
    } else {
      setStepError('');
      setFieldErrors({});
    }
    setCurrentStep(nextStep);
    formTopRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      setStepError('Logo must be PNG, JPG, WebP, or SVG.');
      return;
    }
    if (file.size > 512 * 1024) {
      setStepError('Logo file must be under 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleQuickAddCatalogueService = async (cat: WizardCategory, sub?: { _id: string; name: string }) => {
    const key = `${cat._id}:${sub?._id || 'cat'}`;
    if (addingCatalogueRef.current === key) return;
    addingCatalogueRef.current = key;
    setStepError('');
    try {
      if (!company?._id) {
        const ok = await persistDraft(currentStep);
        if (!ok) return;
      }
      const title = sub ? sub.name : `${cat.name} Advisory`;
      const res = await apiClient('/services', {
        method: 'POST',
        body: JSON.stringify({
          title,
          categoryId: cat._id,
          subcategoryId: sub?._id,
          isCustom: false,
          shortDescription: `Professional ${title.toLowerCase()} service tailored for business requirements.`,
          detailedDescription: `Comprehensive ${title.toLowerCase()} legal support including consultation, documentation review, and execution.`,
          scopeOfWork: ['Requirement assessment', 'Document drafting & review'],
          deliverables: ['Completed legal documentation'],
          pricingModel: 'QUOTATION',
          currency: 'INR',
          estimatedDeliveryDays: 7,
          publish: false,
        }),
      });
      if (res.success) {
        await (onReloadServices ? onReloadServices() : onReload());
      } else {
        setStepError(res.error?.message || 'Unable to add catalogue service.');
      }
    } finally {
      addingCatalogueRef.current = null;
    }
  };

  const openPredefinedServiceConfig = (catSvc: (typeof globalCatalogue)[0]) => {
    setSvcModalError('');
    setEditingServiceId(null);
    setSvcForm({
      catalogueServiceId: catSvc._id,
      isCustom: false,
      title: catSvc.title,
      categoryId: catSvc.categoryId || categories[0]?._id || '',
      suggestNewCategory: false,
      suggestedCategoryName: '',
      shortDescription: catSvc.shortDescription,
      detailedDescription: catSvc.detailedDescription,
      scopeStr: (catSvc.scopeOfWork || []).join('\n'),
      deliverablesStr: (catSvc.deliverables || []).join('\n'),
      reqsStr: (catSvc.typicalRequirements || []).join('\n'),
      pricingModel: 'FIXED',
      price: '',
      currency: 'INR',
      deliveryDays: '7',
    });
    setServiceModalOpen(true);
  };

  const openCustomServiceModal = (svc?: WizardService) => {
    setSvcModalError('');
    if (svc) {
      const catId = typeof svc.categoryId === 'object' ? svc.categoryId?._id || '' : svc.categoryId || '';
      setEditingServiceId(svc._id);
      setSvcForm({
        catalogueServiceId: '',
        isCustom: Boolean(svc.isCustom),
        title: svc.title,
        categoryId: catId || categories[0]?._id || '',
        suggestNewCategory: Boolean(svc.suggestedCategoryName),
        suggestedCategoryName: svc.suggestedCategoryName || '',
        shortDescription: svc.shortDescription,
        detailedDescription: svc.detailedDescription || svc.shortDescription,
        scopeStr: (svc.scopeOfWork || []).join('\n'),
        deliverablesStr: (svc.deliverables || []).join('\n'),
        reqsStr: (svc.customerRequirements || []).join('\n'),
        pricingModel: svc.pricingModel,
        price: svc.price !== undefined ? String(svc.price) : '',
        currency: svc.currency || 'INR',
        deliveryDays: svc.estimatedDeliveryDays ? String(svc.estimatedDeliveryDays) : '7',
      });
    } else {
      setEditingServiceId(null);
      setSvcForm({
        catalogueServiceId: '',
        isCustom: true,
        title: '',
        categoryId: categories[0]?._id || '',
        suggestNewCategory: false,
        suggestedCategoryName: '',
        shortDescription: '',
        detailedDescription: '',
        scopeStr: '',
        deliverablesStr: '',
        reqsStr: '',
        pricingModel: 'FIXED',
        price: '',
        currency: 'INR',
        deliveryDays: '7',
      });
    }
    setServiceModalOpen(true);
  };

  const handleSaveCustomService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (svcSaving) return;
    setSvcModalError('');
    if (svcForm.title.trim().length < 3) {
      setSvcModalError('Service name must be at least 3 characters.');
      return;
    }
    if (svcForm.shortDescription.trim().length < 10) {
      setSvcModalError('Short description must be at least 10 characters.');
      return;
    }
    if (svcForm.suggestNewCategory && svcForm.suggestedCategoryName.trim().length < 2) {
      setSvcModalError('Please enter a suggested category name.');
      return;
    }
    if (svcForm.pricingModel !== 'QUOTATION' && (!svcForm.price || Number(svcForm.price) <= 0)) {
      setSvcModalError('Please enter a valid price for fixed/starting-from pricing.');
      return;
    }

    setSvcSaving(true);
    try {
      if (!company?._id) {
        const ok = await persistDraft(currentStep);
        if (!ok) return;
      }

      const splitLines = (v: string) => v.split('\n').map((s) => s.trim()).filter(Boolean);
      const payload = {
        title: svcForm.title.trim(),
        catalogueServiceId: svcForm.catalogueServiceId || undefined,
        categoryId: svcForm.suggestNewCategory ? undefined : svcForm.categoryId,
        isCustom: svcForm.isCustom,
        suggestedCategoryName: svcForm.suggestNewCategory ? svcForm.suggestedCategoryName.trim() : undefined,
        shortDescription: svcForm.shortDescription.trim(),
        detailedDescription:
          svcForm.detailedDescription.trim().length >= 20
            ? svcForm.detailedDescription.trim()
            : `${svcForm.shortDescription.trim()} — Detailed legal scope and execution.`,
        scopeOfWork: splitLines(svcForm.scopeStr),
        deliverables: splitLines(svcForm.deliverablesStr),
        customerRequirements: splitLines(svcForm.reqsStr),
        pricingModel: svcForm.pricingModel,
        price: svcForm.pricingModel === 'QUOTATION' ? undefined : Number(svcForm.price),
        currency: svcForm.currency,
        estimatedDeliveryDays: Number(svcForm.deliveryDays) || undefined,
        publish: false,
      };

      const res = editingServiceId
        ? await apiClient(`/services/${editingServiceId}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : await apiClient('/services', { method: 'POST', body: JSON.stringify(payload) });

      if (res.success) {
        setServiceModalOpen(false);
        await (onReloadServices ? onReloadServices() : onReload());
      } else {
        setSvcModalError(res.error?.message || 'Failed to save service.');
      }
    } finally {
      setSvcSaving(false);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (deletingServiceRef.current === serviceId) return;
    deletingServiceRef.current = serviceId;
    try {
      const res = await apiClient(`/services/${serviceId}`, { method: 'DELETE' });
      if (res.success) {
        await (onReloadServices ? onReloadServices() : onReload());
      }
    } finally {
      deletingServiceRef.current = null;
    }
  };

  const ALLOWED_DOC_EXT_MIME: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  const ALLOWED_DOC_MIMES = new Set(Object.values(ALLOWED_DOC_EXT_MIME));

  const handleUploadVerificationDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || docUploading) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const resolvedMime = file.type && ALLOWED_DOC_MIMES.has(file.type) ? file.type : ALLOWED_DOC_EXT_MIME[ext];
    if (!resolvedMime || (file.type && !ALLOWED_DOC_MIMES.has(file.type))) {
      setStepError('Unsupported file format. Please upload PDF, PNG, JPG, or DOCX.');
      return;
    }
    if (file.size === 0 || file.size > 2 * 1024 * 1024) {
      setStepError('Verification file must be between 1 byte and 2 MB.');
      return;
    }

    setDocUploading(true);
    setStepError('');
    const reader = new FileReader();
    reader.onerror = () => {
      setStepError('Unable to read the selected file. Please try again.');
      setDocUploading(false);
    };
    reader.onabort = () => {
      setDocUploading(false);
    };
    reader.onload = async () => {
      try {
        const res = await apiClient<{ _id: string; fileName: string }>('/documents', {
          method: 'POST',
          timeoutMs: 60000,
          body: JSON.stringify({
            title: `Verification: ${file.name}`,
            fileName: file.name,
            mimeType: resolvedMime,
            contentBase64: String(reader.result || ''),
            companyId: company?._id,
            visibility: 'ADMIN_VERIFICATION',
          }),
        });
        if (res.success && res.data) {
          const uploadedDoc = {
            title: file.name,
            documentId: res.data._id,
            fileName: res.data.fileName,
          };
          const nextDocs = [...verificationDocs, uploadedDoc];
          setVerificationDocs(nextDocs);

          // Persist uploaded document reference to company draft without altering verificationStatus
          if (company?._id) {
            const draftRes = await apiClient<WizardCompany>('/companies/me/draft', {
              method: 'PUT',
              body: JSON.stringify({
                verificationDocuments: nextDocs.map((d) => ({
                  title: d.title || d.fileName || 'Verification Document',
                  documentId: d.documentId,
                  fileName: d.fileName,
                })),
              }),
            });
            if (draftRes.success && draftRes.data && onCompanyUpdated) {
              skipNextCompanySyncRef.current = true;
              onCompanyUpdated(draftRes.data);
            }
          }
        } else {
          setStepError(res.error?.message || 'Document upload failed.');
        }
      } finally {
        setDocUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFinalSubmit = async () => {
    if (submitting) return;
    for (let i = 0; i <= 4; i++) {
      const errs = collectStepErrors(i);
      const firstKey = Object.keys(errs)[0];
      if (firstKey) {
        setFieldErrors(errs);
        setStepError(errs[firstKey]);
        if (i !== currentStep) {
          pendingFocusKeyRef.current = firstKey;
          setCurrentStep(i);
        } else {
          focusFieldByKey(firstKey);
        }
        return;
      }
    }
    setFieldErrors({});
    setStepError('');
    setSubmitting(true);
    try {
      const saved = await persistDraft(4);
      if (!saved) {
        return;
      }
      const res = await apiClient<WizardCompany>('/companies/me/submit-verification', {
        method: 'POST',
        body: JSON.stringify({
          registrationNumber: registrationNumber.trim() || undefined,
          documents: verificationDocs,
        }),
      });
      if (res.success) {
        if (res.data && onCompanyUpdated) {
          skipNextCompanySyncRef.current = true;
          onCompanyUpdated(res.data);
        } else {
          await onReload();
        }
      } else if (!applyBackendFieldErrors(res.error?.details)) {
        setStepError(res.error?.message || 'Unable to submit for verification.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeCatalogCategory = categories.find((c) => c._id === selectedCategoryFilter);

  return (
    <div ref={formTopRef} className="space-y-6">
      {/* TOP PROFILE COMPLETION BAR */}
      <Card className="p-5 sm:p-6 bg-[var(--lp-surface)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--lp-muted)]">
              Step {currentStep + 1} of 5 – {STEP_META[currentStep].title}
            </p>
            <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
              Company Profile Completion
            </h2>
            <p className="text-xs text-[var(--lp-text)]">{STEP_META[currentStep].desc}</p>
          </div>

          <div className="flex items-center gap-3">
            {saveState === 'saving' && <span className="text-xs font-bold text-[var(--lp-muted)]">Saving...</span>}
            {saveState === 'saved' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--lp-accent)]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            {saveState === 'error' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--lp-primary-highlight)]">
                <AlertCircle className="w-3.5 h-3.5" /> Save failed
              </span>
            )}
            <span className="lp-font-serif text-3xl text-[var(--lp-inverse)] font-bold">
              {completion.totalPercent}%
            </span>
          </div>
        </div>

        {/* Animated Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={completion.totalPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-3 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] overflow-hidden"
        >
          <motion.div
            className="h-full bg-[var(--lp-accent)]"
            initial={false}
            animate={{ width: `${completion.totalPercent}%` }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        {/* Step Weight Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          {completion.steps.map((s) => (
            <button
              key={s.stepIndex}
              type="button"
              disabled={submitting}
              onClick={() => handleStepChange(s.stepIndex)}
              className={`p-2 rounded-lg border text-left text-[11px] transition-colors ${
                currentStep === s.stepIndex
                  ? 'border-[var(--lp-inverse)] bg-[var(--lp-background)] font-bold'
                  : 'border-[var(--lp-border)]/40 bg-[var(--lp-background)]/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="truncate">{s.label}</span>
                <span className={s.complete ? 'text-[var(--lp-accent)] font-bold' : 'text-[var(--lp-muted)]'}>
                  {s.earned}/{s.weight}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* REACT BITS STEPPER WIZARD */}
      <Card className="p-5 sm:p-7 bg-[var(--lp-background)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--lp-border)]/30">
          <StatusBadge tone={company?.verificationStatus === 'VERIFIED' ? 'accent' : 'neutral'}>
            Status: {company?.verificationStatus || 'DRAFT'}
          </StatusBadge>
          <Button
            type="button"
            variant="outline"
            loading={saveState === 'saving'}
            disabled={submitting}
            icon={<Save className="w-3.5 h-3.5" />}
            onClick={() => persistDraft(currentStep)}
          >
            Save as Draft
          </Button>
        </div>

        <Stepper
          currentStep={currentStep}
          onStepChange={handleStepChange}
          onValidateStep={validateStep}
          onComplete={handleFinalSubmit}
          submitting={submitting}
          completeLabel="Submit for Verification"
          error={stepError}
          steps={[
            {
              title: 'Company Details',
              content: (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="lp-label" htmlFor="wiz-name">Company / Law Firm Name *</label>
                      <input
                        id="wiz-name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearFieldError('name');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.name ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.name && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-entity">Legal Entity Type *</label>
                      <select
                        id="wiz-entity"
                        value={legalEntityType}
                        onChange={(e) => setLegalEntityType(e.target.value)}
                        className="lp-input"
                      >
                        {ENTITY_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    {requiresRegistrationNumber(legalEntityType) && (
                      <div>
                        <label className="lp-label" htmlFor="wiz-registrationNumber">Registration / Bar Number *</label>
                        <input
                          id="wiz-registrationNumber"
                          value={registrationNumber}
                          onChange={(e) => {
                            setRegistrationNumber(e.target.value);
                            clearFieldError('registrationNumber');
                          }}
                          className={`lp-input scroll-mt-24 ${fieldErrors.registrationNumber ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                        />
                        {fieldErrors.registrationNumber && (
                          <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.registrationNumber}</p>
                        )}
                      </div>
                    )}
                    <div>
                      <label className="lp-label" htmlFor="wiz-year">Year of Establishment (optional)</label>
                      <input
                        id="wiz-year"
                        type="number"
                        min={1800}
                        max={2100}
                        value={yearEstablished}
                        onChange={(e) => setYearEstablished(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-registrationCountry">Business Registration Country *</label>
                      <input
                        id="wiz-registrationCountry"
                        value={registrationCountry}
                        onChange={(e) => {
                          setRegistrationCountry(e.target.value);
                          clearFieldError('registrationCountry');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.registrationCountry ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.registrationCountry && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.registrationCountry}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-website">Company Website (optional)</label>
                      <input
                        id="wiz-website"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://..."
                        className="lp-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="lp-label" htmlFor="wiz-registeredAddress">Registered Business Address *</label>
                    <input
                      id="wiz-registeredAddress"
                      value={registeredAddress}
                      onChange={(e) => {
                        setRegisteredAddress(e.target.value);
                        clearFieldError('registeredAddress');
                      }}
                      className={`lp-input scroll-mt-24 ${fieldErrors.registeredAddress ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                    />
                    {fieldErrors.registeredAddress && (
                      <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.registeredAddress}</p>
                    )}
                  </div>

                  <div>
                    <label className="lp-label" htmlFor="wiz-description">Company Description * (min 20 characters)</label>
                    <textarea
                      id="wiz-description"
                      rows={3}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        clearFieldError('description');
                      }}
                      className={`lp-input scroll-mt-24 ${fieldErrors.description ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                    />
                    {fieldErrors.description && (
                      <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.description}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="lp-label">Company Logo (optional)</label>
                    <div className="flex flex-wrap items-center gap-3">
                      {logoUrl && (
                        <img
                          src={logoUrl}
                          alt="Company logo preview"
                          className="w-14 h-14 rounded-xl object-cover border border-[var(--lp-border)]"
                        />
                      )}
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {logoUrl ? 'Replace Logo' : 'Upload Logo'}
                        <input type="file" accept="image/*" className="sr-only" onChange={handleLogoUpload} />
                      </label>
                      {logoUrl && (
                        <Button type="button" variant="destructive" onClick={() => setLogoUrl('')}>
                          Remove Logo
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ),
            },
            {
              title: 'Services Offered',
              content: (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[var(--lp-inverse)]">
                        Select Catalogue Services or Add Custom Services
                      </h3>
                      <p className="text-xs text-[var(--lp-muted)]">
                        Add as many legal services as your firm offers. Each service is independently editable.
                      </p>
                    </div>
                    <Button
                      id="wiz-services"
                      type="button"
                      variant="primary"
                      className="scroll-mt-24"
                      icon={<Plus className="w-4 h-4" />}
                      onClick={() => openCustomServiceModal()}
                    >
                      + Add Custom Service
                    </Button>
                  </div>

                  {/* Select Services You Provide (10 Predefined Global Services) */}
                  {globalCatalogue.length > 0 && (
                    <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/45 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                          Select Services You Provide ({globalCatalogue.length})
                        </span>
                        <span className="text-[11px] text-[var(--lp-muted)]">
                          Click any service to configure pricing &amp; timeline
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {globalCatalogue.map((catSvc) => {
                          const alreadyAdded = services.some(
                            (s) =>
                              (s as unknown as { catalogueServiceId?: string }).catalogueServiceId === catSvc._id ||
                              s.title.toLowerCase() === catSvc.title.toLowerCase()
                          );
                          return (
                            <button
                              key={catSvc._id}
                              type="button"
                              onClick={() => openPredefinedServiceConfig(catSvc)}
                              className={`p-3 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                                alreadyAdded
                                  ? 'border-[var(--lp-accent)] bg-[var(--lp-background)]'
                                  : 'border-[var(--lp-border)] bg-[var(--lp-background)] hover:bg-[var(--lp-surface)]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[var(--lp-inverse)] truncate">{catSvc.title}</p>
                                <p className="text-[11px] text-[var(--lp-muted)] truncate">{catSvc.categoryName}</p>
                              </div>
                              <StatusBadge tone={alreadyAdded ? 'accent' : 'neutral'}>
                                {alreadyAdded ? 'Added' : '+ Configure'}
                              </StatusBadge>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Catalogue Quick-Select */}
                  <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/45 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                        Legal Services Catalogue
                      </span>
                      <select
                        value={selectedCategoryFilter}
                        onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                        aria-label="Filter catalogue by category"
                        className="lp-input !w-auto !py-1.5 text-xs"
                      >
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    {activeCatalogCategory && (
                      <div className="flex flex-wrap gap-2">
                        {(activeCatalogCategory.subcategories || []).map((sub) => (
                          <button
                            key={sub._id}
                            type="button"
                            onClick={() => handleQuickAddCatalogueService(activeCatalogCategory, sub)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--lp-border)] bg-[var(--lp-background)] text-xs font-semibold hover:bg-[var(--lp-inverse)] hover:text-[var(--lp-background)] transition-colors"
                          >
                            <Plus className="w-3 h-3" /> {sub.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Selected Services Cards */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                      Selected & Custom Services ({services.length})
                    </h4>
                    {services.length === 0 ? (
                      <div className="p-6 rounded-xl border border-dashed border-[var(--lp-border)] text-center text-xs text-[var(--lp-muted)]">
                        No services added yet. Pick from the catalogue above or click &ldquo;+ Add Custom Service&rdquo;.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {services.map((svc) => {
                          const catName =
                            svc.suggestedCategoryName
                              ? `Suggested: ${svc.suggestedCategoryName} (Pending Admin)`
                              : typeof svc.categoryId === 'object'
                              ? svc.categoryId?.name || 'Legal Service'
                              : categories.find((c) => c._id === svc.categoryId)?.name || 'Legal Service';
                          return (
                            <Card key={svc._id} className="p-4 bg-[var(--lp-surface)]/40 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-[var(--lp-inverse)]">{svc.title}</p>
                                  <p className="text-[11px] font-semibold text-[var(--lp-accent)]">{catName}</p>
                                </div>
                                {svc.isCustom && <StatusBadge tone="highlight">Custom</StatusBadge>}
                              </div>
                              <p className="text-xs text-[var(--lp-text)] line-clamp-2">{svc.shortDescription}</p>
                              <div className="flex items-center justify-between text-[11px] text-[var(--lp-muted)]">
                                <span>
                                  {svc.pricingModel === 'QUOTATION'
                                    ? 'Custom Quotation'
                                    : `${svc.currency} ${svc.price?.toLocaleString()}`}
                                </span>
                                <span>
                                  {svc.estimatedDeliveryDays ? `${svc.estimatedDeliveryDays} days` : 'Flexible timeline'}
                                </span>
                              </div>
                              <div className="flex justify-end gap-2 pt-1">
                                <Button
                                  type="button"
                                  variant="compact"
                                  icon={<Edit3 className="w-3 h-3" />}
                                  onClick={() => openCustomServiceModal(svc)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  icon={<Trash2 className="w-3 h-3" />}
                                  onClick={() => handleDeleteService(svc._id)}
                                >
                                  Delete
                                </Button>
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ),
            },
            {
              title: 'Expertise & Team',
              content: (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="lp-label" htmlFor="wiz-practiceAreas">Main Legal Practice Areas * (comma-separated)</label>
                      <input
                        id="wiz-practiceAreas"
                        value={practiceAreasStr}
                        onChange={(e) => {
                          setPracticeAreasStr(e.target.value);
                          clearFieldError('practiceAreas');
                        }}
                        placeholder="Corporate Law, IP, Employment Law"
                        className={`lp-input scroll-mt-24 ${fieldErrors.practiceAreas ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.practiceAreas && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.practiceAreas}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-industries">Industries Served (optional, comma-separated)</label>
                      <input
                        id="wiz-industries"
                        value={industriesStr}
                        onChange={(e) => setIndustriesStr(e.target.value)}
                        placeholder="Technology, SaaS, FinTech, Manufacturing"
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-yearsExperience">Years of Experience *</label>
                      <input
                        id="wiz-yearsExperience"
                        type="number"
                        min={0}
                        value={yearsExperience}
                        onChange={(e) => {
                          setYearsExperience(e.target.value);
                          clearFieldError('yearsExperience');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.yearsExperience ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.yearsExperience && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.yearsExperience}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-teamSize">Team Size *</label>
                      <select
                        id="wiz-teamSize"
                        value={teamSize}
                        onChange={(e) => {
                          setTeamSize(e.target.value);
                          clearFieldError('teamSize');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.teamSize ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      >
                        <option value="1 (Solo Practitioner)">1 (Solo Practitioner)</option>
                        <option value="2–10">2–10</option>
                        <option value="11–50">11–50</option>
                        <option value="51–200">51–200</option>
                        <option value="200+">200+</option>
                      </select>
                      {fieldErrors.teamSize && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.teamSize}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-specializations">Areas of Specialization (optional)</label>
                      <input
                        id="wiz-specializations"
                        value={specializationsStr}
                        onChange={(e) => setSpecializationsStr(e.target.value)}
                        placeholder="Cross-border M&A, DPDP Compliance"
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-languages">Languages Supported (optional)</label>
                      <input
                        id="wiz-languages"
                        value={languagesStr}
                        onChange={(e) => setLanguagesStr(e.target.value)}
                        placeholder="English, Hindi"
                        className="lp-input"
                      />
                    </div>
                  </div>

                  {/* Optional Team Members */}
                  <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--lp-inverse)]">
                      Team Members (Optional — {teamMembers.length} added)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        placeholder="Full Name"
                        value={memberDraft.name}
                        onChange={(e) => setMemberDraft((p) => ({ ...p, name: e.target.value }))}
                        className="lp-input text-xs"
                      />
                      <input
                        placeholder="Designation (e.g. Senior Partner)"
                        value={memberDraft.title}
                        onChange={(e) => setMemberDraft((p) => ({ ...p, title: e.target.value }))}
                        className="lp-input text-xs"
                      />
                      <input
                        placeholder="Practice Area"
                        value={memberDraft.practiceArea}
                        onChange={(e) => setMemberDraft((p) => ({ ...p, practiceArea: e.target.value }))}
                        className="lp-input text-xs"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (!memberDraft.name.trim() || !memberDraft.title.trim()) return;
                        setTeamMembers((prev) => [
                          ...prev,
                          {
                            name: memberDraft.name.trim(),
                            title: memberDraft.title.trim(),
                            practiceArea: memberDraft.practiceArea.trim() || undefined,
                          },
                        ]);
                        setMemberDraft({ name: '', title: '', practiceArea: '', experienceYears: '', bio: '', credentials: '' });
                      }}
                    >
                      Add Team Member
                    </Button>

                    {teamMembers.length > 0 && (
                      <div className="space-y-2 pt-2">
                        {teamMembers.map((m, idx) => (
                          <div key={idx} className="p-2.5 rounded-lg bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-between text-xs">
                            <span>
                              <strong>{m.name}</strong> — {m.title} {m.practiceArea ? `(${m.practiceArea})` : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => setTeamMembers((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-[var(--lp-primary-highlight)] font-bold"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            },
            {
              title: 'Contact & Locations',
              content: (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="lp-label" htmlFor="wiz-contactEmail">Official Contact Email *</label>
                      <input
                        id="wiz-contactEmail"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => {
                          setContactEmail(e.target.value);
                          clearFieldError('contactEmail');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.contactEmail ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.contactEmail && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.contactEmail}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-contactPhone">Business Phone *</label>
                      <input
                        id="wiz-contactPhone"
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]*"
                        value={contactPhone}
                        onChange={(e) => {
                          setContactPhone(sanitizePhoneDigits(e.target.value));
                          clearFieldError('contactPhone');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.contactPhone ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.contactPhone && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.contactPhone}</p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="lp-label" htmlFor="wiz-primaryOfficeAddress">Primary Office Address *</label>
                      <input
                        id="wiz-primaryOfficeAddress"
                        value={primaryOfficeAddress}
                        onChange={(e) => {
                          setPrimaryOfficeAddress(e.target.value);
                          clearFieldError('primaryOfficeAddress');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.primaryOfficeAddress ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.primaryOfficeAddress && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.primaryOfficeAddress}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-city">City *</label>
                      <input
                        id="wiz-city"
                        value={city}
                        onChange={(e) => {
                          setCity(e.target.value);
                          clearFieldError('city');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.city ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.city && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.city}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-state">State / Province</label>
                      <input
                        id="wiz-state"
                        value={stateProvince}
                        onChange={(e) => setStateProvince(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-country">Country *</label>
                      <input
                        id="wiz-country"
                        value={country}
                        onChange={(e) => {
                          setCountry(e.target.value);
                          clearFieldError('country');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.country ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.country && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.country}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-postal">Postal Code</label>
                      <input
                        id="wiz-postal"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-hours">Working Hours</label>
                      <input
                        id="wiz-hours"
                        value={operatingHours}
                        onChange={(e) => setOperatingHours(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-pref">Preferred Contact Method</label>
                      <select
                        id="wiz-pref"
                        value={preferredContactMethod}
                        onChange={(e) => setPreferredContactMethod(e.target.value)}
                        className="lp-input"
                      >
                        <option value="Portal & Email">Portal & Email</option>
                        <option value="Email">Email</option>
                        <option value="Phone">Phone</option>
                      </select>
                    </div>
                  </div>

                  {/* Additional Office Locations */}
                  <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 space-y-2">
                    <label className="lp-label">Additional Office Locations (optional)</label>
                    <div className="flex gap-2">
                      <input
                        value={newLocationInput}
                        onChange={(e) => setNewLocationInput(e.target.value)}
                        placeholder="e.g. Bengaluru, Delhi NCR"
                        className="lp-input"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          if (!newLocationInput.trim()) return;
                          setAdditionalLocations((prev) => [...prev, newLocationInput.trim()]);
                          setNewLocationInput('');
                        }}
                      >
                        Add
                      </Button>
                    </div>
                    {additionalLocations.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {additionalLocations.map((loc, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--lp-background)] border border-[var(--lp-border)] text-xs font-semibold"
                          >
                            {loc}
                            <button
                              type="button"
                              onClick={() => setAdditionalLocations((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            },
            {
              title: 'Verification & Review',
              content: (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="lp-label" htmlFor="wiz-repName">Authorized Representative *</label>
                      <input
                        id="wiz-repName"
                        value={repName}
                        onChange={(e) => {
                          setRepName(e.target.value);
                          clearFieldError('repName');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.repName ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.repName && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.repName}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-repTitle">Representative Title *</label>
                      <input
                        id="wiz-repTitle"
                        value={repTitle}
                        onChange={(e) => {
                          setRepTitle(e.target.value);
                          clearFieldError('repTitle');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.repTitle ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.repTitle && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.repTitle}</p>
                      )}
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="wiz-repEmail">Representative Email *</label>
                      <input
                        id="wiz-repEmail"
                        type="email"
                        value={repEmail}
                        onChange={(e) => {
                          setRepEmail(e.target.value);
                          clearFieldError('repEmail');
                        }}
                        className={`lp-input scroll-mt-24 ${fieldErrors.repEmail ? 'border-[var(--lp-primary-highlight)]' : ''}`}
                      />
                      {fieldErrors.repEmail && (
                        <p className="text-xs font-semibold text-[var(--lp-primary-highlight)] mt-1">{fieldErrors.repEmail}</p>
                      )}
                    </div>
                  </div>

                  {/* Document Upload */}
                  <div
                    id="wiz-verificationDocs-section"
                    tabIndex={-1}
                    className={`p-4 rounded-xl border bg-[var(--lp-surface)]/45 space-y-3 scroll-mt-24 ${
                      fieldErrors.verificationDocs ? 'border-[var(--lp-primary-highlight)]' : 'border-[var(--lp-border)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[var(--lp-inverse)]">Verification Documents *</p>
                        <p className="text-xs text-[var(--lp-muted)]">
                          Upload registration certificate or bar credentials (PDF, PNG, JPG, DOCX, max 2 MB).
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--lp-border)] bg-[var(--lp-background)] text-xs font-bold cursor-pointer focus-within:ring-2 focus-within:ring-[var(--lp-accent)]">
                        <Upload className="w-3.5 h-3.5" />
                        {docUploading ? 'Uploading...' : 'Upload Document'}
                        <input
                          id="wiz-verificationDocs"
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.docx,application/pdf,image/png,image/jpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          className="sr-only"
                          onChange={(e) => {
                            clearFieldError('verificationDocs');
                            handleUploadVerificationDoc(e);
                          }}
                          disabled={docUploading}
                        />
                      </label>
                    </div>
                    {fieldErrors.verificationDocs && (
                      <p className="text-xs font-semibold text-[var(--lp-primary-highlight)]">{fieldErrors.verificationDocs}</p>
                    )}

                    {verificationDocs.length > 0 && (
                      <div className="space-y-2">
                        {verificationDocs.map((doc, idx) => (
                          <div key={idx} className="p-2.5 rounded-lg bg-[var(--lp-background)] border border-[var(--lp-border)] flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 font-semibold">
                              <FileText className="w-3.5 h-3.5 text-[var(--lp-accent)]" />
                              {doc.fileName || doc.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => setVerificationDocs((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-[var(--lp-primary-highlight)] font-bold"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Full Profile Preview */}
                  <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/30 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-[var(--lp-inverse)]">Profile Review Summary</h4>
                      <button type="button" onClick={() => setCurrentStep(0)} className="underline font-bold">
                        Edit Details
                      </button>
                    </div>
                    <p><strong>Company:</strong> {name} ({legalEntityType})</p>
                    <p><strong>Services Added:</strong> {services.length}</p>
                    <p><strong>Practice Areas:</strong> {practiceAreasStr || '—'}</p>
                    <p><strong>Location:</strong> {city}, {country}</p>
                    <p><strong>Verification:</strong> Profile remains unverified until an administrator approves your submission.</p>
                  </div>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Custom Service Modal */}
      {serviceModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-xl max-h-[88vh] overflow-y-auto p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex items-center justify-between">
              <h3 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">
                {editingServiceId ? 'Edit Service' : 'Add Custom Legal Service'}
              </h3>
              <button type="button" onClick={() => setServiceModalOpen(false)} className="p-1.5 rounded border border-[var(--lp-border)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {svcModalError && (
              <p className="text-xs font-semibold text-[var(--lp-primary-highlight)]">{svcModalError}</p>
            )}

            <form onSubmit={handleSaveCustomService} className="space-y-3">
              <div>
                <label className="lp-label">Service Name *</label>
                <input
                  required
                  value={svcForm.title}
                  onChange={(e) => setSvcForm((p) => ({ ...p, title: e.target.value }))}
                  className="lp-input"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="lp-label">Category *</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={svcForm.suggestNewCategory}
                      onChange={(e) => setSvcForm((p) => ({ ...p, suggestNewCategory: e.target.checked }))}
                    />
                    Suggest New Category (requires Admin approval)
                  </label>
                </div>
                {svcForm.suggestNewCategory ? (
                  <input
                    required
                    value={svcForm.suggestedCategoryName}
                    onChange={(e) => setSvcForm((p) => ({ ...p, suggestedCategoryName: e.target.value }))}
                    placeholder="Enter suggested category name..."
                    className="lp-input"
                  />
                ) : (
                  <select
                    value={svcForm.categoryId}
                    onChange={(e) => setSvcForm((p) => ({ ...p, categoryId: e.target.value }))}
                    className="lp-input"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="lp-label">Short Description *</label>
                <input
                  required
                  value={svcForm.shortDescription}
                  onChange={(e) => setSvcForm((p) => ({ ...p, shortDescription: e.target.value }))}
                  maxLength={320}
                  className="lp-input"
                />
              </div>

              <div>
                <label className="lp-label">Detailed Description</label>
                <textarea
                  rows={3}
                  value={svcForm.detailedDescription}
                  onChange={(e) => setSvcForm((p) => ({ ...p, detailedDescription: e.target.value }))}
                  className="lp-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="lp-label">Scope of Work (one per line)</label>
                  <textarea rows={2} value={svcForm.scopeStr} onChange={(e) => setSvcForm((p) => ({ ...p, scopeStr: e.target.value }))} className="lp-input" />
                </div>
                <div>
                  <label className="lp-label">Deliverables (one per line)</label>
                  <textarea rows={2} value={svcForm.deliverablesStr} onChange={(e) => setSvcForm((p) => ({ ...p, deliverablesStr: e.target.value }))} className="lp-input" />
                </div>
              </div>

              <div>
                <label className="lp-label">Service Requirements (one per line)</label>
                <textarea rows={2} value={svcForm.reqsStr} onChange={(e) => setSvcForm((p) => ({ ...p, reqsStr: e.target.value }))} className="lp-input" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="lp-label">Pricing Model *</label>
                  <select
                    value={svcForm.pricingModel}
                    onChange={(e) =>
                      setSvcForm((p) => ({
                        ...p,
                        pricingModel: e.target.value as 'FIXED' | 'STARTING_FROM' | 'QUOTATION',
                      }))
                    }
                    className="lp-input"
                  >
                    <option value="FIXED">Fixed Price</option>
                    <option value="STARTING_FROM">Starting From</option>
                    <option value="QUOTATION">Custom Quotation</option>
                  </select>
                </div>
                {svcForm.pricingModel !== 'QUOTATION' && (
                  <>
                    <div>
                      <label className="lp-label">Price *</label>
                      <input
                        type="number"
                        min={1}
                        value={svcForm.price}
                        onChange={(e) => setSvcForm((p) => ({ ...p, price: e.target.value }))}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label">Currency</label>
                      <input
                        value={svcForm.currency}
                        onChange={(e) => setSvcForm((p) => ({ ...p, currency: e.target.value }))}
                        className="lp-input"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="lp-label">Est. Delivery (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={svcForm.deliveryDays}
                    onChange={(e) => setSvcForm((p) => ({ ...p, deliveryDays: e.target.value }))}
                    className="lp-input"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setServiceModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={svcSaving}>
                  {editingServiceId ? 'Save Changes' : 'Add Service'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
