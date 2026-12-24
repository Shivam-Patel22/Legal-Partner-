import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import {
  DEFAULT_PLAN_FEATURES,
  DEFAULT_PLAN_FEATURE_LABELS,
  SUBSCRIPTION_FEATURE_CATALOG,
  hasFeature,
  isPlanAtLeast,
  normalizePlanKey,
  resolveEffectivePlanFeatures,
} from '../src/config/subscriptionFeatures.js';
import { buildPracticeBillingPdf, toCsv } from '../src/utils/practiceDocuments.js';
import type { IPracticeBillingDoc } from '../src/models/practice.model.js';

describe('Centralized Subscription Features & Entitlements', () => {
  it('maps legacy plan keys cleanly without losing Firm tier access', () => {
    expect(normalizePlanKey('basic')).toBe('starter');
    expect(normalizePlanKey('starter')).toBe('starter');
    expect(normalizePlanKey('professional')).toBe('professional');
    expect(normalizePlanKey('business')).toBe('firm');
    expect(normalizePlanKey('firm')).toBe('firm');
    expect(normalizePlanKey('enterprise')).toBe('enterprise');
    expect(normalizePlanKey('unknown-tier')).toBeNull();
  });

  it('enforces tier hierarchy strictly across Starter, Professional, Firm, and Enterprise', () => {
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'basicDashboard')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'profileManagement')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'subscriptionManagement')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'paymentHistory')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'basicTaskManagement')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'advancedAnalytics')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'teamWorkload')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'customDashboard')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'invoiceGenerator')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'teamManagement')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.starter, 'customRoles')).toBe(false);

    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'basicDashboard')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'advancedAnalytics')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'teamWorkload')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'customDashboard')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'invoiceGenerator')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'followUpManagement')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'teamManagement')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.professional, 'customRoles')).toBe(false);

    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'basicDashboard')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'advancedAnalytics')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'teamWorkload')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'customDashboard')).toBe(false);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'teamManagement')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'internalComments')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.firm, 'customRoles')).toBe(false);

    expect(hasFeature(DEFAULT_PLAN_FEATURES.enterprise, 'basicDashboard')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.enterprise, 'advancedAnalytics')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.enterprise, 'teamWorkload')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.enterprise, 'customDashboard')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.enterprise, 'customRoles')).toBe(true);
    expect(hasFeature(DEFAULT_PLAN_FEATURES.enterprise, 'departmentManagement')).toBe(true);
    expect(isPlanAtLeast('firm', 'professional')).toBe(true);
    expect(isPlanAtLeast('starter', 'firm')).toBe(false);
  });

  it('preserves cumulative inheritance even when CMS stores a partial enabledFeatures array', () => {
    // Reproduces production bug where Enterprise plan doc only saved Enterprise-specific keys
    const partialEnterprise = resolveEffectivePlanFeatures('enterprise', ['departmentManagement']);
    expect(hasFeature(partialEnterprise, 'basicDashboard')).toBe(true);
    expect(hasFeature(partialEnterprise, 'basicTaskManagement')).toBe(true);
    expect(hasFeature(partialEnterprise, 'reportExport')).toBe(true);
    expect(hasFeature(partialEnterprise, 'followUpManagement')).toBe(true);
    expect(hasFeature(partialEnterprise, 'invoiceGenerator')).toBe(true);
    expect(hasFeature(partialEnterprise, 'teamManagement')).toBe(true);
    expect(hasFeature(partialEnterprise, 'departmentManagement')).toBe(true);
    expect(hasFeature(partialEnterprise, 'customDashboard')).toBe(true);

    const partialBusiness = resolveEffectivePlanFeatures('business', ['teamManagement']);
    expect(hasFeature(partialBusiness, 'followUpManagement')).toBe(true);
    expect(hasFeature(partialBusiness, 'invoiceGenerator')).toBe(true);
    expect(hasFeature(partialBusiness, 'teamManagement')).toBe(true);
    expect(hasFeature(partialBusiness, 'customRoles')).toBe(false);

    const partialProfessional = resolveEffectivePlanFeatures('professional', ['invoiceGenerator']);
    expect(hasFeature(partialProfessional, 'basicTaskManagement')).toBe(true);
    expect(hasFeature(partialProfessional, 'invoiceGenerator')).toBe(true);
    expect(hasFeature(partialProfessional, 'teamManagement')).toBe(false);

    // Unknown plan must never receive unauthorized entitlements
    expect(resolveEffectivePlanFeatures('unknown-tier', ['customRoles'])).toEqual([]);
  });

  it('removes all storage-based features from the new subscription catalog and labels', () => {
    const allLabels = Object.values(DEFAULT_PLAN_FEATURE_LABELS).flat().join(' ');
    const catalogLabels = SUBSCRIPTION_FEATURE_CATALOG.map((f) => `${f.label} ${f.description}`).join(' ');
    expect(allLabels).not.toMatch(/GB document storage|storage/i);
    expect(catalogLabels).not.toMatch(/GB document storage|cloud storage/i);
  });

  it('generates valid CSV and service invoice PDF locally without cloud storage', () => {
    const csv = toCsv(['Title', 'Status'], [['Draft "NDA", v1', 'TODO']]);
    expect(csv).toContain('"Draft ""NDA"", v1",TODO');

    const mockDoc = {
      docType: 'INVOICE',
      docNumber: 'SVC-INV-2026-001',
      userId: new mongoose.Types.ObjectId(),
      customerName: 'Acme Corp',
      lineItems: [{ description: 'Advisory Fee', quantity: 2, rate: 5000, amount: 10000 }],
      subtotal: 10000,
      taxRate: 18,
      taxAmount: 1800,
      totalAmount: 11800,
      currency: 'INR',
      issuedAt: new Date('2026-12-22T00:00:00Z'),
    } as unknown as IPracticeBillingDoc;

    const pdf = buildPracticeBillingPdf(mockDoc).toString('utf8');
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdf).toContain('SVC-INV-2026-001');
    expect(pdf).toContain('INR 11800.00');
  });
});
