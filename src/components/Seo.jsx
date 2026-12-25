import { useLocation } from 'react-router-dom'
import { site } from '../data/site.js'

/** React lifts these tags into <head>. Pages without `index` allowed are account and checkout screens. */
export default function Seo({ title, description, noindex, schema }) {
  const { pathname } = useLocation()
  const url = site.url + (pathname === '/' ? '/' : pathname.replace(/\/$/, ''))
  const full = title.includes('PhyQNorth') ? title : `${title} | PhyQNorth`
  return (
    <>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      {noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />}
    </>
  )
}
