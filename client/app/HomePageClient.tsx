'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { Hero } from '@/components/home/Hero';
import { BenefitCards } from '@/components/home/BenefitCards';
import { HowItWorks } from '@/components/home/HowItWorks';
import { ComparisonTable } from '@/components/home/ComparisonTable';
import { RoleCards } from '@/components/home/RoleCards';
import { FAQ } from '@/components/home/FAQ';
import { TrustFooter } from '@/components/home/TrustFooter';

export function HomePageClient() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('lp_user');
    }
    return false;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    // Fast check: redirect authenticated users directly to their role-specific dashboard
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('lp_user');
      if (stored) {
        try {
          const user = JSON.parse(stored);
          if (user && user.role) {
            const targetRoute =
              user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN'
                ? '/admin'
                : '/workspace';
            router.replace(targetRoute);
            return;
          }
        } catch {
          localStorage.removeItem('lp_user');
        }
      }
    }

    // Verify session with server GET /auth/me for fresh token validation
    apiClient<{ user: { id: string; role: string } }>('/auth/me')
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data?.user) {
          const targetRoute =
            res.data.user.role === 'SUPER_ADMIN' || res.data.user.role === 'PLATFORM_ADMIN'
              ? '/admin'
              : '/workspace';
          router.replace(targetRoute);
        } else {
          setIsCheckingAuth(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-[#0B1220] flex flex-col items-center justify-center p-6 text-center">
        <p className="font-serif text-xl font-semibold text-[#F8FAFC] mb-2">
          {HOMEPAGE_CONTENT.brandName}
        </p>
        <p className="text-xs text-[#94A3B8]">
          Checking your session...
        </p>
      </div>
    );
  }

  const { nav, brandName } = HOMEPAGE_CONTENT;

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#CBD5E1] font-sans antialiased flex flex-col overflow-x-hidden">
      <header className="w-full bg-[#0B1220]/95 backdrop-blur-md border-b border-[#1E2D4A] sticky top-0 z-30">
        <nav
          aria-label="Primary navigation"
          className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4"
        >
          <Link
            href="/"
            className="font-serif text-lg font-semibold text-[#F8FAFC] hover:text-[#FF6B5B] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] rounded"
          >
            {brandName}
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm text-[#CBD5E1]">
            {nav.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#F8FAFC] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B] rounded px-1 py-0.5"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <Link
              href={nav.requestAccessHref}
              className="px-4 py-2 rounded-md border border-[#334155] hover:border-[#64748B] text-[#F8FAFC] text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B]"
            >
              {nav.requestAccessLabel}
            </Link>
            <Link
              href={nav.signInHref}
              className="px-4 py-2 rounded-md bg-[#FF6B5B] hover:bg-[#FA5846] text-[#0B1220] text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B]"
            >
              {nav.signInLabel}
            </Link>
          </div>

          <div className="flex sm:hidden items-center gap-2">
            <Link
              href={nav.signInHref}
              className="px-3.5 py-1.5 rounded-md bg-[#FF6B5B] text-[#0B1220] text-xs font-semibold"
            >
              {nav.signInLabel}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2 rounded-md text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-[#111B2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[#1E2D4A] bg-[#0E1628] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm text-[#CBD5E1]">
              {nav.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 hover:text-[#F8FAFC] transition"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="pt-3 border-t border-[#1E2D4A] flex flex-col gap-2">
              <Link
                href={nav.requestAccessHref}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-md border border-[#334155] text-[#F8FAFC] text-sm font-semibold"
              >
                {nav.requestAccessLabel}
              </Link>
              <Link
                href={nav.signInHref}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-md bg-[#FF6B5B] text-[#0B1220] text-sm font-semibold"
              >
                {nav.signInLabel}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Hero />
        <BenefitCards />
        <HowItWorks />
        <ComparisonTable />
        <RoleCards />
        <FAQ />
      </main>

      <TrustFooter />
    </div>
  );
}
