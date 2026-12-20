'use client';

import { API_BASE_URL } from './api';

export type Ga4CustomEvent =
  | 'sign_up_started'
  | 'sign_up_completed'
  | 'login'
  | 'logout'
  | 'service_provider_registered'
  | 'pricing_viewed'
  | 'pricing_plan_selected'
  | 'buy_now_clicked'
  | 'payment_initiated'
  | 'payment_success'
  | 'payment_failed'
  | 'contact_form_submitted'
  | 'feedback_submitted';

export type BackendAnalyticsEventType =
  | 'PAGE_VIEW'
  | 'ENGAGEMENT'
  | 'REG_VISITED'
  | 'REG_STARTED'
  | 'REG_SUBMITTED'
  | 'REG_COMPLETED'
  | 'REG_FAILED'
  | 'VERIFICATION_COMPLETED'
  | 'LOGIN'
  | 'LOGOUT'
  | 'PRICING_VIEWED'
  | 'PRICING_PLAN_SELECTED'
  | 'BUY_NOW_CLICKED'
  | 'PAYMENT_INITIATED'
  | 'CONTACT_SUBMITTED'
  | 'FEEDBACK_SUBMITTED';

const CONSENT_KEY = 'lp_analytics_consent';
const VISITOR_KEY = 'lp_visitor_id';
const SESSION_KEY = 'lp_session_id';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function getAnalyticsConsent(): 'granted' | 'denied' | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(CONSENT_KEY);
    return val === 'granted' || val === 'denied' ? val : null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(choice: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // ignore storage failures
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: choice,
    });
  }
}

function getIds(): { visitorId: string; sessionId: string; isReturning: boolean } {
  if (typeof window === 'undefined') {
    return { visitorId: 'ssr', sessionId: 'ssr', isReturning: false };
  }
  let visitorId = '';
  let isReturning = false;
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) {
      visitorId = existing;
      isReturning = true;
    } else {
      visitorId = `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(VISITOR_KEY, visitorId);
    }
  } catch {
    visitorId = `v_${Date.now().toString(36)}`;
  }

  let sessionId = '';
  try {
    const existingSession = sessionStorage.getItem(SESSION_KEY);
    if (existingSession) {
      sessionId = existingSession;
    } else {
      sessionId = `s_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
  } catch {
    sessionId = `s_${Date.now().toString(36)}`;
  }

  return { visitorId, sessionId, isReturning };
}

function classifySource(referrer: string): 'ORGANIC' | 'DIRECT' | 'REFERRAL' | 'SOCIAL' {
  if (!referrer) return 'DIRECT';
  const r = referrer.toLowerCase();
  if (/google\.|bing\.|duckduckgo\.|yahoo\.|ecosia\./.test(r)) return 'ORGANIC';
  if (/linkedin\.|twitter\.|x\.com|facebook\.|instagram\.|t\.co|youtube\./.test(r)) return 'SOCIAL';
  if (typeof window !== 'undefined' && r.includes(window.location.hostname.toLowerCase())) {
    return 'DIRECT';
  }
  return 'REFERRAL';
}

function detectDevice(): { device: 'DESKTOP' | 'MOBILE' | 'TABLET'; browser: string; os: string } {
  if (typeof navigator === 'undefined') {
    return { device: 'DESKTOP', browser: 'Unknown', os: 'Unknown' };
  }
  const ua = navigator.userAgent || '';
  const device: 'DESKTOP' | 'MOBILE' | 'TABLET' = /ipad|tablet/i.test(ua)
    ? 'TABLET'
    : /mobi|android|iphone/i.test(ua)
    ? 'MOBILE'
    : 'DESKTOP';
  const browser = /edg\//i.test(ua)
    ? 'Edge'
    : /chrome\//i.test(ua)
    ? 'Chrome'
    : /safari\//i.test(ua)
    ? 'Safari'
    : /firefox\//i.test(ua)
    ? 'Firefox'
    : 'Other';
  const os = /windows/i.test(ua)
    ? 'Windows'
    : /mac os/i.test(ua)
    ? 'macOS'
    : /android/i.test(ua)
    ? 'Android'
    : /iphone|ipad|ios/i.test(ua)
    ? 'iOS'
    : /linux/i.test(ua)
    ? 'Linux'
    : 'Other';
  return { device, browser, os };
}

function postFirstParty(endpoint: string, payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    void fetch(`${API_BASE_URL}/platform-analytics/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking telemetry
  }
}

export function trackPageView(path: string): void {
  if (typeof window === 'undefined') return;
  const { visitorId, sessionId, isReturning } = getIds();
  const { device, browser, os } = detectDevice();
  const referrer = document.referrer || '';

  postFirstParty('events', {
    eventType: 'PAGE_VIEW',
    sessionId,
    visitorId,
    isReturning,
    path,
    referrer: referrer.slice(0, 350),
    source: classifySource(referrer),
    device,
    browser,
    os,
  });

  if (getAnalyticsConsent() === 'granted' && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: document.title,
    });
  }
}

const GA4_TO_BACKEND_MAP: Partial<Record<Ga4CustomEvent, BackendAnalyticsEventType>> = {
  sign_up_started: 'REG_STARTED',
  sign_up_completed: 'REG_COMPLETED',
  login: 'LOGIN',
  logout: 'LOGOUT',
  service_provider_registered: 'REG_COMPLETED',
  pricing_viewed: 'PRICING_VIEWED',
  pricing_plan_selected: 'PRICING_PLAN_SELECTED',
  buy_now_clicked: 'BUY_NOW_CLICKED',
  payment_initiated: 'PAYMENT_INITIATED',
  contact_form_submitted: 'CONTACT_SUBMITTED',
  feedback_submitted: 'FEEDBACK_SUBMITTED',
};

export function trackEvent(
  eventName: Ga4CustomEvent,
  params?: {
    backendType?: BackendAnalyticsEventType;
    path?: string;
    roleTarget?: string;
    planId?: string;
    engagementMs?: number;
  }
): void {
  if (typeof window === 'undefined') return;
  const { visitorId, sessionId, isReturning } = getIds();
  const { device, browser, os } = detectDevice();
  const backendType = params?.backendType || GA4_TO_BACKEND_MAP[eventName];

  if (backendType) {
    postFirstParty('events', {
      eventType: backendType,
      sessionId,
      visitorId,
      isReturning,
      path: params?.path || window.location.pathname,
      source: classifySource(document.referrer || ''),
      device,
      browser,
      os,
      roleTarget: params?.roleTarget,
      planId: params?.planId,
      engagementMs: params?.engagementMs,
    });
  }

  // Send strictly non-PII params to GA4 when consent is granted
  if (getAnalyticsConsent() === 'granted' && typeof window.gtag === 'function') {
    const safeParams: Record<string, string | number> = {};
    if (params?.roleTarget) safeParams.role_target = params.roleTarget;
    if (params?.planId) safeParams.plan_id = params.planId;
    if (params?.path) safeParams.page_path = params.path;
    window.gtag('event', eventName, safeParams);
  }
}

export function trackBackendFunnelStep(
  backendType: BackendAnalyticsEventType,
  meta?: { path?: string; roleTarget?: string; engagementMs?: number }
): void {
  if (typeof window === 'undefined') return;
  const { visitorId, sessionId, isReturning } = getIds();
  const { device, browser, os } = detectDevice();
  postFirstParty('events', {
    eventType: backendType,
    sessionId,
    visitorId,
    isReturning,
    path: meta?.path || window.location.pathname,
    source: classifySource(document.referrer || ''),
    device,
    browser,
    os,
    roleTarget: meta?.roleTarget,
    engagementMs: meta?.engagementMs,
  });
}

export function reportFrontendError(
  message: string,
  options?: { stack?: string; severity?: 'INFO' | 'WARNING' | 'CRITICAL'; path?: string }
): void {
  if (typeof window === 'undefined') return;
  postFirstParty('errors', {
    severity: options?.severity || 'WARNING',
    message: message.slice(0, 580),
    stack: options?.stack?.slice(0, 3800),
    path: options?.path || window.location.pathname,
  });
}
