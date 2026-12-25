import temml from 'temml'
import { Fragment, memo } from 'react'

/** Equations are MathML, so screen readers can read them and they scale with the text. */
export const Tex = memo(function Tex({ children, block }) {
  const html = temml.renderToString(children, { displayMode: !!block, throwOnError: false })
  return <span className={block ? 'eq' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
})

/** Plain text with $TeX$ and **bold**. */
export function Rich({ children }) {
  return children.split(/(\$[^$]+\$|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith('$')) return <Tex key={i}>{part.slice(1, -1)}</Tex>
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    return <Fragment key={i}>{part}</Fragment>
  })
}
