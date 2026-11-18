export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is lateral partner recruitment and how does Legal Partner facilitate it?',
    answer:
      'Lateral partner recruitment is the confidential process through which equity, fixed-share, or salaried partners transition between corporate law firms, bringing portable client relationships, specialized practice expertise, and revenue. Legal Partner operates as an institutional clearinghouse providing cryptographically protected candidate discovery, forensic 36-month book-of-business verification, and conflict-cleared placements for corporate law firms globally.',
  },
  {
    question: 'How does the triple-blind matching protocol guarantee partner confidentiality?',
    answer:
      'Candidate identities, matter histories, and retained law firm mandates are sealed in cryptographic enclaves. Law firm hiring committees assess code-named dossiers containing objective realization metrics, practice disciplines, and client overlap without seeing candidate names or current firm affiliations. Identities are unsealed only upon mutual bilateral consent and electronic NDA ratification by authorized Managing Partners.',
  },
  {
    question: "How is a partner's portable book of business audited and evaluated?",
    answer:
      'Rather than relying on unverified self-reported estimates, Legal Partner performs an evidence-based audit analyzing 36 months of realization history, historical collection rates, institutional client retention probability, and associate team dependencies. This generates an objective Portability Index and Practice Synergy Score that eliminates speculative revenue projections and ensures partnership alignment.',
  },
  {
    question: 'How are SRA ethics compliance and conflict of interest clearances handled?',
    answer:
      'All placement workflows adhere strictly to Solicitors Regulation Authority (SRA) Standards and Regulations, GDPR Article 9 protocols, and legal bar ethics. Before any formal offer, automated conflict screening cross-references adverse party relationships, past representations, and restrictive non-solicitation covenants, preventing regulatory exposure and disqualifications.',
  },
  {
    question: 'How does the retained mandate creation and candidate evaluation sequence work?',
    answer:
      'Retaining law firms initiate an encrypted mandate outlining strategic growth goals, target billings, and lockstep parameters. Our platform algorithmically surfaces qualified partner dossiers, facilitates blind merit evaluation, oversees mutual NDA disclosure, coordinates confidential multi-round committee interviews, and concludes with partnership vote onboarding.',
  },
  {
    question: 'How can law firm leadership or partner candidates initiate confidential dialogue?',
    answer:
      'Managing Partners, Practice Group Leaders, and lateral partner candidates can request access via the Institutional Clearance Gateway. Candidates can submit blind credentials for independent portfolio assessment, while law firm committees can register strategic growth mandates in a private, encrypted environment.',
  },
];
