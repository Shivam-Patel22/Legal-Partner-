'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

interface FooterCmsData {
  footerDescription?: string;
  footerCopyright?: string;
  footerTagline?: string;
}

interface SettingsCmsData {
  logoUrl?: string;
  socialLinks?: Array<{ label: string; url: string }>;
}

export function CustomFooter() {
  const [footerCms, setFooterCms] = useState<FooterCmsData | null>(null);
  const [settingsCms, setSettingsCms] = useState<SettingsCmsData | null>(null);

  useEffect(() => {
    apiClient<{ configured: boolean; page: FooterCmsData | null }>('/cms/pages/footer').then((res) => {
      if (res.success && res.data?.page) setFooterCms(res.data.page);
    });
    apiClient<{ configured: boolean; page: SettingsCmsData | null }>('/cms/pages/settings').then((res) => {
      if (res.success && res.data?.page) setSettingsCms(res.data.page);
    });
  }, []);

  const logoSrc = settingsCms?.logoUrl || '/brand/my-legal-team-logo-1.png';
  const description =
    footerCms?.footerDescription ||
    'A structured legal services marketplace connecting businesses and individuals with verified law firms and legal service providers.';
  const copyrightText =
    footerCms?.footerCopyright || `© ${new Date().getFullYear()} Legal Partner. All rights reserved.`;
  const tagline =
    footerCms?.footerTagline || 'Structured discovery, quoting & booking for independent legal providers.';

  return (
    <footer className="bg-[#EFEBE5] text-[#080808] border-t border-[#DCD8D1]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center">
            <img
              src={logoSrc}
              alt="My Legal Team"
              className="w-[165px] sm:w-[190px] lg:w-[215px] h-auto object-contain"
            />
          </Link>
          <p className="text-[14px] text-[#414141] leading-relaxed">
            {description}
          </p>
          {settingsCms?.socialLinks && settingsCms.socialLinks.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {settingsCms.socialLinks.map((s) => (
                <a
                  key={`${s.label}-${s.url}`}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] font-semibold text-[#438E91] hover:underline"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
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
          <p>{copyrightText}</p>
          <p>{tagline}</p>
        </div>
      </div>
    </footer>
  );
}
