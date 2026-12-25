'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Info, Loader2, ShieldCheck } from 'lucide-react';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';
import { trackEvent } from '@/lib/analytics';
import { apiClient } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/loadRazorpay';

type BillingCycle = 'monthly' | 'yearly';

interface Plan {
  id: string;
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  monthlyPeriod?: string;
  yearlyPeriod?: string;
  billingOptions?: 'BOTH' | 'MONTHLY_ONLY' | 'YEARLY_ONLY' | 'CUSTOM';
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref?: string;
  highlighted?: boolean;
  disconnectedNote?: boolean;
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: '₹799',
    yearlyPrice: '₹7,990',
    monthlyPeriod: '/month',
    yearlyPeriod: '/year',
    description: 'For individual legal professionals.',
    features: [
      '1 Active Job Requirement Posting',
      'Basic Job & Applicant Management',
      'Professional Profile Management',
      'Personal Dashboard',
      'Existing Client Management',
      'Basic Enquiry Management',
      'Appointment Management',
      'Basic Task Management',
      'Calendar View',
      'Basic In-App Notifications',
      'Subscription Management',
      'Payment History',
      'Basic Activity Overview',
    ],
    ctaLabel: 'Buy Now',
    disconnectedNote: true,
  },
  {
    id: 'professional',
    name: 'Professional',
    monthlyPrice: '₹1,499',
    yearlyPrice: '₹14,990',
    monthlyPeriod: '/month',
    yearlyPeriod: '/year',
    description: 'For independent legal professionals handling multiple matters.',
    features: [
      'Everything in Starter',
      '3 Active Job Requirement Postings',
      'Custom Screening Questions & Applicant Notes',
      'Interview Scheduling & CSV Applicant Export',
      'Advanced Dashboard Analytics',
      'Advanced Enquiry Management',
      'Advanced Task Management',
      'Follow-up Management',
      'Automated Task Deadline Reminders',
      'Advanced Calendar Management',
      'Invoice Generator',
      'Quotation Generator',
      'PDF and CSV Report Export',
      'Document Templates',
      'Monthly Performance Reports',
      'Advanced Search and Filters',
      'Advanced Activity History',
    ],
    ctaLabel: 'Buy Now',
    highlighted: true,
    disconnectedNote: true,
  },
  {
    id: 'business',
    name: 'Business',
    monthlyPrice: '₹2,999',
    yearlyPrice: '₹29,990',
    monthlyPeriod: '/month',
    yearlyPeriod: '/year',
    description: 'For law firms and professional teams.',
    features: [
      'Everything in Professional',
      '10 Active Job Requirement Postings',
      'Multiple Authorized Recruiters & Team Hiring',
      'Internal Applicant Comments & Recruitment Reports',
      'Multiple Team Member Accounts',
      'Team Member Management',
      'Role-Based Permissions',
      'Task Assignment',
      'Shared Team Calendar',
      'Team Activity Dashboard',
      'Internal Notes and Comments',
      'Team Performance Reports',
      'Task Status Tracking',
      'Team-Wise Work Overview',
      'Admin Activity Log',
      'Advanced Dashboard Filters',
    ],
    ctaLabel: 'Buy Now',
    disconnectedNote: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: 'Custom',
    yearlyPrice: 'Custom',
    description: 'For larger legal organisations and corporate legal departments.',
    features: [
      'Everything in Business',
      'Custom Active Job Posting Limit',
      'Department-Wise Recruitment Management',
      'Organisation-Wide Recruitment Analytics',
      'Custom User Roles and Permissions',
      'Multiple Department Management',
      'Organisation-Wide Activity Monitoring',
      'Advanced Administrative Reports',
      'Custom Report Generation',
      'Bulk CSV Exports',
      'Custom Dashboard Configuration',
      'Advanced Audit Log Access',
      'Customisation Settings',
      'Priority Technical Support',
    ],
    ctaLabel: 'Contact Sales',
    disconnectedNote: true,
  },
];

const COMPARISON_SECTIONS: Array<{
  category: string;
  rows: Array<{ label: string; starter: boolean; professional: boolean; firm: boolean; enterprise: boolean }>;
}> = [
  {
    category: 'Dashboard & Profile',
    rows: [
      { label: 'Professional Profile Management', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Personal Dashboard & Activity Overview', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Subscription Management & Payment History', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Advanced Dashboard Analytics', starter: false, professional: true, firm: true, enterprise: true },
      { label: 'Custom Dashboard Configuration', starter: false, professional: false, firm: false, enterprise: true },
    ],
  },
  {
    category: 'Productivity & Calendar',
    rows: [
      { label: 'Client & Enquiry Management', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Appointments, Tasks & Calendar View', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Follow-up Management & Deadline Reminders', starter: false, professional: true, firm: true, enterprise: true },
      { label: 'Advanced Search & Filters', starter: false, professional: true, firm: true, enterprise: true },
    ],
  },
  {
    category: 'Billing, Documents & Reports',
    rows: [
      { label: 'Service Invoice & Quotation Generator (PDF)', starter: false, professional: true, firm: true, enterprise: true },
      { label: 'Document Templates', starter: false, professional: true, firm: true, enterprise: true },
      { label: 'PDF & CSV Report Export', starter: false, professional: true, firm: true, enterprise: true },
      { label: 'Custom Report Generation & Bulk CSV Export', starter: false, professional: false, firm: false, enterprise: true },
    ],
  },
  {
    category: 'Jobs & Recruitment',
    rows: [
      { label: 'Active Job Posting Limits (1 / 3 / 10 / Custom)', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Job Requirement & Applicant Management', starter: true, professional: true, firm: true, enterprise: true },
      { label: 'Screening Questions, Interviews & CSV Export', starter: false, professional: true, firm: true, enterprise: true },
      { label: 'Team Recruitment & Internal Applicant Comments', starter: false, professional: false, firm: true, enterprise: true },
      { label: 'Department-Wise Hiring & Custom Job Limits', starter: false, professional: false, firm: false, enterprise: true },
    ],
  },
  {
    category: 'Team & Enterprise Controls',
    rows: [
      { label: 'Multiple Team Member Accounts & Roles', starter: false, professional: false, firm: true, enterprise: true },
      { label: 'Task Assignment & Internal Comments', starter: false, professional: false, firm: true, enterprise: true },
      { label: 'Shared Team Calendar & Workload Reports', starter: false, professional: false, firm: true, enterprise: true },
      { label: 'Admin Activity Log', starter: false, professional: false, firm: true, enterprise: true },
      { label: 'Custom User Roles & Multiple Departments', starter: false, professional: false, firm: false, enterprise: true },
      { label: 'Organisation-Wide Monitoring & Priority Support', starter: false, professional: false, firm: false, enterprise: true },
    ],
  },
];

const SUBSCRIPTION_FAQS = [
  {
    title: 'Billing',
    body: 'Monthly and annual options are proposed. Applicable taxes should be shown separately.',
  },
  {
    title: 'Renewal',
    body: 'Automatic renewal must require clear customer consent and provide accessible cancellation.',
  },
  {
    title: 'Upgrade and downgrade',
    body: 'Explain when plan changes take effect and how prorated amounts are handled.',
  },
  {
    title: 'Payment confirmation',
    body: 'Paid entitlements must only be activated following successful server-side payment verification once payment integration is implemented.',
  },
  {
    title: 'Failed payments',
    body: 'A retry and grace-period policy should be defined before restricting paid features.',
  },
  {
    title: 'Cancellation and expiry',
    body: 'Explain access end dates, data export, and retention arrangements.',
  },
  {
    title: 'Invoices',
    body: 'Provide payment receipts and tax invoices where legally required after payment functionality becomes available.',
  },
];

function PlanCard({
  plan,
  billing,
  busy,
  highlightedByRetry,
  notice,
  onBuyNow,
}: {
  plan: Plan;
  billing: BillingCycle;
  busy?: boolean;
  highlightedByRetry?: boolean;
  notice?: string | null;
  onBuyNow?: (plan: Plan, billing: BillingCycle) => void;
}) {
  const effectiveBilling: BillingCycle =
    plan.billingOptions === 'MONTHLY_ONLY'
      ? 'monthly'
      : plan.billingOptions === 'YEARLY_ONLY'
        ? 'yearly'
        : billing;
  const price = effectiveBilling === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
  const period = effectiveBilling === 'yearly' ? plan.yearlyPeriod : plan.monthlyPeriod;
  const isPurchasable = !plan.ctaHref && plan.id !== 'enterprise';

  return (
    <div
      className={`rounded-2xl bg-[#FFFFFF] p-7 flex flex-col justify-between gap-7 border transition-colors ${
        plan.highlighted || highlightedByRetry
          ? 'border-[#438E91] shadow-[0_14px_34px_-16px_rgba(8,8,8,0.16)]'
          : 'border-[#DCD8D1] hover:border-[#080808]/40'
      }`}
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#438E91]">
              {plan.name}
            </h2>
            {plan.highlighted && (
              <span className="rounded-full bg-[#E4F0E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#080808]">
                Popular
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-1 min-h-[48px]">
            <span className="text-[36px] sm:text-[40px] font-bold tracking-[-0.03em] text-[#080808] tabular-nums">
              {price}
            </span>
            {period && (
              <span className="text-[14px] font-medium text-[#414141]">{period}</span>
            )}
          </div>

          <p className="text-[14px] text-[#414141] leading-relaxed">{plan.description}</p>
        </div>

        <ul className="space-y-2.5 pt-4 border-t border-[#DCD8D1]/80">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-[14px] text-[#080808] leading-snug">
              <Check className="w-4 h-4 text-[#438E91] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        {plan.ctaHref ? (
          <Link
            href={plan.ctaHref}
            onClick={() => trackEvent('pricing_plan_selected', { planId: plan.id })}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#080808] bg-transparent text-[#080808] px-5 py-3 text-[14px] font-semibold hover:bg-[#080808] hover:text-[#FFFFFF] transition-colors"
          >
            {plan.ctaLabel}
            <ArrowRight className="w-4 h-4 lp-cta-arrow" aria-hidden="true" />
          </Link>
        ) : isPurchasable ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onBuyNow?.(plan, effectiveBilling)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold transition-colors bg-[#080808] border border-[#080808] text-[#FFFFFF] hover:bg-[#1f1f1f] disabled:opacity-60"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {plan.ctaLabel}
          </button>
        ) : (
          <Link
            href="/contact"
            className="w-full inline-flex items-center justify-center rounded-full px-5 py-3 text-[14px] font-semibold transition-colors border border-[#080808] bg-transparent text-[#080808] hover:bg-[#080808] hover:text-[#FFFFFF]"
          >
            {plan.ctaLabel}
          </Link>
        )}
        {notice && (
          <p className="text-center text-[12px] text-[#8F5B00] font-medium leading-snug">
            {notice}
          </p>
        )}
        {!notice && plan.disconnectedNote && (
          <p className="text-center text-[11px] text-[#5c5a55]">
            Online plan purchases will be available soon.
          </p>
        )}
      </div>
    </div>
  );
}

export function PricingPageClient() {
  const router = useRouter();
  const [billing, setBilling] = useState<BillingCycle>('monthly');
  const [plans, setPlans] = useState<Plan[]>(PLANS);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [planNotices, setPlanNotices] = useState<Record<string, string>>({});
  const [retryPlanKey, setRetryPlanKey] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cycleParam = params.get('cycle');
      if (cycleParam === 'yearly' || cycleParam === 'monthly') {
        setBilling(cycleParam);
      }
      const planParam = params.get('plan');
      if (planParam) {
        setRetryPlanKey(planParam.toLowerCase());
      }
    }
    trackEvent('pricing_viewed');
    apiClient<
      Array<{
        _id: string;
        planKey: string;
        name: string;
        description: string;
        monthlyPrice: string;
        yearlyPrice: string;
        monthlyPeriod?: string;
        yearlyPeriod?: string;
        billingOptions?: 'BOTH' | 'MONTHLY_ONLY' | 'YEARLY_ONLY' | 'CUSTOM';
        features: string[];
        ctaLabel: string;
        ctaHref?: string;
        highlighted?: boolean;
        disconnectedNote?: boolean;
      }>
    >('/cms/pricing-plans').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setPlans(
          res.data.map((p) => ({
            id: p.planKey || p._id,
            name: p.name,
            description: p.description,
            monthlyPrice: p.monthlyPrice,
            yearlyPrice: p.yearlyPrice,
            monthlyPeriod: p.monthlyPeriod,
            yearlyPeriod: p.yearlyPeriod,
            billingOptions: p.billingOptions,
            features: Array.isArray(p.features) ? p.features : [],
            ctaLabel: p.ctaLabel,
            ctaHref: p.ctaHref,
            highlighted: Boolean(p.highlighted),
            disconnectedNote: p.disconnectedNote !== false,
          }))
        );
      }
    });
  }, []);

  const handleBuyNow = async (plan: Plan, effectiveBilling: BillingCycle) => {
    if (busyPlanId) return;
    setBusyPlanId(plan.id);
    setPlanNotices((prev) => {
      const next = { ...prev };
      delete next[plan.id];
      return next;
    });
    trackEvent('pricing_plan_selected', { planId: plan.id });

    try {
      const res = await apiClient<{
        transaction?: { transactionId: string; status: string };
        order?: {
          gateway?: string;
          gatewayOrderId?: string;
          publicKey?: string;
          checkoutUrl?: string;
          mode?: 'test' | 'live';
          clientPayload?: {
            keyId?: string;
            orderId?: string;
            amount?: number;
            currency?: string;
            businessName?: string;
            description?: string;
            prefill?: { name?: string; email?: string; contact?: string };
          };
        };
      }>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.id, billingCycle: effectiveBilling }),
      });

      if (!res.success) {
        const code = res.error?.code;
        if (code === 'UNAUTHORIZED') {
          router.push(
            `/auth/login?next=${encodeURIComponent(
              `/providers/pricing?plan=${encodeURIComponent(plan.id)}&cycle=${effectiveBilling}`
            )}`
          );
          return;
        }
        setPlanNotices((prev) => ({
          ...prev,
          [plan.id]:
            code === 'PAYMENT_GATEWAY_NOT_CONFIGURED'
              ? 'Online payment gateway is awaiting official provider configuration. No charge was made.'
              : res.error?.message || 'Unable to start checkout right now. Please try again.',
        }));
        return;
      }

      if (res.data?.order?.checkoutUrl) {
        window.location.href = res.data.order.checkoutUrl;
        return;
      }

      const transactionId = res.data?.transaction?.transactionId;
      const rzp = res.data?.order?.clientPayload;
      const keyId = rzp?.keyId || res.data?.order?.publicKey;
      const orderId = rzp?.orderId || res.data?.order?.gatewayOrderId;

      if (transactionId && keyId && orderId && typeof rzp?.amount === 'number') {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setPlanNotices((prev) => ({
            ...prev,
            [plan.id]: 'Unable to load Razorpay Checkout. Please check your connection and retry.',
          }));
          return;
        }

        let handled = false;
        const checkout = new window.Razorpay({
          key: keyId,
          amount: rzp.amount,
          currency: rzp.currency || 'INR',
          name: rzp.businessName || 'Legal Partner',
          description: rzp.description || `${plan.name} Plan (${effectiveBilling})`,
          order_id: orderId,
          prefill: rzp.prefill,
          theme: { color: '#080808' },
          handler: async (response) => {
            handled = true;
            const verifyRes = await apiClient<{ transaction?: { status?: string } }>(
              '/payments/verify',
              {
                method: 'POST',
                body: JSON.stringify({
                  transactionId,
                  gatewayOrderId: response.razorpay_order_id,
                  gatewayPaymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature,
                }),
              }
            );
            const finalStatus = verifyRes.data?.transaction?.status;
            if (verifyRes.success && finalStatus === 'SUCCESS') {
              router.push(`/payment/success?transactionId=${encodeURIComponent(transactionId)}`);
            } else if (finalStatus === 'FAILED') {
              router.push(`/payment/failed?transactionId=${encodeURIComponent(transactionId)}`);
            } else {
              router.push(`/payment/pending?transactionId=${encodeURIComponent(transactionId)}`);
            }
          },
          modal: {
            ondismiss: async () => {
              if (handled) return;
              const cancelRes = await apiClient<{ transaction?: { status?: string } }>(
                `/payments/cancel/${encodeURIComponent(transactionId)}`,
                { method: 'POST' }
              );
              if (cancelRes.data?.transaction?.status === 'SUCCESS') {
                router.push(`/payment/success?transactionId=${encodeURIComponent(transactionId)}`);
              } else {
                router.push(`/payment/cancelled?transactionId=${encodeURIComponent(transactionId)}`);
              }
            },
          },
        });
        checkout.open();
        return;
      }

      if (transactionId) {
        router.push(`/payment/pending?transactionId=${encodeURIComponent(transactionId)}`);
      }
    } catch {
      setPlanNotices((prev) => ({
        ...prev,
        [plan.id]: 'Unable to connect to the server. Please try again.',
      }));
    } finally {
      setBusyPlanId(null);
    }
  };

  const topRow = plans.slice(0, 3);
  const bottomRow = plans.slice(3);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1">
        {/* TOP SECTION */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 sm:pt-18 lg:pt-20 pb-12 text-center space-y-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
            Service Provider Plans
          </p>
          <h1 className="font-bold text-[clamp(2.25rem,4.6vw,3.8rem)] leading-[1.06] tracking-[-0.03em] text-[#080808] max-w-3xl mx-auto">
            Simple plans. Better practice management.
          </h1>
          <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#414141] max-w-2xl mx-auto">
            Legal Partner provides structured workspace and operational tools for law firms and legal service providers—so you can manage teams, documents, quotations, and invoicing in one place.
          </p>

          {/* Monthly / Yearly Toggle */}
          <div className="pt-4 flex flex-col items-center gap-2.5">
            <div
              role="group"
              aria-label="Billing cycle"
              className="inline-flex items-center rounded-full bg-[#EFEBE5] border border-[#DCD8D1] p-1"
            >
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                aria-pressed={billing === 'monthly'}
                className={`rounded-full px-5 py-2 text-[14px] font-semibold transition-colors ${
                  billing === 'monthly'
                    ? 'bg-[#080808] text-[#FFFFFF]'
                    : 'text-[#414141] hover:text-[#080808]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                aria-pressed={billing === 'yearly'}
                className={`rounded-full px-5 py-2 text-[14px] font-semibold transition-colors ${
                  billing === 'yearly'
                    ? 'bg-[#080808] text-[#FFFFFF]'
                    : 'text-[#414141] hover:text-[#080808]'
                }`}
              >
                Yearly
              </button>
            </div>
            <p className="text-[13px] font-medium text-[#438E91] min-h-[20px]">
              {billing === 'yearly'
                ? 'Yearly billing includes 2 months equivalent savings.'
                : 'Switch to Yearly billing for 2 months equivalent savings.'}
            </p>
          </div>
        </section>

        {/* PRICING GRID — 3 cols top, 2 centered bottom on desktop */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pb-20 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topRow.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                billing={billing}
                busy={busyPlanId === plan.id}
                highlightedByRetry={retryPlanKey === plan.id.toLowerCase()}
                notice={planNotices[plan.id] || null}
                onBuyNow={handleBuyNow}
              />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:max-w-[850px] lg:mx-auto">
            {bottomRow.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                billing={billing}
                busy={busyPlanId === plan.id}
                highlightedByRetry={retryPlanKey === plan.id.toLowerCase()}
                notice={planNotices[plan.id] || null}
                onBuyNow={handleBuyNow}
              />
            ))}
          </div>

          <div className="pt-4 flex items-center justify-center gap-2 text-[13px] text-[#414141] text-center">
            <ShieldCheck className="w-4 h-4 text-[#438E91] shrink-0" aria-hidden="true" />
            <span>
              Plans cover software and operational workspace features only. Professional verification remains completely independent of subscription purchases.
            </span>
          </div>
        </section>

        {/* FEATURE COMPARISON TABLE */}
        <section className="border-t border-[#DCD8D1] bg-[#EFEBE5]/50 py-16 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                Plan Comparison
              </p>
              <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-bold tracking-[-0.02em] text-[#080808]">
                Compare features across all plans
              </h2>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF]">
              <table className="w-full min-w-[680px] text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#DCD8D1] bg-[#F7F4EF]">
                    <th className="py-4 px-5 font-bold text-[#080808]">Feature</th>
                    <th className="py-4 px-4 text-center font-bold text-[#080808]">Starter</th>
                    <th className="py-4 px-4 text-center font-bold text-[#438E91]">Professional</th>
                    <th className="py-4 px-4 text-center font-bold text-[#080808]">Business</th>
                    <th className="py-4 px-4 text-center font-bold text-[#080808]">Enterprise</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCD8D1]/70">
                  {COMPARISON_SECTIONS.flatMap((section) => [
                    <tr key={`cat-${section.category}`} className="bg-[#F7F4EF]/60">
                      <td
                        colSpan={5}
                        className="py-2.5 px-5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#438E91]"
                      >
                        {section.category}
                      </td>
                    </tr>,
                    ...section.rows.map((row) => (
                      <tr key={row.label} className="hover:bg-[#F7F4EF]/40">
                        <td className="py-3 px-5 text-[#080808] font-medium">{row.label}</td>
                        {(['starter', 'professional', 'firm', 'enterprise'] as const).map((tier) => (
                          <td key={tier} className="py-3 px-4 text-center">
                            {row[tier] ? (
                              <Check className="w-4 h-4 text-[#438E91] mx-auto" aria-label="Included" />
                            ) : (
                              <span className="text-[#8E8A82]" aria-label="Not included">
                                —
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    )),
                  ])}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FREE FOR CUSTOMERS AND CLIENTS */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20">
          <div className="rounded-[24px] bg-[#E4F0E8] border border-[#DCD8D1] p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                <Info className="w-4 h-4" aria-hidden="true" />
                For Customers &amp; Clients
              </div>
              <h2 className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-[-0.02em] text-[#080808]">
                Legal Partner is free for customers and clients.
              </h2>
              <p className="text-[15px] text-[#414141] leading-relaxed">
                These subscription plans apply strictly to service providers and their operational workspace features. Regular customers do not need a subscription to use discovery features.
              </p>
            </div>
            <div className="lg:col-span-5">
              <ul className="space-y-2.5 text-[14px] font-medium text-[#080808]">
                {[
                  'Create a free customer account',
                  'Browse available legal services',
                  'Explore service provider information',
                  'Discover legal professionals and organisations',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 rounded-xl bg-[#FFFFFF] border border-[#DCD8D1] px-4 py-3">
                    <Check className="w-4 h-4 text-[#438E91] shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* SUBSCRIPTION INFORMATION & FAQ */}
        <section className="border-t border-[#DCD8D1] py-16 lg:py-20">
          <div className="max-w-[820px] mx-auto px-5 sm:px-8 space-y-8">
            <div className="text-center space-y-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
                Subscription Disclosures
              </p>
              <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-bold tracking-[-0.02em] text-[#080808]">
                Subscription information and FAQ
              </h2>
            </div>

            <div className="space-y-3">
              {SUBSCRIPTION_FAQS.map((item) => (
                <details
                  key={item.title}
                  className="group rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] px-6 py-4"
                >
                  <summary className="list-none cursor-pointer flex items-center justify-between gap-4 text-[15px] font-semibold text-[#080808]">
                    <span>{item.title}</span>
                    <span className="text-[#438E91] text-xl leading-none group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="text-[14px] text-[#414141] leading-relaxed pt-3 mt-3 border-t border-[#DCD8D1]/70">
                    {item.body}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <CustomFooter />
    </div>
  );
}
