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

  // The complete original logo with its tagline, from the brand guidelines file, scaled down in proportion.
  // Never crop, recolour or redraw it.
  logo: { src: '/logo.webp', width: 688, height: 208 },

  // Put the approved photo in public/ and set e.g. '/agarwal-sir.jpg'.
  founderPhoto: null,

  questionLimits: { registered: 3 }, // open questions at a time; the client has to confirm the number
  attachment: { maxBytes: 5 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'application/pdf'] },
}

// Main menu, in the order set by the approved sitemap. Only the offerings open a menu.
export const mainNav = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  {
    label: 'Academic Offerings',
    to: '/offerings',
    children: [
      ['NEET Physics Course 2027', '/offerings/neet-physics'],
      ['Fundamental Physics', '/offerings/fundamental'],
      ['NEET Test Series', '/offerings/test-series'],
      ['Premium Offline Classes', '/offerings/offline-classes'],
      ['Physics Notes', '/offerings/physics-notes'],
      ['View all', '/offerings'],
    ],
  },
  { label: 'Physics Universe', to: '/physics-universe' },
  { label: 'Ask Agarwal Sir', to: '/ask-agarwal-sir' },
]

export const footerNav = [
  ['About', [['About PhyQNorth', '/about'], ['Meet Agarwal Sir', '/about/agarwal-sir'], ['Academic Philosophy', '/about/philosophy'], ['Parent Corner', '/parent-corner']]],
  ['Academic Offerings', mainNav[2].children.slice(0, 5)],
  ['Physics Universe', [['Physics Glossary', '/physics-universe/glossary'], ['Concepts with Examples', '/physics-universe/concepts'], ['Faster Calculations', '/physics-universe/faster-calculations'], ['Question of the Day', '/physics-universe/question-of-the-day'], ['Physics Challenges', '/physics-universe/challenges'], ['Blogs & Insights', '/physics-universe/blogs']]],
  ['Student Services', [['Student Login', '/login'], ['Enrol Now', '/enrol'], ['Student Support', '/student/support'], ['Contact Us', '/contact'], ['FAQs', '/faq']]],
]

export const legalNav = [
  ['Privacy Policy', '/privacy-policy'],
  ['Terms & Conditions', '/terms-and-conditions'],
  ['Cancellation & Refund Policy', '/refund-policy'],
  ['Shipping & Delivery Policy', '/shipping-policy'],
  ['Disclaimer', '/disclaimer'],
  ['Sitemap', '/sitemap'],
]
