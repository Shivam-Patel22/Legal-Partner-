'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('lp_user');
      if (raw) setUser(JSON.parse(raw));
    } catch {
      setUser(null);
    }
  }, []);

  const dashboardHref =
    user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN' ? '/admin' : '/workspace';

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F7F4EF]/95 backdrop-blur-md border-b border-[#DCD8D1]/80">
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
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-[14px] font-medium text-[#414141] hover:text-[#080808] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#438E91] rounded px-1 py-1"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Right: Outlined & Solid Black Pill Buttons */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center justify-center rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium hover:bg-[#242424] transition-colors"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center rounded-full border border-[#080808] bg-transparent text-[#080808] px-5 py-2 text-[14px] font-medium hover:bg-[#080808]/5 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/auth/signup"
                className="inline-flex items-center justify-center rounded-full bg-[#080808] border border-[#080808] text-[#FFFFFF] px-5 py-2 text-[14px] font-medium hover:bg-[#242424] transition-colors"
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
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#DCD8D1] bg-[#FFFFFF] text-[#080808]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#DCD8D1] bg-[#F7F4EF] px-5 py-5 space-y-4">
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
        </div>
      )}
    </header>
  );
}
