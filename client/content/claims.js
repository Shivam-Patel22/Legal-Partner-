// Claims, certifications, statistics, and testimonials for the public homepage.
// Only entries with `verified: true` are displayed on the page.
// Set `verified: true` only after written client confirmation and source approval.

export const HOMEPAGE_CLAIMS = [
  {
    id: 'iso-27001',
    type: 'certification',
    label: 'ISO/IEC 27001 Certified',
    verified: false,
  },
  {
    id: 'soc2-type-ii',
    type: 'certification',
    label: 'SOC 2 Type II Audited',
    verified: false,
  },
  {
    id: 'zero-spillage',
    type: 'guarantee',
    label: 'Zero Spillage Guarantee',
    verified: false,
  },
  {
    id: 'spotlight-book-stat',
    type: 'statistic',
    label: '£18.4M Transferred Realized Book',
    verified: false,
  },
  {
    id: 'spotlight-testimonial',
    type: 'testimonial',
    quote:
      'The forensic assessment of our cross-border debt practice was sharper than any lateral recruitment dossier we have commissioned in London or New York. Not a single identity signal was compromised.',
    attribution: 'Senior Managing Partner — Global Top-15 US Law Firm (London Office)',
    verified: false,
  },
];

export function getVerifiedClaims() {
  return HOMEPAGE_CLAIMS.filter((claim) => claim.verified === true);
}
