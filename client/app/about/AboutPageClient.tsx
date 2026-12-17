'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import type { CmsPageConfig, CmsPageLookup } from '@/lib/cms';
import { PUBLIC_PAGES_CONTENT } from '@/content/pages';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';

const fallbackAbout = PUBLIC_PAGES_CONTENT.about;

export function AboutPageClient() {
  const [cmsLookup, setCmsLookup] = useState<CmsPageLookup | null>(null);

  useEffect(() => {
    apiClient<CmsPageLookup>('/cms/pages/about').then((res) => {
      if (res.success && res.data) {
        setCmsLookup(res.data);
      }
    });
  }, []);

  const page: CmsPageConfig | null =
    cmsLookup?.configured && !cmsLookup.intentionallyUnpublished ? cmsLookup.page : null;

  if (cmsLookup?.configured && cmsLookup.intentionallyUnpublished) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
        <MarketplaceNavbar />
        <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-16">
          <div className="lp-card p-8 text-center space-y-2">
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">About Legal Partner</h1>
            <p className="text-sm text-[var(--lp-muted)]">This page is currently being updated by our team.</p>
          </div>
        </main>
        <MarketplaceFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--lp-muted)]">
            {page?.eyebrow || fallbackAbout.eyebrow}
          </p>
          <h1 className="lp-font-serif text-4xl sm:text-5xl leading-[1.05] text-[var(--lp-inverse)]">
            {page?.title || fallbackAbout.title}
          </h1>
          <p className="text-base leading-relaxed text-[var(--lp-text)]">
            {page?.intro || fallbackAbout.intro}
          </p>
        </div>

        {page ? (
          <div className="space-y-6">
            {(page.mission || page.vision) && (
              <div className="grid sm:grid-cols-2 gap-4">
                {page.mission && (
                  <section className="lp-card p-6 space-y-2">
                    <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Our Mission</h2>
                    <p className="text-sm leading-relaxed">{page.mission}</p>
                  </section>
                )}
                {page.vision && (
                  <section className="lp-card p-6 space-y-2">
                    <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Our Vision</h2>
                    <p className="text-sm leading-relaxed">{page.vision}</p>
                  </section>
                )}
              </div>
            )}

            {(page.history || page.journey) && (
              <section className="lp-card p-6 space-y-3">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Our Story & Journey</h2>
                {page.history && <p className="text-sm leading-relaxed">{page.history}</p>}
                {page.journey && <p className="text-sm leading-relaxed">{page.journey}</p>}
              </section>
            )}

            {page.coreValues && page.coreValues.filter((v) => v.visible).length > 0 && (
              <section className="space-y-3">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Core Values</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {page.coreValues
                    .filter((v) => v.visible)
                    .sort((a, b) => a.order - b.order)
                    .map((val, idx) => (
                      <div key={idx} className="lp-card p-5 space-y-1.5">
                        <h3 className="font-bold text-sm text-[var(--lp-inverse)]">{val.title}</h3>
                        <p className="text-xs leading-relaxed text-[var(--lp-muted)]">{val.description}</p>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {page.teamMembers && page.teamMembers.filter((t) => t.visible).length > 0 && (
              <section className="space-y-3">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Leadership & Team</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  {page.teamMembers
                    .filter((t) => t.visible)
                    .sort((a, b) => a.order - b.order)
                    .map((member, idx) => (
                      <div key={idx} className="lp-card p-5 space-y-2">
                        {member.photoUrl && (
                          <img
                            src={member.photoUrl}
                            alt={member.name}
                            className="w-16 h-16 rounded-full object-cover border border-[var(--lp-border)]"
                          />
                        )}
                        <div>
                          <h3 className="font-bold text-sm text-[var(--lp-inverse)]">{member.name}</h3>
                          <p className="text-xs text-[var(--lp-accent)] font-semibold">{member.designation}</p>
                        </div>
                        {member.bio && <p className="text-xs text-[var(--lp-muted)] leading-relaxed">{member.bio}</p>}
                      </div>
                    ))}
                </div>
              </section>
            )}

            {page.achievements && page.achievements.filter((a) => a.visible).length > 0 && (
              <section className="space-y-3">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Achievements & Recognition</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {page.achievements
                    .filter((a) => a.visible)
                    .sort((a, b) => a.order - b.order)
                    .map((ach, idx) => (
                      <div key={idx} className="lp-card p-5 space-y-1">
                        {ach.year && <p className="text-[11px] font-bold text-[var(--lp-accent)]">{ach.year}</p>}
                        <h3 className="font-bold text-sm text-[var(--lp-inverse)]">{ach.title}</h3>
                        <p className="text-xs text-[var(--lp-muted)]">{ach.description}</p>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {page.milestones && page.milestones.filter((m) => m.visible).length > 0 && (
              <section className="space-y-3">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Company Milestones</h2>
                <div className="space-y-3">
                  {page.milestones
                    .filter((m) => m.visible)
                    .sort((a, b) => a.order - b.order)
                    .map((ms, idx) => (
                      <div key={idx} className="lp-card p-5 flex gap-4 items-start">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--lp-surface)] border border-[var(--lp-border)]">
                          {ms.year}
                        </span>
                        <div>
                          <h3 className="font-bold text-sm text-[var(--lp-inverse)]">{ms.title}</h3>
                          <p className="text-xs text-[var(--lp-muted)]">{ms.description}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {fallbackAbout.sections.map((section) => (
              <section key={section.heading} className="lp-card p-6 space-y-2">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">{section.heading}</h2>
                <p className="text-sm leading-relaxed text-[var(--lp-text)]">{section.body}</p>
              </section>
            ))}
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
