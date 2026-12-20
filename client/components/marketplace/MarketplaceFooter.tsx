import Link from 'next/link';

export function MarketplaceFooter() {
  return (
    <footer className="bg-[#EFEBE5] dark:bg-[#070C16] text-[var(--lp-inverse)] dark:text-white border-t border-[var(--lp-border)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center rounded-lg dark:bg-white/95 dark:px-2.5 dark:py-1.5 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)]"
          >
            <img
              src="/brand/my-legal-team-logo-1.png"
              alt="My Legal Team"
              className="w-[165px] sm:w-[190px] lg:w-[215px] h-auto object-contain"
            />
          </Link>
          <p className="text-sm text-[var(--lp-text)] dark:text-white/80 leading-relaxed">
            A structured legal services marketplace connecting businesses and individuals with verified law firms and legal service providers.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold tracking-normal text-[var(--lp-inverse)] dark:text-white/90">
            Marketplace
          </h3>
          <ul className="space-y-2 text-sm text-[var(--lp-text)] dark:text-white/80">
            <li>
              <Link href="/services" className="hover:text-[var(--lp-accent)] transition-colors">
                Explore Services
              </Link>
            </li>
            <li>
              <Link href="/companies" className="hover:text-[var(--lp-accent)] transition-colors">
                Browse Law Firms
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-[var(--lp-accent)] transition-colors">
                How It Works
              </Link>
            </li>
            <li>
              <Link href="/faqs" className="hover:text-[var(--lp-accent)] transition-colors">
                FAQs
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold tracking-normal text-[var(--lp-inverse)] dark:text-white/90">
            Company & Resources
          </h3>
          <ul className="space-y-2 text-sm text-[var(--lp-text)] dark:text-white/80">
            <li>
              <Link href="/about" className="hover:text-[var(--lp-accent)] transition-colors">
                About Legal Partner
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-[var(--lp-accent)] transition-colors">
                Blog & Insights
              </Link>
            </li>
            <li>
              <Link href="/careers" className="hover:text-[var(--lp-accent)] transition-colors">
                Careers
              </Link>
            </li>
            <li>
              <Link href="/partners" className="hover:text-[var(--lp-accent)] transition-colors">
                Clients & Partners
              </Link>
            </li>
            <li>
              <Link href="/testimonials" className="hover:text-[var(--lp-accent)] transition-colors">
                Testimonials
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[var(--lp-accent)] transition-colors">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/feedback" className="hover:text-[var(--lp-accent)] transition-colors">
                Share Feedback
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold tracking-normal text-[var(--lp-inverse)] dark:text-white/90">
            Legal & Governance
          </h3>
          <ul className="space-y-2 text-sm text-[var(--lp-text)] dark:text-white/80">
            <li>
              <Link href="/auth/signup?role=PROVIDER" className="hover:text-[var(--lp-accent)] transition-colors">
                Become a Service Provider
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-[var(--lp-accent)] transition-colors">
                Terms & Conditions
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-[var(--lp-accent)] transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms#disclaimer" className="hover:text-[var(--lp-accent)] transition-colors">
                Marketplace Disclaimer
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--lp-border)] dark:border-white/15">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--lp-muted)] dark:text-white/70">
          <p>© {new Date().getFullYear()} Legal Partner. All rights reserved.</p>
          <p>Legal Partner is a marketplace platform and does not directly provide legal representation.</p>
        </div>
      </div>
    </footer>
  );
}
