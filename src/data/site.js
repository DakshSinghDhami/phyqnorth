/*
 * Site-wide settings. Everything the client still has to confirm is null here,
 * and the site hides whatever is null instead of showing a made-up value.
 */
export const site = {
  name: 'PhyQNorth',
  url: 'https://www.phyqnorth.com',
  tagline: 'Master Physics. Crack NEET.',
  strapline: 'Understand Better. Solve Faster.',

  // Shows the "development preview" bar. Set to false for a real launch.
  preview: true,

  // 'test'  checkout runs with simulated payments, so every journey can be tried.
  // 'off'   offerings whose `ready` flag is false in catalogue.js accept enquiries only.
  // Real payments need a server and the payment provider. See README.md.
  paymentMode: 'test',

  contact: { phone: null, whatsapp: null, email: null, hours: null, address: null },
  social: { youtube: null, instagram: null, facebook: null, linkedin: null },

  // Put the approved photo in public/ and set e.g. '/agarwal-sir.jpg'.
  founderPhoto: null,

  questionLimits: { registered: 3 }, // open questions at a time; the client has to confirm the number
  attachment: { maxBytes: 5 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'application/pdf'] },
}

// Main menu, in the order set by the approved sitemap.
export const mainNav = [
  { label: 'Home', to: '/' },
  {
    label: 'About Us',
    to: '/about',
    children: [
      { label: 'About PhyQNorth', to: '/about' },
      { label: 'Meet Agarwal Sir', to: '/about/agarwal-sir' },
      { label: 'Academic Philosophy', to: '/about/academic-philosophy' },
    ],
  },
  {
    label: 'Academic Offerings',
    to: '/academic-offerings',
    children: [
      { label: 'NEET Physics Course', note: 'NEET 2027', to: '/academic-offerings/neet-physics-course' },
      { label: 'Fundamental Physics', to: '/academic-offerings/fundamental-physics' },
      { label: 'NEET Test Series', to: '/academic-offerings/neet-test-series' },
      { label: 'Premium Offline Classes', to: '/academic-offerings/premium-offline-classes' },
      { label: 'Physics Notes', to: '/academic-offerings/physics-notes' },
      { label: 'Compare all offerings', to: '/academic-offerings' },
    ],
  },
  {
    label: 'Physics Universe',
    to: '/physics-universe',
    children: [
      { label: 'Physics Glossary', to: '/physics-universe/glossary' },
      { label: 'Concepts with Examples', to: '/physics-universe/concepts' },
      { label: 'Faster Calculations', to: '/physics-universe/faster-calculations' },
      { label: 'Question of the Day', to: '/physics-universe/question-of-the-day' },
      { label: 'Physics Challenges', to: '/physics-universe/challenges' },
      { label: 'Blogs & Insights', to: '/physics-universe/blogs' },
      { label: 'Browse everything', to: '/physics-universe' },
    ],
  },
  {
    label: 'Ask Agarwal Sir',
    to: '/ask-agarwal-sir',
    children: [
      { label: 'Submit a question', to: '/ask-agarwal-sir/submit' },
      { label: 'Browse answers', to: '/ask-agarwal-sir/answers' },
      { label: 'Featured questions', to: '/ask-agarwal-sir/featured' },
    ],
  },
]

export const footerNav = [
  {
    title: 'About PhyQNorth',
    links: [
      ['About PhyQNorth', '/about'],
      ['Meet Agarwal Sir', '/about/agarwal-sir'],
      ['Academic Philosophy', '/about/academic-philosophy'],
      ['Parent Corner', '/parent-corner'],
      ['Contact Us', '/contact'],
    ],
  },
  {
    title: 'Academic Offerings',
    links: [
      ['NEET Physics Course', '/academic-offerings/neet-physics-course'],
      ['Fundamental Physics', '/academic-offerings/fundamental-physics'],
      ['NEET Test Series', '/academic-offerings/neet-test-series'],
      ['Premium Offline Classes', '/academic-offerings/premium-offline-classes'],
      ['Physics Notes', '/academic-offerings/physics-notes'],
    ],
  },
  {
    title: 'Physics Universe',
    links: [
      ['Physics Glossary', '/physics-universe/glossary'],
      ['Concepts with Examples', '/physics-universe/concepts'],
      ['Faster Calculations', '/physics-universe/faster-calculations'],
      ['Question of the Day', '/physics-universe/question-of-the-day'],
      ['Physics Challenges', '/physics-universe/challenges'],
      ['Blogs & Insights', '/physics-universe/blogs'],
    ],
  },
  {
    title: 'Student Services',
    links: [
      ['Student Login', '/login'],
      ['Enrol Now', '/enrol'],
      ['Ask Agarwal Sir', '/ask-agarwal-sir'],
      ['Student Support', '/student/support'],
      ['FAQs', '/faq'],
    ],
  },
]

export const legalNav = [
  ['Privacy Policy', '/privacy-policy'],
  ['Terms & Conditions', '/terms-and-conditions'],
  ['Cancellation & Refund Policy', '/refund-policy'],
  ['Shipping & Delivery Policy', '/shipping-policy'],
  ['Disclaimer', '/disclaimer'],
  ['Sitemap', '/sitemap'],
]
