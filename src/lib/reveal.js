import { useEffect } from 'react'

const targets = '.reveal, .band, .offer-rows > li, .res-list > li, .type-grid > li, .fig:not(.fig-hero)'

/**
 * Fades blocks in once, the first time they scroll into view. Anything already on screen when
 * the page opens is left alone, and nothing happens for people who ask for reduced motion.
 */
export function useReveal(root) {
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver((entries) => {
      let n = 0
      for (const e of entries) {
        if (!e.isIntersecting) continue
        e.target.style.setProperty('--delay', `${Math.min(n++, 6) * 70}ms`)
        e.target.classList.replace('below', 'shown')
        io.unobserve(e.target)
      }
    }, { rootMargin: '0px 0px -8% 0px' })
    const seen = new WeakSet()
    const scan = () => {
      for (const el of root.current?.querySelectorAll(targets) ?? []) {
        if (seen.has(el)) continue
        seen.add(el)
        if (el.getBoundingClientRect().top < innerHeight) continue
        el.classList.add('below')
        io.observe(el)
      }
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(root.current, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [root])
}
