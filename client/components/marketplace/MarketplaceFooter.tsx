import Link from 'next/link';
import { Scale } from 'lucide-react';

export function MarketplaceFooter() {
  return (
    <footer className="bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)] border-t border-[var(--lp-border)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[var(--lp-on-inverse)] text-[var(--lp-inverse)] flex items-center justify-center">
              <Scale className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="lp-font-serif text-xl">Legal Partner</span>
          </div>
          <p className="text-sm text-[var(--lp-on-inverse)]/80 leading-relaxed">
            A structured legal services marketplace connecting businesses and individuals with verified law firms and legal service providers.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[var(--lp-on-inverse)]/60">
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
          <h3 className="text-xs font-bold uppercase tracking-widest text-[var(--lp-on-inverse)]/60">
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
          <h3 className="text-xs font-bold uppercase tracking-widest text-[var(--lp-on-inverse)]/60">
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
