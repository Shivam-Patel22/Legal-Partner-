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
    sectionLabel: 'Confidential lateral partner search',
    headlineLead: 'Lateral partner moves for',
    headlineEmphasis: 'law firm leadership.',
    supportingText:
      'Legal Partner connects firms and senior partners through confidential introductions. Names are shared only after both sides agree.',
    primaryCta: { label: 'Request Access', href: '/auth/signup' },
    secondaryCta: { label: 'Sign In', href: '/auth/login' },
    profileMockup: {
      heading: 'Sample profile, illustrative',
      status: 'Open to confidential discussions',
      fields: [
        { label: 'Practice area', value: 'Corporate & Private Equity' },
        { label: 'Portable book', value: '£4.5M – £6.0M annual billings' },
        { label: 'Availability', value: 'Q2 / Q3 transition window' },
      ],
      note: 'Name and current firm remain hidden until both sides agree to an introduction.',
    },
  },
  benefits: {
    sectionLabel: '01 — Why Legal Partner',
    titleLead: 'Built for discreet,',
    titleEmphasis: 'well-evidenced moves',
    subtitle: 'Clear information for hiring committees, and privacy for partners considering a move.',
    items: [
      {
        id: 'confidential-discovery',
        icon: 'shield',
        title: 'Confidential discovery',
        description:
          'Anonymous profiles until both sides agree to reveal names, with encrypted and access-controlled mandate files.',
      },
      {
        id: 'verified-track-record',
        icon: 'file',
        title: 'Verified track record',
        description:
          'Structured summaries of a partner’s portable book of business, client continuity, and practice fit before formal discussions.',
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
    sectionLabel: '03 — Process',
    titleLead: 'How',
    titleEmphasis: 'it works',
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
    sectionLabel: '04 — Comparison',
    titleLead: 'How Legal Partner',
    titleEmphasis: 'differs',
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
  confidentialityBand: {
    sectionLabel: '04 — Confidentiality',
    titleLead: 'Encrypted and',
    titleEmphasis: 'access-controlled',
    body: 'Every mandate brief, partner summary, and conflict check is restricted to approved participants. Identities remain hidden until both sides give explicit consent.',
    statusText: 'Mutual-consent disclosure enforced',
    points: [
      'Anonymous profiles until both sides agree to reveal names',
      'Early conflict screening before formal committee interviews',
      'Access restricted to approved firm leaders and candidates',
    ],
  },
  profileShowcase: {
    sectionLabel: '02 — Confidential Profile',
    titleLead: 'Anonymised until',
    titleEmphasis: 'both sides consent',
    subtitle: 'Toggle between the initial anonymised dossier and the post-consent introduction view.',
    badge: 'ILLUSTRATIVE PROFILE – NOT A REAL PERSON',
    anonymisedTab: 'Anonymised View',
    consentedTab: 'Post-Consent Preview',
    profile: {
      practiceArea: 'Corporate & Private Equity',
      seniority: 'Equity Partner (14+ years PQE)',
      portableBook: '£4.5M – £6.0M illustrative annual billings',
      availability: 'Q2 / Q3 transition window',
      anonymisedIdentity: 'Hidden — Reference LP-LON-042',
      consentedIdentity: 'Disclosed only after bilateral NDA & conflict clearance',
      anonymisedStatus: 'Confidential — Identity Protected',
      consentedStatus: 'Mutual Consent Recorded — Introduction Enabled',
    },
  },
  audienceShowcase: {
    sectionLabel: '05 — Built For Both Sides',
    titleLead: 'Tailored for firms and',
    titleEmphasis: 'senior partners',
    subtitle: 'Structured privacy and clear commercial context for every party to a lateral move.',
    lawFirms: {
      eyebrow: 'For Law Firms',
      title: 'Law firm leadership',
      description: 'Identify and assess relevant senior partners without premature market leaks.',
      points: [
        'Access to anonymised senior partner profiles aligned to your mandate',
        'Structured summaries of portable client relationships and practice focus',
        'Early conflict screening built into the introduction workflow',
        'Coordinated committee interviews and post-placement follow-up',
      ],
      ctaLabel: 'Request Firm Access',
      href: '/auth/signup',
    },
    seniorPartners: {
      eyebrow: 'For Senior Partners',
      title: 'Senior partner candidates',
      description: 'Explore select firm opportunities privately while protecting your current practice.',
      points: [
        'Confidential exploration without disclosing your name or firm upfront',
        'Clear representation of practice area, seniority, and transition timing',
        'Full control over when your identity is shared with a hiring firm',
        'Structured onboarding and scheduled check-ins after placement',
      ],
      ctaLabel: 'Request Partner Access',
      href: '/auth/signup',
    },
  },
  confidentialityTimeline: {
    sectionLabel: '07 — Introduction Lifecycle',
    titleLead: 'Step-by-step',
    titleEmphasis: 'confidentiality',
    subtitle: 'Click any stage to inspect how Legal Partner protects identities throughout an introduction.',
    badge: 'ILLUSTRATIVE WORKFLOW – DEMONSTRATION ONLY',
    stages: [
      {
        step: '01',
        title: 'Profile submitted',
        description: 'A partner profile or firm mandate is created inside an encrypted, access-controlled workspace. Identifying details remain masked.',
      },
      {
        step: '02',
        title: 'Potential match identified',
        description: 'Firms review anonymised practice-area, seniority, and portable-book summaries without seeing candidate names or current firms.',
      },
      {
        step: '03',
        title: 'Initial interest recorded',
        description: 'When both sides express interest in an introduction, preliminary conflict screening is initiated before identities are shared.',
      },
      {
        step: '04',
        title: 'Mutual consent obtained',
        description: 'Both the partner and the law firm confirm explicit consent and sign bilateral confidentiality terms.',
      },
      {
        step: '05',
        title: 'Introduction enabled',
        description: 'Identities are disclosed to the approved participants so formal committee discussions and transition planning can proceed.',
      },
    ],
  },
  finalCta: {
    sectionLabel: 'Get Started',
    titleLead: 'Begin a confidential',
    titleEmphasis: 'partner conversation',
    description: 'Request access for your law firm or partner profile, or sign in to continue in your existing workspace.',
    primaryLabel: 'Request Access',
    primaryHref: '/auth/signup',
    secondaryLabel: 'Sign In',
    secondaryHref: '/auth/login',
  },
  roles: {
    sectionLabel: '06 — Access by role',
    titleLead: 'Who uses',
    titleEmphasis: 'Legal Partner',
    subtitle: 'Dedicated access for each party involved in a lateral partner hire.',
    items: [
      {
        title: 'Managing Partners',
        description:
          'Register confidential hiring mandates, review anonymised partner profiles, and coordinate committee interviews.',
        ctaLabel: 'Request firm access',
        href: '/auth/signup',
      },
      {
        title: 'Partner candidates',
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
    sectionLabel: '08 — Questions',
    titleLead: 'Frequently asked',
    titleEmphasis: 'questions',
    subtitle: 'Plain answers on confidentiality, book verification, conflict checks, and getting started.',
    items: [
      {
        question: 'What is Legal Partner and how does it help?',
        answer:
          'Legal Partner is a confidential lateral partner placement platform. It gives law firm leadership and senior partner candidates a private, structured workspace to evaluate fit before identities are shared.',
      },
      {
        question: 'Who can use Legal Partner?',
        answer:
          'Access is restricted to administrator-approved participants: Managing Partners, Nominations Committee members, partner candidates, and authorised search or compliance specialists.',
      },
      {
        question: 'When are partner and law firm names revealed?',
        answer:
          'Profiles remain anonymous until both sides agree to reveal names. Identifiable details are shared only after mutual consent and signed confidentiality terms.',
      },
      {
        question: 'How does mutual consent work?',
        answer:
          'Neither side can view the other’s identity unilaterally. Both the law firm and the partner candidate must record explicit consent and clear preliminary conflict checks before an introduction is enabled.',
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
        question: 'How do law firms or senior partners get started?',
        answer:
          'Managing Partners, Nominations Committee members, and partner candidates can submit a request via Request Access. Once approved by an administrator, users sign in directly to their role workspace.',
      },
    ],
  },
  footer: {
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
    disclaimer:
      'Legal Partner is an encrypted and access-controlled platform for confidential lateral partner recruitment. Access is restricted to approved law firm leaders, partner candidates, and platform administrators, and no profile data is indexed on public directories.',
    copyright: `© ${new Date().getFullYear()} Legal Partner. All rights reserved.`,
  },
};
