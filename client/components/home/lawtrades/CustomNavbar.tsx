'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Menu, X } from 'lucide-react';

interface StoredUser {
  id: string;
  fullName: string;
  role: string;
}

const NAV_LINKS = [
  { label: 'Find Services', href: '/services' },
  { label: 'For Businesses', href: '/companies' },
  { label: 'About', href: '/about' },
  { label: 'Resources', href: '/blog' },
];

const PROVIDER_LINKS = [
  { label: 'Register as a Provider', href: '/auth/signup?role=PROVIDER' },
  { label: 'Plans & Pricing', href: '/providers/pricing' },
];

export function CustomNavbar() {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [providersOpen, setProvidersOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('lp_user');
      if (raw) setUser(JSON.parse(raw));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dashboardHref =
    user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN' ? '/admin' : '/workspace';

  return (
    <header
      className={`sticky top-0 z-40 w-full backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200 border-b ${
        scrolled
          ? 'bg-[#F7F4EF]/98 border-[#DCD8D1] shadow-[0_6px_20px_-14px_rgba(8,8,8,0.18)]'
          : 'bg-[#F7F4EF]/90 border-[#DCD8D1]/60'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 h-[72px] flex items-center justify-between gap-6"
      >
        {/* Left: Official Brand Logo */}
        <Link
          href="/"
          className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#438E91] rounded-lg"
        >
          <img
            src="/brand/my-legal-team-logo-1.png"
            alt="My Legal Team"
            className="w-[155px] sm:w-[185px] lg:w-[215px] h-auto object-contain"
          />
        </Link>

        {/* Center: Editorial Text Links */}
        <div className="hidden lg:flex items-center gap-7 xl:gap-9">
          <Link
            href="/services"
            data-active={(pathname || '/') === '/services' ? 'true' : undefined}
            className={`lp-nav-link text-[14px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#438E91] rounded px-1 py-1 ${
              (pathname || '/') === '/services' ? 'text-[#080808]' : 'text-[#414141] hover:text-[#080808]'
            }`}
          >
            Find Services
          </Link>

          <Link
            href="/jobs"
            data-active={(pathname || '/').startsWith('/jobs') ? 'true' : undefined}
            className={`lp-nav-link text-[14px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#438E91] rounded px-1 py-1 ${
              (pathname || '/').startsWith('/jobs') ? 'text-[#080808]' : 'text-[#414141] hover:text-[#080808]'
            }`}
          >
            Jobs
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setProvidersOpen(true)}
            onMouseLeave={() => setProvidersOpen(false)}
          >
            <button
              type="button"
              onClick={() => setProvidersOpen((prev) => !prev)}
              aria-expanded={providersOpen}
              data-active={(pathname || '/').startsWith('/providers') ? 'true' : undefined}
              className={`lp-nav-link inline-flex items-center gap-1 text-[14px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#438E91] rounded px-1 py-1 ${
                (pathname || '/').startsWith('/providers')
                  ? 'text-[#080808]'
                  : 'text-[#414141] hover:text-[#080808]'
              }`}
            >
              For Providers
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${providersOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {providersOpen && (
              <div className="absolute left-0 top-full pt-2 z-50 w-56">
                <div className="rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] shadow-[0_14px_30px_-12px_rgba(8,8,8,0.18)] py-1.5">
                  {PROVIDER_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setProvidersOpen(false)}
                      className="block px-4 py-2 text-[14px] font-medium text-[#080808] hover:bg-[#F7F4EF] hover:text-[#438E91] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {NAV_LINKS.slice(1).map((item) => {
            const isActive = (pathname || '/') === item.href.split('?')[0];
            return (
              <Link
                key={item.label}
                href={item.href}
                data-active={isActive ? 'true' : undefined}
                className={`lp-nav-link text-[14px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#438E91] rounded px-1 py-1 ${
                  isActive ? 'text-[#080808]' : 'text-[#414141] hover:text-[#080808]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Right: Outlined & Solid Black Pill Buttons */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center justify-center rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium hover:bg-[#242424] active:translate-y-[1px] transition-all"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center rounded-full border border-[#080808] bg-transparent text-[#080808] px-5 py-2 text-[14px] font-medium hover:bg-[#080808]/5 active:translate-y-[1px] transition-all"
              >
                Login
              </Link>
              <Link
                href="/auth/signup"
                className="inline-flex items-center justify-center rounded-full bg-[#080808] border border-[#080808] text-[#FFFFFF] px-5 py-2 text-[14px] font-medium hover:bg-[#242424] active:translate-y-[1px] transition-all"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#DCD8D1] bg-[#FFFFFF] text-[#080808] active:scale-95 transition-transform"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={prefersReduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden border-t border-[#DCD8D1] bg-[#F7F4EF] px-5 py-5 space-y-4"
          >
            <div className="flex flex-col gap-2">
              <Link
                href="/services"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-[15px] font-medium text-[#080808] hover:text-[#438E91] transition-colors"
              >
                Find Services
              </Link>
              <div className="py-1 space-y-1 border-y border-[#DCD8D1]/60">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#438E91] pt-1">
                  For Providers
                </p>
                {PROVIDER_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5 pl-2 text-[15px] font-medium text-[#080808] hover:text-[#438E91] transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              {NAV_LINKS.slice(1).map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 text-[15px] font-medium text-[#080808] hover:text-[#438E91] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-[#DCD8D1] flex flex-col gap-2.5">
              {user ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center rounded-full border border-[#080808] text-[#080808] px-5 py-2.5 text-[14px] font-medium"
                  >
                    Login
                  </Link>
                  <Link
                    href="/auth/signup"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
