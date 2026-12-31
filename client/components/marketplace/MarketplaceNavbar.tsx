'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { SpecularButton } from '@/components/reactbits/SpecularButton';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';

interface StoredUser {
  id: string;
  fullName: string;
  role: string;
}

const NAV_LINKS = [
  { label: 'Explore Services', href: '/services' },
  { label: 'Companies', href: '/companies' },
  { label: 'Insights', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

const MOBILE_EXTRA_LINKS = [
  { label: 'Careers', href: '/careers' },
  { label: 'Clients & Partners', href: '/partners' },
  { label: 'Testimonials', href: '/testimonials' },
  { label: 'FAQs', href: '/faqs' },
];

export function MarketplaceNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    try {
      const raw = localStorage.getItem('lp_user');
      if (!raw) {
        setUser(null);
        return;
      }
      setUser(JSON.parse(raw));
      const token = localStorage.getItem('lp_token');
      fetch(`${getApiBaseUrl()}/auth/me`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
        .then((res) => {
          if (active && res.status === 401) {
            localStorage.removeItem('lp_user');
            localStorage.removeItem('lp_token');
            setUser(null);
          }
        })
        .catch(() => {});
    } catch {
      setUser(null);
    }
    return () => {
      active = false;
    };
  }, [pathname]);

  const dashboardHref =
    user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN' ? '/admin' : '/workspace';

  return (
    <header
      className={`sticky top-0 z-40 w-full backdrop-blur-md border-b transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled
          ? 'bg-[#F7F4EF]/98 dark:bg-[#0B1220]/98 border-[var(--lp-border)] shadow-[0_6px_20px_-14px_rgba(8,8,8,0.18)]'
          : 'bg-[#F7F4EF]/90 dark:bg-[#0B1220]/90 border-[var(--lp-border)]/70'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8"
      >
        <Link
          href="/"
          className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] rounded-lg dark:bg-white/95 dark:px-2.5 dark:py-1"
        >
          <img
            src="/brand/my-legal-team-logo-1.png"
            alt="My Legal Team"
            className="w-[155px] sm:w-[185px] lg:w-[215px] h-auto object-contain"
          />
        </Link>

        {/* Desktop Center Navigation */}
        <div className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 flex-1 min-w-0">
          {NAV_LINKS.map((item) => {
            const isActive = (pathname || '/') === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={isActive ? 'true' : undefined}
                className={`lp-nav-link text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] rounded-lg px-1 py-1 ${
                  isActive
                    ? 'text-[var(--lp-accent)] font-semibold'
                    : 'text-[var(--lp-inverse)] hover:text-[var(--lp-accent)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop CTAs */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <InstallAppButton />
          <ThemeToggle compact />
          {user ? (
            <Link href={dashboardHref}>
              <SpecularButton
                className="!px-4 !py-2"
                icon={<LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Dashboard
              </SpecularButton>
            </Link>
          ) : (
            <>
              <Link href="/auth/login">
                <Button variant="outline">Login</Button>
              </Link>
              <Link href="/auth/signup">
                <SpecularButton
                  className="!px-4 !py-2"
                  trailingIcon={<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Get Started
                </SpecularButton>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <div className="lg:hidden flex items-center gap-2">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-[var(--lp-inverse)]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer — pure CSS animation (keeps `motion` out of secondary routes) */}
      {mobileOpen && (
        <div
          className="lp-drawer-in lg:hidden border-t border-[var(--lp-border)] bg-[var(--lp-background)] px-4 py-4 space-y-3"
        >
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)]"
              >
                {item.label}
              </Link>
            ))}
            {MOBILE_EXTRA_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-[var(--lp-muted)] hover:bg-[var(--lp-surface)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-[var(--lp-border)] flex flex-col gap-2">
            <InstallAppButton fullWidth onActionComplete={() => setMobileOpen(false)} />
            {user ? (
              <Link href={dashboardHref} onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/auth/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link href="/auth/signup" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
