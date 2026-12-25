import { useEffect, useRef, useState } from 'react'
import { Rich } from '../lib/math.jsx'

const steps = [
  ['Identify the principle', 'Read the question, identify the system and decide which law applies.', String.raw`Moving in a circle, so $a = \frac{v^2}{r}$`],
  ['Draw the situation', 'Mark directions for vectors before writing equations.', '$v$ along the path, $a$ towards the centre'],
  ['Simplify with care', 'If a quantity doubles, ask whether the answer doubles, halves or changes by a square.', String.raw`The speed is squared, so $2^2 = 4$ times`],
  ['Check before moving on', 'Check units, signs and whether the answer is physically reasonable.', String.raw`$(\text{m/s})^2 \div \text{m} = \text{m/s}^2$, an acceleration`],
]

const Vec = ({ on, tone, dx = 0, dy = 0, label, lx, ly }) => {
  const x = 300 + dx, y = 110 + dy, s = 9
  const head = dx ? `${x + 14},${y} ${x},${y - s} ${x},${y + s}` : `${x},${y + 14} ${x - s},${y} ${x + s},${y}`
  return (
    <g className={`vec vec-${tone} grow ${on ? 'on' : ''}`}>
      <line x1="300" y1="110" x2={x} y2={y} /><polygon points={head} /><text x={x + lx} y={y + ly}>{label}</text>
    </g>
  )
}

/** One problem solved in four steps. It plays through once when it comes into view; the steps are also buttons. */
export default function Story({ wide }) {
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setPlaying(true)
      io.disconnect()
    }, { threshold: 0.5 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || at === steps.length - 1) return
    const t = setTimeout(() => setAt(at + 1), 1500)
    return () => clearTimeout(t)
  }, [playing, at])

  return (
    <div className={wide ? 'story story-wide' : 'story'} ref={ref}>
      <div className="stage">
        <svg viewBox="70 80 460 260" role="img" aria-label="A car on a circular bend. Its velocity points along the path and its acceleration points to the centre. When the speed doubles, the acceleration becomes four times as large.">
          <path d="M90 320A210 210 0 0 1 510 320" className="road" />
          <circle cx="300" cy="320" r="5" className="dot" />
          <line x1="300" y1="110" x2="300" y2="320" className="guide" />
          <text x="312" y="325" className="lab">centre</text>
          <Vec on={at === 1} tone="v" dx={70} label="v" lx={24} ly={7} />
          <Vec on={at === 1} tone="f" dy={36} label="a" lx={16} ly={12} />
          <Vec on={at >= 2} tone="v" dx={140} label="2v" lx={24} ly={7} />
          <Vec on={at >= 2} tone="f" dy={144} label="4a" lx={16} ly={6} />
          <circle cx="300" cy="110" r="17" className="bob" />
        </svg>
        <div className="stage-lines">
          {steps.map(([k, , line], i) => <p key={k} className={i === at ? 'on' : ''} aria-hidden={i !== at}><Rich>{line}</Rich></p>)}
        </div>
      </div>
      <ol className="story-steps">
        {steps.map(([title, text], i) => (
          <li key={title}>
            <button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => { setPlaying(false); setAt(i) }}>
              <span className="step-title">{title}</span><span>{text}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
