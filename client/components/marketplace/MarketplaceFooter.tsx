import Link from 'next/link';

export function MarketplaceFooter() {
  return (
    <footer className="bg-[#142033] dark:bg-[#070C16] text-white border-t border-[var(--lp-border)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center rounded-lg bg-white/95 px-2.5 py-1.5 focus-visible:outline-2 focus-visible:outline-[var(--lp-accent)]"
          >
            <img
              src="/brand/my-legal-team-logo.svg"
              alt="MY LEGAL TEAM"
              className="w-[155px] sm:w-[180px] lg:w-[205px] h-auto object-contain"
            />
          </Link>
          <p className="text-sm text-white/80 leading-relaxed">
            A structured legal services marketplace connecting businesses and individuals with verified law firms and legal service providers.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">
            Marketplace
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/services" className="lp-link-inverse">
                Explore Services
              </Link>
            </li>
            <li>
              <Link href="/companies" className="lp-link-inverse">
                Browse Law Firms
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="lp-link-inverse">
                How It Works
              </Link>
            </li>
            <li>
              <Link href="/faqs" className="lp-link-inverse">
                FAQs
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">
            Company & Resources
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/about" className="lp-link-inverse">
                About Legal Partner
              </Link>
            </li>
            <li>
              <Link href="/blog" className="lp-link-inverse">
                Blog & Insights
              </Link>
            </li>
            <li>
              <Link href="/careers" className="lp-link-inverse">
                Careers
              </Link>
            </li>
            <li>
              <Link href="/partners" className="lp-link-inverse">
                Clients & Partners
              </Link>
            </li>
            <li>
              <Link href="/testimonials" className="lp-link-inverse">
                Testimonials
              </Link>
            </li>
            <li>
              <Link href="/contact" className="lp-link-inverse">
                Contact
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">
            Legal & Governance
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/auth/signup?role=PROVIDER" className="lp-link-inverse">
                Become a Service Provider
              </Link>
            </li>
            <li>
              <Link href="/terms" className="lp-link-inverse">
                Terms & Conditions
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="lp-link-inverse">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms#disclaimer" className="lp-link-inverse">
                Marketplace Disclaimer
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--lp-on-inverse)]/70">
          <p>© {new Date().getFullYear()} Legal Partner. All rights reserved.</p>
          <p>Legal Partner is a marketplace platform and does not directly provide legal representation.</p>
        </div>
      </div>
    </footer>
  );
}
