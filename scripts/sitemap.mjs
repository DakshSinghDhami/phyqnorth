// Writes public/sitemap.xml and public/robots.txt from the site's own data. Runs before every build.
import { writeFileSync } from 'node:fs'
import { site, mainNav } from '../src/data/site.js'
import { answers, chapters, resources, topics, types } from '../src/data/resources.js'
import { offerings } from '../src/data/catalogue.js'

const paths = new Set([
  ...mainNav.map((i) => i.to),
  '/about/agarwal-sir', '/about/philosophy', '/offerings/physics-notes', '/ask-agarwal-sir/answers', '/ask-agarwal-sir/featured',
  ...types.map((t) => `/physics-universe/${t.id}`),
  ...offerings.map((o) => o.path),
  ...['class-11', 'class-12', 'neet'].map((l) => `/physics-universe/${l}`),
  ...chapters.map((c) => `/physics-universe/chapters/${c.slug}`),
  ...topics.map((t) => `/physics-universe/topics/${t.slug}`),
  ...resources.map((r) => r.path),
  ...answers.map((a) => `/ask-agarwal-sir/answers/${a.slug}`),
  '/parent-corner', '/contact', '/faq', '/sitemap',
  // Draft policies stay out until they are approved.
  ...(site.preview ? [] : ['/privacy-policy', '/terms-and-conditions', '/refund-policy', '/shipping-policy', '/disclaimer']),
])
const out = (name, text) => writeFileSync(new URL(`../public/${name}`, import.meta.url), text)
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...paths].map((p) => `  <url><loc>${site.url}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
out('robots.txt', site.preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`)
console.log(`sitemap.xml: ${paths.size} pages`)
