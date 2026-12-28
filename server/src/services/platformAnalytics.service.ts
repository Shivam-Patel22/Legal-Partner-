import mongoose from 'mongoose';
import { AnalyticsEventModel } from '../models/analyticsEvent.model.js';
import { MonitoringIncidentModel } from '../models/monitoring.model.js';
import { DailyAcquisitionReportModel } from '../models/dailyReport.model.js';
import { UserModel } from '../models/user.model.js';
import { CompanyModel } from '../models/company.model.js';
import { PaymentModel } from '../models/billing.model.js';
import { BookingModel } from '../models/booking.model.js';
import { logger } from '../utils/logger.js';

export type DatePreset = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'custom';

export const ANALYTICS_TIMEZONE = process.env.ANALYTICS_TIMEZONE || 'Asia/Kolkata';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // Asia/Kolkata UTC+05:30

export function getKolkataDateString(date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

export function getKolkataDayBounds(dateStr: string): { start: Date; end: Date } {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  const startUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0, 0) - IST_OFFSET_MS;
  const endUtcMs = startUtcMs + 24 * 60 * 60 * 1000 - 1;
  return { start: new Date(startUtcMs), end: new Date(endUtcMs) };
}

export function resolveDateRange(
  preset: DatePreset = '7d',
  from?: string,
  to?: string
): { start: Date; end: Date; preset: DatePreset } {
  const todayStr = getKolkataDateString();
  const todayBounds = getKolkataDayBounds(todayStr);

  if (preset === 'today') {
    return { start: todayBounds.start, end: todayBounds.end, preset };
  }
  if (preset === 'yesterday') {
    const yDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yBounds = getKolkataDayBounds(getKolkataDateString(yDate));
    return { start: yBounds.start, end: yBounds.end, preset };
  }
  if (preset === 'custom' && from && to) {
    const f = getKolkataDayBounds(from);
    const t = getKolkataDayBounds(to);
    if (!Number.isNaN(f.start.getTime()) && !Number.isNaN(t.end.getTime())) {
      return { start: f.start, end: t.end, preset };
    }
  }
  const days = preset === '30d' ? 30 : preset === '90d' ? 90 : 7;
  const start = new Date(todayBounds.start.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  return { start, end: todayBounds.end, preset };
}

export function getIntegrationStatuses() {
  const ga4Configured = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  const gscSite = process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim();
  const gscOAuth =
    Boolean(process.env.GOOGLE_CLIENT_ID?.trim()) &&
    Boolean(process.env.GOOGLE_CLIENT_SECRET?.trim()) &&
    Boolean(process.env.GOOGLE_REFRESH_TOKEN?.trim());
  const sentryConfigured = Boolean(process.env.SENTRY_DSN);
  const uptimeConfigured = Boolean(process.env.UPTIME_MONITOR_URL || process.env.PUBLIC_WEBSITE_URL);
  const emailConfigured =
    Boolean(process.env.RESEND_API_KEY) && Boolean(process.env.REPORT_ADMIN_EMAILS);

  return {
    ga4: {
      status: ga4Configured ? 'CONNECTED' : 'CONFIGURATION_REQUIRED',
      label: ga4Configured ? 'Connected' : 'Configuration Required',
    },
    searchConsole: {
      status: gscSite && gscOAuth ? 'CONNECTED' : gscSite ? 'CONFIGURATION_REQUIRED' : 'NOT_CONNECTED',
      label: gscSite && gscOAuth ? 'Connected' : gscSite ? 'Configuration Required' : 'Not Connected',
      siteUrl: gscSite || null,
    },
    sentry: {
      status: sentryConfigured ? 'CONNECTED' : 'NOT_CONNECTED',
      label: sentryConfigured ? 'Connected' : 'Not Connected',
    },
    uptime: {
      status: uptimeConfigured ? 'CONNECTED' : 'CONNECTED',
      label: uptimeConfigured ? 'Connected' : 'Internal Health Active',
    },
    dailyEmail: {
      status: emailConfigured ? 'CONNECTED' : 'NOT_CONNECTED',
      label: emailConfigured ? 'Connected' : 'Not Connected',
    },
    timezone: ANALYTICS_TIMEZONE,
  };
}

export async function getAdminAnalyticsOverview(
  preset: DatePreset = '7d',
  from?: string,
  to?: string
) {
  const range = resolveDateRange(preset, from, to);
  const dateMatch = { createdAt: { $gte: range.start, $lte: range.end } };

  const [
    events,
    totalCustomers,
    totalProviders,
    newCustomersInRange,
    newProvidersInRange,
    verifiedProvidersInRange,
    paidPayments,
    failedPaymentsCount,
    totalBookingsInRange,
    incidents,
  ] = await Promise.all([
    AnalyticsEventModel.find(dateMatch).lean(),
    UserModel.countDocuments({ role: 'CUSTOMER', isActive: true }),
    UserModel.countDocuments({
      role: { $in: ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER'] },
      isActive: true,
    }),
    UserModel.countDocuments({ role: 'CUSTOMER', ...dateMatch }),
    UserModel.countDocuments({
      role: { $in: ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER'] },
      ...dateMatch,
    }),
    CompanyModel.countDocuments({ verificationStatus: 'VERIFIED', ...dateMatch }),
    // Authoritative revenue source: verified PAID payments only (deduplicated by invoice/booking)
    PaymentModel.find({
      status: 'PAID',
      verifiedAt: { $ne: null },
      createdAt: { $gte: range.start, $lte: range.end },
    }).lean(),
    PaymentModel.countDocuments({ status: 'FAILED', ...dateMatch }),
    BookingModel.countDocuments(dateMatch),
    MonitoringIncidentModel.find(dateMatch).sort({ createdAt: -1 }).limit(100).lean(),
  ]);

  // Traffic aggregation
  const uniqueVisitors = new Set<string>();
  const newVisitors = new Set<string>();
  const returningVisitors = new Set<string>();
  const uniqueSessions = new Set<string>();
  let pageViews = 0;
  let engagementMsTotal = 0;
  let engagementCount = 0;

  const sources: Record<string, number> = { ORGANIC: 0, DIRECT: 0, REFERRAL: 0, SOCIAL: 0 };
  const devices: Record<string, number> = { DESKTOP: 0, MOBILE: 0, TABLET: 0 };
  const pageCountMap = new Map<string, number>();
  const dailyTrafficMap = new Map<string, { date: string; visitors: Set<string>; pageViews: number }>();

  // Registration funnel & conversion counters
  const funnelSets = {
    visited: new Set<string>(),
    started: new Set<string>(),
    submitted: new Set<string>(),
    completed: new Set<string>(),
    failed: 0,
  };
  let pricingViews = 0;
  const planSelectionMap = new Map<string, number>();
  let buyNowClicks = 0;
  let paymentInitiated = 0;
  let contactEnquiries = 0;

  for (const ev of events) {
    uniqueVisitors.add(ev.visitorId);
    uniqueSessions.add(ev.sessionId);
    if (ev.isReturning) returningVisitors.add(ev.visitorId);
    else newVisitors.add(ev.visitorId);

    const dayKey = getKolkataDateString(new Date(ev.createdAt));
    const dayEntry = dailyTrafficMap.get(dayKey) || {
      date: dayKey,
      visitors: new Set<string>(),
      pageViews: 0,
    };
    dayEntry.visitors.add(ev.visitorId);

    if (ev.eventType === 'PAGE_VIEW') {
      pageViews += 1;
      dayEntry.pageViews += 1;
      sources[ev.source || 'DIRECT'] = (sources[ev.source || 'DIRECT'] || 0) + 1;
      devices[ev.device || 'DESKTOP'] = (devices[ev.device || 'DESKTOP'] || 0) + 1;
      pageCountMap.set(ev.path, (pageCountMap.get(ev.path) || 0) + 1);
    } else if (ev.eventType === 'ENGAGEMENT' && typeof ev.engagementMs === 'number') {
      engagementMsTotal += ev.engagementMs;
      engagementCount += 1;
    } else if (ev.eventType === 'REG_VISITED') {
      funnelSets.visited.add(ev.sessionId);
    } else if (ev.eventType === 'REG_STARTED') {
      funnelSets.started.add(ev.sessionId);
    } else if (ev.eventType === 'REG_SUBMITTED') {
      funnelSets.submitted.add(ev.sessionId);
    } else if (ev.eventType === 'REG_COMPLETED') {
      funnelSets.completed.add(ev.sessionId);
    } else if (ev.eventType === 'REG_FAILED') {
      funnelSets.failed += 1;
    } else if (ev.eventType === 'PRICING_VIEWED') {
      pricingViews += 1;
    } else if (ev.eventType === 'PRICING_PLAN_SELECTED') {
      const p = ev.planId || 'unknown';
      planSelectionMap.set(p, (planSelectionMap.get(p) || 0) + 1);
    } else if (ev.eventType === 'BUY_NOW_CLICKED') {
      buyNowClicks += 1;
    } else if (ev.eventType === 'PAYMENT_INITIATED') {
      paymentInitiated += 1;
    } else if (ev.eventType === 'CONTACT_SUBMITTED') {
      contactEnquiries += 1;
    }

    dailyTrafficMap.set(dayKey, dayEntry);
  }

  // Deduplicate verified payments by externalReference or _id
  const seenPaymentKeys = new Set<string>();
  let totalRevenue = 0;
  let successfulPayments = 0;
  const revenueByDayMap = new Map<string, number>();

  for (const p of paidPayments) {
    const dedupKey = p.externalReference ? `ref:${p.externalReference}` : `id:${String(p._id)}`;
    if (seenPaymentKeys.has(dedupKey)) continue;
    seenPaymentKeys.add(dedupKey);
    successfulPayments += 1;
    totalRevenue += p.amount || 0;
    const dKey = getKolkataDateString(new Date(p.paidAt || p.createdAt));
    revenueByDayMap.set(dKey, (revenueByDayMap.get(dKey) || 0) + (p.amount || 0));
  }

  // Monitoring & uptime aggregation (active counts reflect unresolved errors)
  const unresolvedIncidents = incidents.filter((i) => i.resolutionStatus !== 'RESOLVED');
  const frontendErrors = unresolvedIncidents.filter((i) => i.source === 'FRONTEND');
  const backendErrors = unresolvedIncidents.filter((i) => i.source === 'BACKEND');
  const criticalErrors = unresolvedIncidents.filter((i) => i.severity === 'CRITICAL');
  const resolvedErrors = incidents.filter((i) => i.resolutionStatus === 'RESOLVED');
  const uptimeChecks = incidents.filter((i) => i.source === 'UPTIME');
  const uptimeDown = uptimeChecks.filter((i) => i.isUp === false).length;
  const uptimePercent =
    uptimeChecks.length > 0
      ? Number((((uptimeChecks.length - uptimeDown) / uptimeChecks.length) * 100).toFixed(2))
      : mongoose.connection.readyState === 1
      ? 100
      : 0;

  const responseSamples = incidents
    .map((i) => i.responseTimeMs)
    .filter((ms): ms is number => typeof ms === 'number');
  const avgResponseMs =
    responseSamples.length > 0
      ? Math.round(responseSamples.reduce((a, b) => a + b, 0) / responseSamples.length)
      : 0;

  const totalRegistrationsInRange = newCustomersInRange + newProvidersInRange;
  const regVisitedCount = Math.max(funnelSets.visited.size, totalRegistrationsInRange);
  const regCompletionRate =
    regVisitedCount > 0
      ? Number(((totalRegistrationsInRange / regVisitedCount) * 100).toFixed(1))
      : 0;

  const totalPaymentAttempts = successfulPayments + failedPaymentsCount;
  const paymentSuccessRate =
    totalPaymentAttempts > 0
      ? Number(((successfulPayments / totalPaymentAttempts) * 100).toFixed(1))
      : 0;
  const paymentFailureRate =
    totalPaymentAttempts > 0
      ? Number(((failedPaymentsCount / totalPaymentAttempts) * 100).toFixed(1))
      : 0;

  const totalConversions = successfulPayments + totalBookingsInRange;

  return {
    range: {
      preset: range.preset,
      start: range.start.toISOString(),
      end: range.end.toISOString(),
      timezone: ANALYTICS_TIMEZONE,
    },
    overview: {
      totalVisitors: uniqueVisitors.size,
      totalRegistrations: totalCustomers + totalProviders,
      totalCustomers,
      totalServiceProviders: totalProviders,
      totalConversions,
      totalRevenue,
      websiteUptimePercent: uptimePercent,
      criticalErrorsCount: criticalErrors.length,
    },
    traffic: {
      totalVisitors: uniqueVisitors.size,
      uniqueVisitors: uniqueVisitors.size,
      newVisitors: newVisitors.size,
      returningVisitors: returningVisitors.size,
      totalSessions: uniqueSessions.size,
      pageViews,
      avgEngagementSeconds:
        engagementCount > 0 ? Math.round(engagementMsTotal / engagementCount / 1000) : 0,
      sources,
      devices,
      topPages: Array.from(pageCountMap.entries())
        .map(([path, views]) => ({ path, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 10),
      trends: Array.from(dailyTrafficMap.values())
        .map((d) => ({ date: d.date, visitors: d.visitors.size, pageViews: d.pageViews }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    },
    registrations: {
      totalCustomers,
      totalServiceProviders: totalProviders,
      newCustomers: newCustomersInRange,
      newServiceProviders: newProvidersInRange,
      completedRegistrations: totalRegistrationsInRange,
      failedRegistrations: funnelSets.failed,
      abandonmentCount: Math.max(0, funnelSets.started.size - totalRegistrationsInRange),
      completionRatePercent: regCompletionRate,
      funnel: [
        { step: 'Registration page visited', count: funnelSets.visited.size },
        { step: 'Registration form started', count: funnelSets.started.size },
        { step: 'Registration form submitted', count: funnelSets.submitted.size },
        { step: 'Account successfully created', count: totalRegistrationsInRange },
        { step: 'Verification completed', count: verifiedProvidersInRange },
      ],
    },
    conversions: {
      pricingViews,
      buyNowClicks,
      paymentInitiated,
      successfulPayments,
      failedPayments: failedPaymentsCount,
      completedPurchases: successfulPayments,
      contactEnquiries,
      totalBookings: totalBookingsInRange,
      totalConversions,
      conversionRatePercent:
        uniqueVisitors.size > 0
          ? Number(((totalConversions / uniqueVisitors.size) * 100).toFixed(2))
          : 0,
      paymentSuccessRatePercent: paymentSuccessRate,
      paymentFailureRatePercent: paymentFailureRate,
      registrationToPurchasePercent:
        totalRegistrationsInRange > 0
          ? Number(((successfulPayments / totalRegistrationsInRange) * 100).toFixed(2))
          : 0,
      trafficToRegistrationPercent:
        uniqueVisitors.size > 0
          ? Number(((totalRegistrationsInRange / uniqueVisitors.size) * 100).toFixed(2))
          : 0,
      revenue: totalRevenue,
      popularPlans: Array.from(planSelectionMap.entries())
        .map(([plan, selections]) => ({ plan, selections }))
        .sort((a, b) => b.selections - a.selections),
      revenueTrends: Array.from(revenueByDayMap.entries())
        .map(([date, amount]) => ({ date, amount }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    },
    monitoring: {
      apiHealth: mongoose.connection.readyState === 1 ? 'healthy' : 'degraded',
      uptimePercent,
      avgResponseMs,
      frontendErrorsCount: frontendErrors.length,
      backendErrorsCount: backendErrors.length,
      criticalErrorsCount: criticalErrors.length,
      resolvedErrorsCount: resolvedErrors.length,
      recentIncidents: incidents.slice(0, 50).map((i) => ({
        _id: String(i._id),
        source: i.source,
        category: i.category,
        severity: i.severity,
        message: i.message,
        stack: i.stack,
        path: i.path,
        method: i.method,
        statusCode: i.statusCode,
        responseTimeMs: i.responseTimeMs,
        requestId: i.requestId,
        occurrenceCount: i.occurrenceCount ?? 1,
        lastOccurredAt: i.lastOccurredAt ?? i.createdAt,
        resolutionStatus: i.resolutionStatus ?? 'UNRESOLVED',
        resolvedAt: i.resolvedAt,
        resolutionNotes: i.resolutionNotes,
        createdAt: i.createdAt,
      })),
    },
    integrations: getIntegrationStatuses(),
  };
}

export async function getSearchConsoleReport(days = 28) {
  const siteUrl = process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim();
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  const publicBaseUrl =
    process.env.PUBLIC_WEBSITE_URL || process.env.NEXT_PUBLIC_SITE_URL || siteUrl;

  // Check robots.txt & sitemap.xml reachability if public URL is known
  let robotsStatus: 'OK' | 'UNAVAILABLE' | 'NOT_CONFIGURED' = 'NOT_CONFIGURED';
  let sitemapStatus: 'OK' | 'UNAVAILABLE' | 'NOT_CONFIGURED' = 'NOT_CONFIGURED';
  if (publicBaseUrl && /^https?:\/\//.test(publicBaseUrl)) {
    const cleanBase = publicBaseUrl.replace(/\/$/, '');
    try {
      const r = await fetch(`${cleanBase}/robots.txt`, { signal: AbortSignal.timeout(4000) });
      robotsStatus = r.ok ? 'OK' : 'UNAVAILABLE';
    } catch {
      robotsStatus = 'UNAVAILABLE';
    }
    try {
      const s = await fetch(`${cleanBase}/sitemap.xml`, { signal: AbortSignal.timeout(4000) });
      sitemapStatus = s.ok ? 'OK' : 'UNAVAILABLE';
    } catch {
      sitemapStatus = 'UNAVAILABLE';
    }
  }

  const missingVars: string[] = [];
  if (!siteUrl) missingVars.push('GOOGLE_SEARCH_CONSOLE_SITE_URL');
  if (!clientId) missingVars.push('GOOGLE_CLIENT_ID');
  if (!clientSecret) missingVars.push('GOOGLE_CLIENT_SECRET');
  if (!refreshToken) missingVars.push('GOOGLE_REFRESH_TOKEN');

  if (!siteUrl || !clientId || !clientSecret || !refreshToken) {
    logger.warn('Missing Google Search Console environment variables', { context: { missingVars } });
    return {
      status: siteUrl ? 'CONFIGURATION_REQUIRED' : 'NOT_CONNECTED',
      siteUrl: siteUrl || null,
      robotsStatus,
      sitemapStatus,
      metrics: null,
      queries: [],
      pages: [],
      missingVars,
      message: `Missing Google Search Console environment variable(s) on the backend API deployment: ${missingVars.join(', ')}.`,
    };
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!tokenRes.ok) {
      return {
        status: 'CONNECTION_ERROR',
        siteUrl,
        robotsStatus,
        sitemapStatus,
        metrics: null,
        queries: [],
        pages: [],
        message: `Google OAuth2 token exchange failed (${tokenRes.status}).`,
      };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      throw new Error('Missing access_token in Google OAuth2 response');
    }

    const endDate = getKolkataDateString();
    const startDate = getKolkataDateString(new Date(Date.now() - days * 24 * 60 * 60 * 1000));
    const encodedSite = encodeURIComponent(siteUrl);
    const apiBase = `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`;

    const queryGsc = async (dimensions: string[], rowLimit: number) => {
      const res = await fetch(apiBase, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ startDate, endDate, dimensions, rowLimit }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`GSC API error (${res.status})`);
      return (await res.json()) as {
        rows?: Array<{
          keys?: string[];
          clicks: number;
          impressions: number;
          ctr: number;
          position: number;
        }>;
      };
    };

    const [queryRes, pageRes] = await Promise.all([
      queryGsc(['query'], 15),
      queryGsc(['page'], 15),
    ]);

    const queryRows = queryRes.rows || [];
    const pageRows = pageRes.rows || [];

    const totalClicks = queryRows.reduce((s, r) => s + r.clicks, 0);
    const totalImpressions = queryRows.reduce((s, r) => s + r.impressions, 0);
    const avgCtr = totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;
    const avgPosition =
      queryRows.length > 0
        ? Number((queryRows.reduce((s, r) => s + r.position, 0) / queryRows.length).toFixed(1))
        : 0;

    return {
      status: 'CONNECTED',
      siteUrl,
      robotsStatus,
      sitemapStatus,
      lastSyncedAt: new Date().toISOString(),
      metrics: { clicks: totalClicks, impressions: totalImpressions, ctrPercent: avgCtr, avgPosition },
      queries: queryRows.map((r) => ({
        query: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctrPercent: Number((r.ctr * 100).toFixed(2)),
        position: Number(r.position.toFixed(1)),
      })),
      pages: pageRows.map((r) => ({
        page: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctrPercent: Number((r.ctr * 100).toFixed(2)),
        position: Number(r.position.toFixed(1)),
      })),
      message: 'Connected to Google Search Console.',
    };
  } catch (err) {
    logger.warn('Google Search Console fetch error', {
      context: { error: err instanceof Error ? err.message : String(err) },
    });
    return {
      status: 'CONNECTION_ERROR',
      siteUrl,
      robotsStatus,
      sitemapStatus,
      metrics: null,
      queries: [],
      pages: [],
      message: err instanceof Error ? err.message : 'Unable to reach Google Search Console API.',
    };
  }
}

export async function generateDailyAcquisitionReport(targetDateStr?: string) {
  const reportDate =
    targetDateStr ||
    getKolkataDateString(new Date(Date.now() - 24 * 60 * 60 * 1000)); // default: yesterday IST

  // Idempotent duplicate guard
  const existing = await DailyAcquisitionReportModel.findOne({ reportDate }).lean();
  if (existing) {
    return { report: existing, created: false };
  }

  const snapshot = await getAdminAnalyticsOverview('custom', reportDate, reportDate);
  const payload = {
    reportDate,
    timezone: ANALYTICS_TIMEZONE,
    totalVisitors: snapshot.traffic.totalVisitors,
    newVisitors: snapshot.traffic.newVisitors,
    returningVisitors: snapshot.traffic.returningVisitors,
    newCustomerRegistrations: snapshot.registrations.newCustomers,
    newProviderRegistrations: snapshot.registrations.newServiceProviders,
    trafficSources: snapshot.traffic.sources,
    topLandingPages: snapshot.traffic.topPages,
    totalConversions: snapshot.conversions.totalConversions,
    successfulPayments: snapshot.conversions.successfulPayments,
    revenue: snapshot.conversions.revenue,
    paymentFailures: snapshot.conversions.failedPayments,
    uptimePercent: snapshot.monitoring.uptimePercent,
    importantErrors: snapshot.monitoring.criticalErrorsCount + snapshot.monitoring.backendErrorsCount,
  };

  // Race-safe upsert using $setOnInsert on unique reportDate
  const doc = await DailyAcquisitionReportModel.findOneAndUpdate(
    { reportDate },
    { $setOnInsert: payload },
    { new: true, upsert: true }
  ).lean();

  // Optional Resend email delivery if configured
  const resendKey = process.env.RESEND_API_KEY;
  const adminEmails = (process.env.REPORT_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  if (resendKey && adminEmails.length > 0 && doc && !doc.emailedAt) {
    try {
      const fromEmail = process.env.REPORT_FROM_EMAIL || 'reports@mylegalteam.cv';
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: adminEmails,
          subject: `[My Legal Team] Daily Acquisition Report — ${reportDate} (${ANALYTICS_TIMEZONE})`,
          text: [
            `Daily Acquisition Report (${reportDate}, ${ANALYTICS_TIMEZONE})`,
            `Visitors: ${payload.totalVisitors} (New: ${payload.newVisitors}, Returning: ${payload.returningVisitors})`,
            `New Registrations — Customers: ${payload.newCustomerRegistrations}, Providers: ${payload.newProviderRegistrations}`,
            `Conversions: ${payload.totalConversions} | Successful Payments: ${payload.successfulPayments} | Failures: ${payload.paymentFailures}`,
            `Verified Revenue: INR ${payload.revenue}`,
            `Uptime: ${payload.uptimePercent}% | Important Errors: ${payload.importantErrors}`,
          ].join('\n'),
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (emailRes.ok) {
        await DailyAcquisitionReportModel.updateOne(
          { _id: doc._id },
          { $set: { emailedAt: new Date() } }
        );
      }
    } catch (err) {
      logger.warn('Daily acquisition email delivery failed', {
        context: { error: err instanceof Error ? err.message : String(err) },
      });
    }
  }

  return { report: doc, created: true };
}
