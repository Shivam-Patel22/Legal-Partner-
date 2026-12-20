import Link from 'next/link';

export function CustomFooter() {
  return (
    <footer className="bg-[#EFEBE5] text-[#080808] border-t border-[#DCD8D1]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center">
            <img
              src="/brand/my-legal-team-logo-1.png"
              alt="My Legal Team"
              className="w-[165px] sm:w-[190px] lg:w-[215px] h-auto object-contain"
            />
          </Link>
          <p className="text-[14px] text-[#414141] leading-relaxed">
            A structured legal services marketplace connecting businesses and individuals with verified law firms and legal service providers.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-[14px] font-semibold text-[#080808]">Marketplace</h3>
          <ul className="space-y-2 text-[14px] text-[#414141]">
            <li><Link href="/services" className="hover:text-[#080808] transition-colors">Explore Services</Link></li>
            <li><Link href="/companies" className="hover:text-[#080808] transition-colors">Companies Directory</Link></li>
            <li><Link href="/auth/signup?role=PROVIDER" className="hover:text-[#080808] transition-colors">List Your Firm</Link></li>
            <li><Link href="/providers/pricing" className="hover:text-[#080808] transition-colors">Plans &amp; Pricing</Link></li>
            <li><Link href="/#how-it-works" className="hover:text-[#080808] transition-colors">How It Works</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-[14px] font-semibold text-[#080808]">Company &amp; Resources</h3>
          <ul className="space-y-2 text-[14px] text-[#414141]">
            <li><Link href="/about" className="hover:text-[#080808] transition-colors">About Us</Link></li>
            <li><Link href="/blog" className="hover:text-[#080808] transition-colors">Legal Insights</Link></li>
            <li><Link href="/partners" className="hover:text-[#080808] transition-colors">Clients &amp; Partners</Link></li>
            <li><Link href="/testimonials" className="hover:text-[#080808] transition-colors">Testimonials</Link></li>
            <li><Link href="/careers" className="hover:text-[#080808] transition-colors">Careers</Link></li>
            <li><Link href="/faqs" className="hover:text-[#080808] transition-colors">FAQs</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-[14px] font-semibold text-[#080808]">Contact &amp; Access</h3>
          <ul className="space-y-2 text-[14px] text-[#414141]">
            <li><Link href="/contact" className="hover:text-[#080808] transition-colors">Contact Us</Link></li>
            <li><Link href="/feedback" className="hover:text-[#080808] transition-colors">Share Feedback</Link></li>
            <li><Link href="/auth/login" className="hover:text-[#080808] transition-colors">Sign In</Link></li>
            <li><Link href="/auth/signup" className="hover:text-[#080808] transition-colors">Create Account</Link></li>
            <li><Link href="/privacy" className="hover:text-[#080808] transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-[#080808] transition-colors">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#DCD8D1]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#414141]">
          <p>© {new Date().getFullYear()} Legal Partner. All rights reserved.</p>
          <p>Structured discovery, quoting &amp; booking for independent legal providers.</p>
        </div>
      </div>
    </footer>
  );
}
