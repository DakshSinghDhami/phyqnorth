/*
 * The 12 purchasable variants from the Functional Requirements Document, page 12.
 * Prices are base rupees before 18% GST. `ready: false` means the client has not yet
 * confirmed batches, deliverables and fulfilment for that offering.
 */
export const GST_RATE = 18

export const offerings = [
  {
    id: 'neet-physics-course',
    name: 'NEET Physics Course',
    short: 'Live online preparation for NEET 2027.',
    path: '/offerings/neet-physics',
    title: 'Live online NEET Physics preparation',
    forWhom: 'For NEET 2027 aspirants who want guided preparation and practice applying concepts to questions.',
    use: 'The planned March and April 2027 programme focuses on recognising principles, choosing efficient methods and revising Physics for the examination.',
    before: 'Check the batch schedule, syllabus coverage, session duration, language and access terms before enrolling.',
    pick: 'You want guided preparation',
    format: 'Live online',
    when: 'Planned for March and April 2027',
    pending: ['Batch dates and timings', 'Syllabus coverage', 'Session length and language', 'Access terms'],
    description: 'Live online NEET Physics preparation. Explore suitability, pricing and purchase information.',
    figure: 'orbit',
    ready: false,
    flagship: true,
    variants: [{ sku: 'NPC', label: 'Full course', price: 4999 }],
  },
  {
    id: 'fundamental-physics',
    name: 'Fundamental Physics',
    short: 'Chapterwise foundations for Class XI and XII.',
    path: '/offerings/fundamental',
    title: 'Build a stronger Physics foundation',
    forWhom: 'For Class XI and XII students and NEET aspirants who need to revisit core concepts.',
    use: 'Work chapter by chapter through the principles and mathematical relationships that underpin Physics. Connect definitions with diagrams and numerical applications.',
    before: 'Choose your class or both. Check the confirmed chapter list, delivery format and access period.',
    pick: 'Your basics are weak',
    format: 'Chapter by chapter',
    when: 'Class XI, Class XII or both',
    pending: ['Chapter list', 'Delivery format', 'Access period'],
    description: 'Build a stronger Physics foundation. Explore suitability, pricing and purchase information.',
    figure: 'incline',
    ready: false,
    variants: [
      { sku: 'FP11', label: 'Class XI', price: 1299 },
      { sku: 'FP12', label: 'Class XII', price: 1299 },
      { sku: 'FP112', label: 'Both classes', price: 2499 },
    ],
  },
  {
    id: 'neet-test-series',
    name: 'NEET Test Series',
    short: 'Timed examination practice in Physics.',
    path: '/offerings/test-series',
    title: 'Practise NEET Physics under examination conditions',
    forWhom: 'For NEET aspirants who want to identify gaps and improve their approach to timed questions.',
    use: 'Use each test to distinguish conceptual errors from calculation errors and time management problems. Review the reasoning behind incorrect answers before attempting another test.',
    before: 'Check the published test calendar, question format, scoring and solution availability.',
    pick: 'You know the chapters and need examination practice',
    format: 'Tests',
    when: 'One series, not split by class',
    pending: ['Test calendar', 'Question format and scoring', 'Solution availability'],
    description: 'Practise NEET Physics under examination conditions. Explore suitability, pricing and purchase information.',
    figure: 'ratio',
    ready: false,
    variants: [{ sku: 'NTS', label: 'Full series', price: 1999 }],
  },
  {
    id: 'premium-offline-classes',
    name: 'Premium Offline Classes',
    short: 'In person NEET Physics learning.',
    path: '/offerings/offline-classes',
    title: 'In person Physics preparation for NEET',
    forWhom: 'For NEET aspirants seeking classroom based learning.',
    use: 'Explore scheduled classroom sessions focused on Physics concepts and problem solving. Confirm that the location and timing suit your preparation before booking.',
    before: 'Batch venue, dates, seat availability, duration and cancellation conditions must be published before payment.',
    beforePublic: 'Check the batch venue, dates, seat availability, duration and cancellation conditions before booking.',
    pick: 'You learn best in a classroom',
    format: 'In person',
    when: 'Venue and dates to be announced',
    pending: ['Venue', 'Dates and duration', 'Seat availability', 'Cancellation conditions'],
    description: 'In person Physics preparation for NEET. Explore suitability, pricing and purchase information.',
    figure: 'lift',
    ready: false,
    variants: [{ sku: 'POC', label: 'Classroom batch', price: 9999 }],
  },
  {
    id: 'digital-notes',
    name: 'Digital Physics Notes',
    short: 'Notes for study and revision on a device.',
    path: '/offerings/physics-notes/digital',
    title: 'Physics notes for digital study and revision',
    forWhom: 'For students who prefer studying on a compatible device.',
    use: 'Use organised explanations, equations, illustrations and worked examples to revisit topics. Study a concept, close the notes and try explaining it in your own words.',
    before: 'Check sample pages, access duration, device compatibility and download permissions before purchasing.',
    pick: 'You want a reference on your device',
    format: 'Digital',
    when: 'Class XI, Class XII or both',
    pending: ['Sample pages', 'Access duration', 'Compatible devices', 'Download permissions'],
    description: 'Physics notes for digital study and revision. Explore suitability, pricing and purchase information.',
    figure: 'wire',
    notes: true,
    ready: false,
    variants: [
      { sku: 'DN11', label: 'Class XI', price: 999 },
      { sku: 'DN12', label: 'Class XII', price: 999 },
      // One rupee above the two classes bought separately. The client's documents keep it as approved.
      { sku: 'DN112', label: 'Both classes', price: 1999 },
    ],
  },
  {
    id: 'printed-notes',
    name: 'Printed Physics Notes',
    short: 'Notes on paper, delivered by courier.',
    path: '/offerings/physics-notes/printed',
    title: 'Printed Physics notes for focused revision',
    forWhom: 'For students who prefer studying from paper and annotating their learning material.',
    use: 'Keep a physical reference beside your practice notebook. Revisit definitions and derivations, mark difficult topics and use the examples to guide independent practice.',
    before: 'Courier charges are additional where applicable. Check delivery availability, edition and dispatch estimate before payment.',
    pick: 'You prefer paper',
    format: 'Printed',
    when: 'Courier charges are extra',
    pending: ['Edition and sample pages', 'Courier charges', 'Delivery areas and dispatch time'],
    description: 'Printed Physics notes for focused revision. Explore suitability, pricing and purchase information.',
    figure: 'fall',
    notes: true,
    printed: true,
    ready: false,
    variants: [
      { sku: 'PN11', label: 'Class XI', price: 3999 },
      { sku: 'PN12', label: 'Class XII', price: 3999 },
      { sku: 'PN112', label: 'Both classes', price: 6999 },
    ],
  },
]

const bySku = new Map(offerings.flatMap((o) => o.variants.map((v) => [v.sku, { ...v, offering: o }])))
export const getVariant = (sku) => bySku.get(sku)
export const getOffering = (id) => offerings.find((o) => o.id === id)

// Money is added up in paise so that GST never picks up floating point errors.
export function totals(skus) {
  const lines = skus.map(getVariant).filter(Boolean).map((v) => {
    const base = v.price * 100
    const gst = v.price * GST_RATE
    return { sku: v.sku, name: v.offering.name, label: v.label, printed: !!v.offering.printed, base, gst, total: base + gst }
  })
  const sum = (key) => lines.reduce((n, l) => n + l[key], 0)
  return { lines, base: sum('base'), gst: sum('gst'), total: sum('total'), printed: lines.some((l) => l.printed) }
}

export const rupees = (n) => '₹' + n.toLocaleString('en-IN')
export const paise = (n) =>
  '₹' + (n / 100).toLocaleString('en-IN', { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 })
export const withGst = (price) => paise(price * (100 + GST_RATE))
export const priceRange = (o) => {
  const low = Math.min(...o.variants.map((v) => v.price))
  return o.variants.length > 1 ? `from ${rupees(low)}` : rupees(low)
}

/** What visitors see as five offerings: the two notes formats share one card and one page. */
export const offeringCards = [
  ...offerings.filter((o) => !o.notes),
  { id: 'physics-notes', name: 'Physics Notes', short: 'Digital or printed notes for Class XI and XII.', path: '/offerings/physics-notes', variants: offerings.filter((o) => o.notes).flatMap((o) => o.variants) },
]
