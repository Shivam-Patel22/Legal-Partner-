export interface OnboardingCompanyInput {
  name?: string;
  legalEntityType?: string;
  registrationNumber?: string;
  description?: string;
  registrationCountry?: string;
  registeredAddress?: string;
  practiceAreas?: string[];
  yearsExperience?: number;
  teamSize?: string;
  contactEmail?: string;
  contactPhone?: string;
  primaryOfficeAddress?: string;
  city?: string;
  headquarters?: string;
  country?: string;
  authorizedRepresentative?: {
    name?: string;
    title?: string;
    email?: string;
  };
  verificationDocuments?: Array<{ title?: string; documentId?: string; fileName?: string }>;
}

export interface OnboardingServiceInput {
  _id?: string;
  title?: string;
  categoryId?: string | { _id?: string };
  suggestedCategoryName?: string;
  shortDescription?: string;
  pricingModel?: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: number;
}

export interface ProfileCompletionBreakdown {
  totalPercent: number;
  steps: Array<{
    stepIndex: number;
    label: string;
    weight: number;
    earned: number;
    complete: boolean;
  }>;
}

const ENTITY_TYPES_WITHOUT_REG_NUMBER = new Set([
  'Sole Proprietorship',
  'Individual Practitioner',
]);

export function requiresRegistrationNumber(legalEntityType?: string): boolean {
  if (!legalEntityType) return true;
  return !ENTITY_TYPES_WITHOUT_REG_NUMBER.has(legalEntityType);
}

export function isValidServiceRecord(svc: OnboardingServiceInput): boolean {
  const hasTitle = Boolean(svc.title && svc.title.trim().length >= 3);
  const hasCategory = Boolean(
    (typeof svc.categoryId === 'string' && svc.categoryId.trim().length > 0) ||
      (typeof svc.categoryId === 'object' && svc.categoryId?._id) ||
      (svc.suggestedCategoryName && svc.suggestedCategoryName.trim().length >= 2)
  );
  const hasShortDesc = Boolean(svc.shortDescription && svc.shortDescription.trim().length >= 10);
  const hasValidPricing =
    svc.pricingModel === 'QUOTATION' ||
    (typeof svc.price === 'number' && !Number.isNaN(svc.price) && svc.price > 0);

  return hasTitle && hasCategory && hasShortDesc && hasValidPricing;
}

/**
 * Calculates company profile completion percentage (0-100%) from actual valid required fields
 * across all 5 onboarding steps:
 * - Company Details: 25%
 * - Services Offered: 25%
 * - Expertise & Team: 15%
 * - Contact & Locations: 15%
 * - Verification & Review: 20%
 */
export function calculateProfileCompletion(
  company: OnboardingCompanyInput,
  services: OnboardingServiceInput[]
): ProfileCompletionBreakdown {
  // 1. Company Details (25%)
  const step1Checks = [
    Boolean(company.name && company.name.trim().length >= 2),
    Boolean(company.legalEntityType && company.legalEntityType.trim().length >= 2),
    Boolean(company.description && company.description.trim().length >= 20),
    Boolean(company.registrationCountry && company.registrationCountry.trim().length >= 2),
    Boolean(company.registeredAddress && company.registeredAddress.trim().length >= 5),
    ...(requiresRegistrationNumber(company.legalEntityType)
      ? [Boolean(company.registrationNumber && company.registrationNumber.trim().length >= 2)]
      : []),
  ];
  const step1Ratio = step1Checks.filter(Boolean).length / step1Checks.length;
  const step1Earned = Math.round(step1Ratio * 25);

  // 2. Services Offered (25%)
  const validServices = services.filter(isValidServiceRecord);
  const step2Earned = validServices.length > 0 ? 25 : 0;

  // 3. Expertise & Team (15%)
  const step3Checks = [
    Boolean(company.practiceAreas && company.practiceAreas.length > 0),
    typeof company.yearsExperience === 'number' && company.yearsExperience >= 0,
    Boolean(company.teamSize && company.teamSize.trim().length > 0),
  ];
  const step3Ratio = step3Checks.filter(Boolean).length / step3Checks.length;
  const step3Earned = Math.round(step3Ratio * 15);

  // 4. Contact & Locations (15%)
  const emailValid = Boolean(
    company.contactEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.contactEmail.trim())
  );
  const cityPresent = Boolean(
    (company.city && company.city.trim().length >= 2) ||
      (company.headquarters && company.headquarters.trim().length >= 2 && company.headquarters !== 'Pending')
  );
  const step4Checks = [
    emailValid,
    Boolean(company.contactPhone && /^\d{10}$/.test(company.contactPhone.trim())),
    Boolean(company.primaryOfficeAddress && company.primaryOfficeAddress.trim().length >= 5),
    cityPresent,
    Boolean(company.country && company.country.trim().length >= 2),
  ];
  const step4Ratio = step4Checks.filter(Boolean).length / step4Checks.length;
  const step4Earned = Math.round(step4Ratio * 15);

  // 5. Verification & Review (20%)
  const repEmailValid = Boolean(
    company.authorizedRepresentative?.email &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.authorizedRepresentative.email.trim())
  );
  const step5Checks = [
    Boolean(company.authorizedRepresentative?.name && company.authorizedRepresentative.name.trim().length >= 2),
    Boolean(company.authorizedRepresentative?.title && company.authorizedRepresentative.title.trim().length >= 2),
    repEmailValid,
    Boolean(company.verificationDocuments && company.verificationDocuments.length > 0),
  ];
  const step5Ratio = step5Checks.filter(Boolean).length / step5Checks.length;
  const step5Earned = Math.round(step5Ratio * 20);

  const totalPercent = Math.min(
    100,
    step1Earned + step2Earned + step3Earned + step4Earned + step5Earned
  );

  return {
    totalPercent,
    steps: [
      { stepIndex: 0, label: 'Company Details', weight: 25, earned: step1Earned, complete: step1Earned === 25 },
      { stepIndex: 1, label: 'Services Offered', weight: 25, earned: step2Earned, complete: step2Earned === 25 },
      { stepIndex: 2, label: 'Expertise & Team', weight: 15, earned: step3Earned, complete: step3Earned === 15 },
      { stepIndex: 3, label: 'Contact & Locations', weight: 15, earned: step4Earned, complete: step4Earned === 15 },
      { stepIndex: 4, label: 'Verification & Review', weight: 20, earned: step5Earned, complete: step5Earned === 20 },
    ],
  };
}
