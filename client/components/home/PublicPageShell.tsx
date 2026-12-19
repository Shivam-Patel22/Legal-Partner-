import type { ReactNode } from 'react';
import Link from 'next/link';
import '@/styles/marketing.css';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { TrustFooter } from './TrustFooter';

export function PublicPageShell({ children }: { children: ReactNode }) {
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
            className="lp-focus inline-flex items-center rounded-lg dark:bg-white/95 dark:px-2 dark:py-1"
            title={brandName}
          >
            <img
              src="/brand/my-legal-team-logo-1.png"
              alt="My Legal Team"
              className="w-[155px] sm:w-[185px] lg:w-[210px] h-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-[12px]">
            <Link href={nav.signInHref} className="lp-btn-secondary marketing-secondary-button lp-focus">
              {nav.signInLabel}
            </Link>
            <Link href={nav.requestAccessHref} className="lp-btn-primary marketing-primary-button lp-focus">
              {nav.requestAccessLabel}
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1 py-[64px] md:py-[96px] px-[16px] border-b border-[var(--lp-border)]">
        <div className="max-w-[820px] mx-auto">{children}</div>
      </main>

      <TrustFooter />
    </div>
  );
}
