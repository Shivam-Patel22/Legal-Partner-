'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Scale, ArrowRight, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PillNav } from '@/components/reactbits/PillNav';
import { SpecularButton } from '@/components/reactbits/SpecularButton';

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
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('lp_user');
      if (raw) {
        setUser(JSON.parse(raw));
      }
    } catch {
      setUser(null);
    }
  }, [pathname]);

  const dashboardHref =
    user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN' ? '/admin' : '/workspace';

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--lp-background)]/95 backdrop-blur-md border-b border-[var(--lp-border)]">
      <nav
        aria-label="Primary navigation"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--lp-inverse)] font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)] rounded"
        >
          <span className="w-8 h-8 rounded-lg bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] flex items-center justify-center shadow-[2px_2px_0_var(--lp-primary-highlight)]">
            <Scale className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="lp-font-serif text-xl tracking-tight">Legal Partner</span>
        </Link>

        {/* Desktop Pill Nav */}
        <div className="hidden lg:flex items-center">
          <PillNav items={NAV_LINKS} activeHref={pathname || '/'} />
        </div>

        {/* Desktop CTAs */}
        <div className="hidden lg:flex items-center gap-3">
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
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-[var(--lp-inverse)]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--lp-border)] bg-[var(--lp-background)] px-4 py-4 space-y-3">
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
