/**
 * My Legal Team — Minimal, Security-First Service Worker
 *
 * Purpose: Enable PWA installability and provide a generic offline fallback page.
 * Security guarantees:
 * - Never caches POST/PUT/PATCH/DELETE requests.
 * - Never caches cross-origin API requests.
 * - Never caches auth, OTP, admin, workspace, payment, invoice, booking, message, or document responses.
 * - Never caches authenticated requests carrying an Authorization header.
 * - Always fetches fresh content online so website updates apply immediately.
 */

const CACHE_VERSION = 'mlt-pwa-v1';
const OFFLINE_URL = '/offline.html';

const NEVER_CACHE_PREFIXES = [
  '/api/',
  '/auth',
  '/admin',
  '/workspace',
  '/payment',
  '/payment-test',
  '/invoices',
  '/bookings',
  '/messages',
  '/notifications',
  '/verify',
];

function shouldBypassCache(request) {
  if (request.method !== 'GET') return true;
  if (request.headers.get('authorization')) return true;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return true;
  }

  // Never intercept cross-origin requests (e.g., backend API)
  if (url.origin !== self.location.origin) return true;

  // Never cache sensitive or authenticated routes
  if (NEVER_CACHE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return true;
  }

  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.add(OFFLINE_URL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Pass through all sensitive, API, cross-origin, and mutating requests straight to network
  if (shouldBypassCache(request)) return;

  // For document navigations: network-first, falling back strictly to generic /offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_VERSION);
        const offlinePage = await cache.match(OFFLINE_URL);
        return offlinePage || Response.error();
      })
    );
  }
});
