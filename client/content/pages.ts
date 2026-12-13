export const PUBLIC_PAGES_CONTENT = {
  about: {
    metaTitle: 'About Legal Partner',
    metaDescription:
      'Learn how Legal Partner supports confidential lateral partner moves, who our team is, and how identity protection works.',
    eyebrow: '01 — About Legal Partner',
    title: 'Discreet lateral partner moves, built for law firm leadership',
    intro:
      'Legal Partner gives Managing Partners, Nominations Committees, and senior lateral candidates a calm, structured way to explore moves without premature market leaks.',
    sections: [
      {
        heading: 'How our process works',
        body: 'Law firm leadership shares a confidential mandate outlining the practice area and commercial goals. Suitable partners are reviewed through anonymised profiles that show practice focus and verified book-of-business summaries. Names and firm affiliations are revealed only after both sides agree to an introduction and complete conflict checks.',
      },
      {
        heading: 'Who we are',
        body: 'Our team combines legal executive search specialists, compliance reviewers, and platform administrators dedicated to senior partner transitions across corporate law firms.',
      },
      {
        heading: 'How confidentiality works',
        body: 'Every mandate, candidate profile, and message is encrypted and access-controlled. Access is granted strictly by administrator approval, and nothing on the platform is indexed in public directories.',
      },
    ],
  },
  privacy: {
    metaTitle: 'Privacy Policy',
    metaDescription:
      'Read the draft Privacy Policy explaining how Legal Partner handles access requests, partner profiles, and confidentiality.',
    eyebrow: 'Legal — Draft',
    title: 'Privacy Policy',
    draftNotice: 'DRAFT, requires legal review.',
    sections: [
      {
        heading: '1. Information we collect',
        body: 'We collect the details you provide when requesting access (such as your name, position, phone number, and work email) and the mandate or profile information you choose to submit after approval.',
      },
      {
        heading: '2. How we use your information',
        body: 'Information is used solely to review access requests, operate confidential lateral partner workflows, perform conflict checks, and maintain an administrative audit trail.',
      },
      {
        heading: '3. Access control and retention',
        body: 'Data is encrypted and restricted to authorised participants. Profiles remain anonymous until both sides give explicit consent to share identifying details.',
      },
    ],
  },
  terms: {
    metaTitle: 'Terms of Use',
    metaDescription:
      'Review the draft Terms of Use governing access and confidentiality on the Legal Partner platform.',
    eyebrow: 'Legal — Draft',
    title: 'Terms of Use',
    draftNotice: 'DRAFT, requires legal review.',
    sections: [
      {
        heading: '1. Authorised use',
        body: 'Access to Legal Partner is subject to administrator approval and is restricted to authorised law firm leaders, partner candidates, and platform staff.',
      },
      {
        heading: '2. Confidentiality obligations',
        body: 'Users must treat all anonymised profiles, mandate briefs, and disclosed details as strictly confidential and may not share platform information outside authorised committee reviews.',
      },
      {
        heading: '3. Account governance',
        body: 'Administrators may suspend or revoke access if account details are inaccurate or if confidentiality rules are breached.',
      },
    ],
  },
  contact: {
    metaTitle: 'Contact Legal Partner',
    metaDescription:
      'Contact the Legal Partner team regarding access requests, password resets, or confidential enquiries.',
    eyebrow: 'Contact',
    title: 'Contact Legal Partner',
    intro:
      'Send a message to our team regarding access requests, password resets, or general enquiries.',
    configuredInbox: process.env.NEXT_PUBLIC_CONTACT_INBOX || '',
  },
};
