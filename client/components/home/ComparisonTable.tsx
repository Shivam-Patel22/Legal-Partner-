'use client';

import { HOMEPAGE_CONTENT } from '@/content/homepage';
import { FadeInSection } from './FadeInSection';

export function ComparisonTable() {
  const { comparison } = HOMEPAGE_CONTENT;

  return (
    <section id="comparison" className="w-full bg-[#0E1628] border-b border-[#1E2D4A] py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-10">
        <FadeInSection className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF6B5B]">
            {comparison.sectionNumber} &mdash; Comparison
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {comparison.title}
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
            {comparison.subtitle}
          </p>
        </FadeInSection>

        <FadeInSection>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl bg-[#111B2E] border border-[#1E2D4A] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E2D4A] bg-[#0B1220]">
                  <th scope="col" className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-[#94A3B8] w-1/4">
                    Area
                  </th>
                  <th scope="col" className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-[#94A3B8] w-[37.5%]">
                    {comparison.leftColumn}
                  </th>
                  <th scope="col" className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-[#FF6B5B] w-[37.5%]">
                    {comparison.rightColumn}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2D4A]">
                {comparison.rows.map((row) => (
                  <tr key={row.topic}>
                    <th scope="row" className="py-4 px-6 text-sm font-semibold text-[#F8FAFC] align-top">
                      {row.topic}
                    </th>
                    <td className="py-4 px-6 text-sm text-[#94A3B8] align-top">
                      {row.generic}
                    </td>
                    <td className="py-4 px-6 text-sm text-[#F8FAFC] font-medium align-top">
                      {row.platform}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-4">
            {comparison.rows.map((row) => (
              <div
                key={row.topic}
                className="rounded-xl bg-[#111B2E] border border-[#1E2D4A] p-5 space-y-3"
              >
                <h3 className="font-serif text-base font-semibold text-[#F8FAFC]">
                  {row.topic}
                </h3>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    {comparison.leftColumn}
                  </p>
                  <p className="text-sm text-[#CBD5E1]">{row.generic}</p>
                </div>
                <div className="space-y-1 pt-2 border-t border-[#1E2D4A]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B5B]">
                    {comparison.rightColumn}
                  </p>
                  <p className="text-sm font-medium text-[#F8FAFC]">{row.platform}</p>
                </div>
              </div>
            ))}
          </div>
        </FadeInSection>
      </div>
    </section>
  );
}
