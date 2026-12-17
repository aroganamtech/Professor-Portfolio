// TODO: Verify and update official production contact details, Grievance Officer, and social URLs before launch.
export const SITE_CONTACT = {
  email: 'support@profportfolio.in',
  phone: '+91 (044) 2235-7004',
  address: 'Guindy Institutional Area, Chennai, Tamil Nadu 600025',
  grievanceOfficer: {
    // TODO: Replace with the real appointed Grievance Officer name and email before production launch.
    name: 'Dr. Anand Kumar (TODO: Confirm Name)',
    designation: 'Grievance & Compliance Officer',
    email: 'grievance@profportfolio.in',
    acknowledgeWithin: '48 hours',
    resolveWithin: '30 days'
  },
  // TODO: Replace with exact official social media URLs before production launch.
  socialLinks: [
    {
      id: 'instagram' as const,
      label: 'Professor Portfolio on Instagram',
      href: 'https://instagram.com/professorportfolio'
    },
    {
      id: 'facebook' as const,
      label: 'Professor Portfolio on Facebook',
      href: 'https://facebook.com/professorportfolio'
    },
    {
      id: 'twitter' as const,
      label: 'Professor Portfolio on Twitter',
      href: 'https://twitter.com/profportfolio'
    }
  ]
};
