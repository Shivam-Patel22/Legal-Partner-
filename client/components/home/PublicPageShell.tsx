import type { ReactNode } from 'react';
import Link from 'next/link';
import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { TrustFooter } from './TrustFooter';

export function PublicPageShell({ children }: { children: ReactNode }) {
  const { nav, brandName } = HOMEPAGE_CONTENT;

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#CBD5E1] font-sans antialiased flex flex-col">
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

          <div className="flex items-center gap-3 text-sm">
            <Link
              href={nav.requestAccessHref}
              className="px-3.5 py-2 rounded-md border border-[#334155] hover:border-[#64748B] text-[#F8FAFC] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B]"
            >
              {nav.requestAccessLabel}
            </Link>
            <Link
              href={nav.signInHref}
              className="px-3.5 py-2 rounded-md bg-[#FF6B5B] hover:bg-[#FA5846] text-[#0B1220] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B5B]"
            >
              {nav.signInLabel}
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1 py-14 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#1E2D4A]">
        <div className="max-w-[820px] mx-auto">{children}</div>
      </main>

      <TrustFooter />
    </div>
  );
}
