export const HOMEPAGE_CONTENT = {
  brandName: 'Legal Partner',
  nav: {
    links: [
      { label: 'Benefits', href: '#benefits' },
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Comparison', href: '#comparison' },
      { label: 'Who it is for', href: '#roles' },
      { label: 'FAQ', href: '#faq' },
    ],
    signInLabel: 'Sign In',
    signInHref: '/auth/login',
    requestAccessLabel: 'Request Access',
    requestAccessHref: '/auth/signup',
  },
  hero: {
    headline: 'Lateral partner moves for law firm leadership.',
    supportingText:
      'Legal Partner connects firms and senior partners through confidential introductions. Names are shared only after both sides agree.',
    primaryCta: { label: 'Request Access', href: '/auth/signup' },
    secondaryCta: { label: 'Sign In', href: '/auth/login' },
    profileMockup: {
      heading: 'Sample anonymised profile',
      status: 'Open to confidential discussions',
      illustrativeNote: 'Illustrative figures',
      fields: [
        { label: 'Practice area', value: 'Corporate & Private Equity' },
        { label: 'Portable book', value: '£4.5M – £6.0M annual billings' },
        { label: 'Availability', value: 'Q2 / Q3 transition window' },
      ],
      note: 'Name and current firm remain hidden until both sides agree to an introduction.',
    },
  },
  benefits: {
    sectionNumber: '01',
    title: 'Built for discreet, well-evidenced partner moves',
    subtitle: 'Clear information for hiring committees, and privacy for partners considering a move.',
    items: [
      {
        id: 'confidential-discovery',
        icon: 'shield',
        title: 'Confidential discovery',
        description:
          'Anonymous profiles until both sides agree to reveal names. All mandate briefs and partner files are encrypted and access-controlled.',
      },
      {
        id: 'verified-track-record',
        icon: 'file',
        title: 'Verified track record',
        description:
          'Review structured summaries of a partner’s portable book of business, client continuity, and practice fit before formal discussions begin.',
      },
      {
        id: 'post-placement-followup',
        icon: 'handshake',
        title: 'Follow-up after placement',
        description:
          'Scheduled check-ins after the move help law firms and newly joined partners track client transitions and integration.',
      },
    ],
  },
  howItWorks: {
    sectionNumber: '02',
    title: 'How it works',
    subtitle: 'A straightforward four-step process from mandate brief to partner onboarding.',
    steps: [
      {
        number: '01',
        title: 'Share your mandate',
        description:
          'Law firm leadership outlines the practice area, seniority, and commercial goals for the lateral hire.',
      },
      {
        number: '02',
        title: 'Review anonymised profiles',
        description:
          'Assess relevant partner summaries and verified book-of-business figures without seeing names or current firms.',
      },
      {
        number: '03',
        title: 'Mutual consent and introductions',
        description:
          'Names are disclosed only after both sides confirm interest, complete conflict checks, and sign confidentiality terms.',
      },
      {
        number: '04',
        title: 'Placement and follow-up',
        description:
          'Coordinate committee interviews, formal onboarding, and post-move check-ins from one shared workspace.',
      },
    ],
  },
  comparison: {
    sectionNumber: '03',
    title: 'How Legal Partner differs',
    subtitle: 'Designed around partner confidentiality and structured evidence rather than informal outreach.',
    leftColumn: 'Generic recruiters',
    rightColumn: 'Our platform',
    rows: [
      {
        topic: 'Confidentiality',
        generic: 'CVs and names often circulate early',
        platform: 'Anonymous profiles until both sides agree to reveal names',
      },
      {
        topic: 'Book of business',
        generic: 'Self-reported revenue estimates',
        platform: 'Structured review of portable client relationships and billings',
      },
      {
        topic: 'Conflict checks',
        generic: 'Manual checks late in the process',
        platform: 'Early conflict screening built into every introduction',
      },
      {
        topic: 'After placement',
        generic: 'Involvement ends on the start date',
        platform: 'Scheduled follow-up after the partner joins',
      },
    ],
  },
  roles: {
    sectionNumber: '04',
    title: 'Who uses Legal Partner',
    subtitle: 'Dedicated access for each party involved in a lateral partner hire.',
    items: [
      {
        title: 'Managing Partners & Law Firm Leadership',
        description:
          'Register confidential hiring mandates, review anonymised partner profiles, and coordinate committee interviews.',
        ctaLabel: 'Request firm access',
        href: '/auth/signup',
      },
      {
        title: 'Partner Candidates',
        description:
          'Explore select law firm opportunities privately without disclosing your name or current firm upfront.',
        ctaLabel: 'Request candidate access',
        href: '/auth/signup',
      },
      {
        title: 'Admins',
        description:
          'Manage access requests, oversee conflict reviews, and maintain governance across active mandates.',
        ctaLabel: 'Admin sign in',
        href: '/admin/login',
      },
    ],
  },
  faq: {
    sectionNumber: '05',
    title: 'Frequently asked questions',
    subtitle: 'Plain answers on confidentiality, book verification, conflict checks, and getting started.',
    items: [
      {
        question: 'What is lateral partner recruitment and how does Legal Partner help?',
        answer:
          'Lateral partner recruitment is the process of senior legal partners moving between law firms with their practice expertise and client relationships. Legal Partner gives law firm leadership and partner candidates a private, structured workspace to evaluate fit before identities are shared.',
      },
      {
        question: 'When are partner and law firm names revealed?',
        answer:
          'Profiles remain anonymous until both sides agree to reveal names. Identifiable details are shared only after mutual consent and signed confidentiality terms.',
      },
      {
        question: 'How is a partner’s book of business reviewed?',
        answer:
          'Instead of relying only on rough estimates, Legal Partner structures historical billings, collection consistency, and client portability into a clear summary for hiring committees.',
      },
      {
        question: 'How are conflicts of interest checked?',
        answer:
          'Conflict screening is built into the introduction workflow so potential client or adverse-party overlaps are checked early, before formal offer discussions.',
      },
      {
        question: 'How is platform data protected?',
        answer:
          'All mandate briefs, partner summaries, and messages are encrypted and access-controlled so only authorised participants can view them.',
      },
      {
        question: 'How do law firms or partners get started?',
        answer:
          'Managing Partners, Nominations Committee members, and partner candidates can request access online. Existing users can sign in directly to their workspace.',
      },
    ],
  },
  footer: {
    links: [
      { label: 'About', href: '/about' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'Contact', href: '/contact' },
    ],
    disclaimer:
      'Legal Partner is an encrypted and access-controlled platform for confidential lateral partner recruitment. Access is restricted to approved law firm leaders, partner candidates, and platform administrators, and no profile data is indexed on public directories.',
    copyright: `© ${new Date().getFullYear()} Legal Partner. All rights reserved.`,
  },
};
