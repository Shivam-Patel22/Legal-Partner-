'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';

interface StoredUser {
  id: string;
  fullName: string;
  role: string;
}

const NAV_LINKS = [
  { label: 'Find Services', href: '/services' },
  { label: 'For Providers', href: '/auth/signup?role=PROVIDER' },
  { label: 'For Businesses', href: '/companies' },
  { label: 'About', href: '/about' },
  { label: 'Resources', href: '/blog' },
];

export function CustomNavbar() {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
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
            src="/brand/legal-partner-lockup.svg"
            alt="Legal Partner"
            className="w-[148px] sm:w-[168px] lg:w-[180px] h-auto max-h-[44px] object-contain"
          />
        </Link>

        {/* Center: Editorial Text Links */}
        <div className="hidden lg:flex items-center gap-7 xl:gap-9">
          {NAV_LINKS.map((item) => {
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
              {NAV_LINKS.map((item) => (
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
