import mongoose from 'mongoose';
import {
  RegulatoryApprovalModel,
  type RegulatoryFeatureKey,
} from '../models/engagement.model.js';
import { CompanyModel } from '../models/company.model.js';

export const REGULATORY_FEATURE_LABELS: Record<
  RegulatoryFeatureKey,
  { title: string; ruleReference: string; description: string }
> = {
  ADVOCATE_OPEN_BIDDING: {
    title: 'Advocate Open Competitive Bidding',
    ruleReference: 'Bar Council of India Rule 36',
    description:
      'Controls whether verified Advocates / Law Firms can submit competitive price bids on open uninvited customer requirements.',
  },
  ADVOCATE_COMMISSION: {
    title: 'Advocate Fee Commission Deduction',
    ruleReference: 'Bar Council of India Rule 36 / Fee Sharing',
    description:
      'Controls whether percentage commission deductions are applied to Advocate / Law Firm fee settlements.',
  },
  ADVOCATE_LEAD_SELLING: {
    title: 'Advocate Paid Lead Unlocking',
    ruleReference: 'Bar Council of India Rule 36',
    description:
      'Controls whether Advocates / Law Firms can purchase or unlock customer inquiry leads.',
  },
  ADVOCATE_AUTOMATED_ALLOCATION: {
    title: 'Advocate Automated Lead Allocation',
    ruleReference: 'Bar Council of India Rule 36',
    description:
      'Controls whether the platform automatically assigns or ranks Advocates / Law Firms for customer matters.',
  },
};

export async function getRegulatoryGates() {
  const existing = await RegulatoryApprovalModel.find().lean();
  const byKey = new Map(existing.map((item) => [item.featureKey, item]));

  return (Object.keys(REGULATORY_FEATURE_LABELS) as RegulatoryFeatureKey[]).map((key) => {
    const record = byKey.get(key);
    return {
      featureKey: key,
      ...REGULATORY_FEATURE_LABELS[key],
      isEnabled: Boolean(record?.isEnabled),
      reviewingAuthority: record?.reviewingAuthority ?? '',
      approvalDate: record?.approvalDate ?? null,
      referenceDocument: record?.referenceDocument ?? '',
      notes: record?.notes ?? '',
      updatedAt: record?.updatedAt ?? null,
    };
  });
}

export async function isRegulatoryFeatureEnabled(featureKey: RegulatoryFeatureKey): Promise<boolean> {
  const record = await RegulatoryApprovalModel.findOne({ featureKey }).select('isEnabled').lean();
  return Boolean(record?.isEnabled);
}

export async function checkAdvocateOpenBiddingEligibility(params: {
  companyId?: string | null;
  invitedCompanyIds: mongoose.Types.ObjectId[];
}): Promise<{ allowed: boolean; reason?: string }> {
  if (!params.companyId || !mongoose.Types.ObjectId.isValid(params.companyId)) {
    return { allowed: true };
  }

  const company = await CompanyModel.findById(params.companyId)
    .select('professionalClassification legalEntityType')
    .lean();

  if (!company) {
    return { allowed: false, reason: 'Provider company not found.' };
  }

  const isLawFirm =
    company.professionalClassification === 'LAWYER_OR_LAW_FIRM' ||
    (!company.professionalClassification &&
      /law\s*firm|advocate|attorney|legal\s*practice/i.test(company.legalEntityType || ''));

  if (!isLawFirm) {
    return { allowed: true };
  }

  const isInvited = params.invitedCompanyIds.some((id) => String(id) === String(params.companyId));
  if (isInvited) {
    return { allowed: true };
  }

  const openBiddingApproved = await isRegulatoryFeatureEnabled('ADVOCATE_OPEN_BIDDING');
  if (!openBiddingApproved) {
    return {
      allowed: false,
      reason:
        'Open competitive bidding on uninvited requirements is disabled for Advocates/Law Firms pending explicit regulatory approval under Bar Council of India Rule 36. You may respond when directly invited by a customer.',
    };
  }

  return { allowed: true };
}
