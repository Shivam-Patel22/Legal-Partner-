'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { ScrollTrigger } from '@/lib/motion';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { Hero } from '@/components/home/Hero';

const BenefitCards = dynamic(() => import('@/components/home/BenefitCards').then((m) => m.BenefitCards));
const HowItWorks = dynamic(() => import('@/components/home/HowItWorks').then((m) => m.HowItWorks));
const ComparisonTable = dynamic(() => import('@/components/home/ComparisonTable').then((m) => m.ComparisonTable));
const DarkFeatureBand = dynamic(() => import('@/components/home/DarkFeatureBand').then((m) => m.DarkFeatureBand));
const RoleCards = dynamic(() => import('@/components/home/RoleCards').then((m) => m.RoleCards));
const FAQ = dynamic(() => import('@/components/home/FAQ').then((m) => m.FAQ));
const TrustFooter = dynamic(() => import('@/components/home/TrustFooter').then((m) => m.TrustFooter));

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

    // Defer background session check until after first paint so it never competes with hero rendering
    const timer = window.setTimeout(() => {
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
    }, 0);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [router]);

  useEffect(() => {
    if (isCheckingAuth) return;
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, [isCheckingAuth]);

  if (isCheckingAuth) {
    return (
      <div className="lp-editorial min-h-screen w-full flex flex-col items-center justify-center p-[16px] gap-[8px] text-center">
        <p className="lp-font-serif text-[36px] leading-[1.0] text-[var(--lp-inverse)]">
          {HOMEPAGE_CONTENT.brandName}
        </p>
        <p className="text-[15px] leading-[1.65] text-[var(--lp-muted)]">
          Checking your session...
        </p>
      </div>
    );
  }

  const { nav, brandName } = HOMEPAGE_CONTENT;

  return (
    <div className="lp-editorial min-h-screen w-full antialiased flex flex-col overflow-x-hidden">
      <header className="w-full bg-[var(--lp-background)] border-b border-[var(--lp-border)] sticky top-0 z-30">
        <nav
          aria-label="Primary navigation"
          className="max-w-[1200px] mx-auto px-[16px] py-[14px] flex items-center justify-between gap-[16px]"
        >
          <Link
            href="/"
            className="lp-link lp-focus text-[16px] font-bold rounded-[3px]"
          >
            {brandName}
          </Link>

          <div className="hidden md:flex items-center gap-[16px]">
            {nav.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="lp-link lp-focus text-[14px] font-bold px-[4px] py-[2px] rounded-[3px]"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-[12px]">
            <Link href={nav.signInHref} className="lp-btn-secondary lp-focus">
              {nav.signInLabel}
            </Link>
            <Link href={nav.requestAccessHref} className="lp-btn-primary lp-focus">
              {nav.requestAccessLabel}
            </Link>
          </div>

          <div className="flex sm:hidden items-center gap-[8px]">
            <Link href={nav.requestAccessHref} className="lp-btn-primary lp-focus">
              {nav.requestAccessLabel}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lp-focus p-[8px] rounded-[3px] border border-[var(--lp-border)] text-[var(--lp-inverse)]"
            >
              {mobileMenuOpen ? <X className="w-[16px] h-[16px]" /> : <Menu className="w-[16px] h-[16px]" />}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[var(--lp-border)] bg-[var(--lp-surface)] px-[16px] py-[16px] flex flex-col gap-[12px]">
            <div className="flex flex-col gap-[8px]">
              {nav.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="lp-link lp-focus py-[4px] text-[14px] font-bold rounded-[3px]"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="pt-[12px] border-t border-[var(--lp-border)] flex flex-col gap-[10px]">
              <Link
                href={nav.signInHref}
                onClick={() => setMobileMenuOpen(false)}
                className="lp-btn-secondary lp-focus w-full"
              >
                {nav.signInLabel}
              </Link>
              <Link
                href={nav.requestAccessHref}
                onClick={() => setMobileMenuOpen(false)}
                className="lp-btn-primary lp-focus w-full"
              >
                {nav.requestAccessLabel}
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
        <DarkFeatureBand />
        <RoleCards />
        <FAQ />
      </main>

      <TrustFooter animateReveal />
    </div>
  );
}
