/*
 * Working diagrams. Arrow lengths are drawn to scale and every number on screen is calculated
 * from the sliders. Green is always velocity, red is always a force or an acceleration.
 */
import { useEffect, useId, useRef, useState } from 'react'

const G = 10
const fix = (n, d = 2) => String(Number(n.toFixed(d))).replace('-', '−')

function Arrow({ tone, label, lx = 0, ly = 0, dashed, ...ends }) {
  const [x1, y1, x2, y2] = [ends.x1, ends.y1, ends.x2, ends.y2].map(Number)
  const len = Math.hypot(x2 - x1, y2 - y1)
  if (len < 1) return null
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len
  const h = Math.min(13, len * 0.6)
  const bx = x2 - ux * h, by = y2 - uy * h
  return (
    <g className={`vec vec-${tone}`}>
      <line x1={x1} y1={y1} x2={bx} y2={by} strokeDasharray={dashed ? '6 5' : undefined} />
      <polygon points={`${x2},${y2} ${bx - uy * h * 0.48},${by + ux * h * 0.48} ${bx + uy * h * 0.48},${by - ux * h * 0.48}`} />
      {label && <text x={x2 + ux * 15 + lx} y={y2 + uy * 15 + 6 + ly} textAnchor="middle">{label}</text>}
    </g>
  )
}

function Slider({ label, unit, value, onChange, ...rest }) {
  const id = useId()
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{fix(value)} {unit}</output>
      <input id={id} type="range" value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={`${fix(value)} ${unit}`} {...rest} />
    </div>
  )
}

const Frame = ({ children, controls, readout, className = '' }) => (
  <figure className={`fig ${className}`}>
    {children}
    <figcaption>
      <p className="fig-readout" aria-live="polite">{readout}</p>
      {controls && <div className="fig-controls">{controls}</div>}
    </figcaption>
  </figure>
)

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Calls `step(seconds)` on every frame while the figure is on screen and playing. */
function useClock(ref, playing, step) {
  const fn = useRef(step)
  useEffect(() => { fn.current = step })
  useEffect(() => {
    if (!playing || !ref.current) return
    let raf = 0, last = 0
    const tick = (t) => {
      if (last) fn.current(Math.min(0.05, (t - last) / 1000))
      last = t
      raf = requestAnimationFrame(tick)
    }
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      last = 0
      if (e.isIntersecting) raf = requestAnimationFrame(tick)
    })
    seen.observe(ref.current)
    return () => { seen.disconnect(); cancelAnimationFrame(raf) }
  }, [playing, ref])
}

const PlayButton = ({ playing, onClick }) => (
  <button type="button" className="play" onClick={onClick} aria-label={playing ? 'Pause the motion' : 'Play the motion'}>
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      {playing ? <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" fill="currentColor" /> : <path d="M4 2.2 13.5 8 4 13.8z" fill="currentColor" />}
    </svg>
  </button>
)

/** Uniform circular motion on a compass dial. */
export function Orbit({ hero }) {
  const [v, setV] = useState(10)
  const [r, setR] = useState(20)
  const [playing, setPlaying] = useState(() => !still())
  const [angle, setAngle] = useState(-0.7)
  const ref = useRef(null)
  const a = (v * v) / r
  useClock(ref, playing, (dt) => setAngle((x) => (x + (v / r) * dt) % (2 * Math.PI)))

  const R = 70 + 3 * r
  const c = Math.cos(angle), s = Math.sin(angle)
  const x = R * c, y = R * s
  return (
    <Frame className={hero ? 'fig-hero' : ''}
      readout={<>a = v²/r = {fix(v)}² ÷ {fix(r)} = <b>{fix(a)} m/s²</b></>}
      controls={<>
        <Slider label="Speed" unit="m/s" min="4" max="14" step="1" value={v} onChange={setV} />
        <Slider label="Radius" unit="m" min="15" max="40" step="5" value={r} onChange={setR} />
        <PlayButton playing={playing} onClick={() => setPlaying(!playing)} />
      </>}>
      <svg ref={ref} viewBox="-262 -262 524 524" role="img" aria-label={`An object moves around a circle of radius ${r} metres at ${v} metres per second. Its velocity points along the path and its acceleration of ${fix(a)} metres per second squared points to the centre.`}>
        <g className="dial">
          {Array.from({ length: 72 }, (_, i) => {
            const t = (i * 5 * Math.PI) / 180, long = i % 18 === 0, mid = i % 6 === 0
            const inner = long ? 226 : mid ? 233 : 239
            return <line key={i} style={{ '--i': i }} className={long ? 'long' : ''} x1={inner * Math.sin(t)} y1={-inner * Math.cos(t)} x2={246 * Math.sin(t)} y2={-246 * Math.cos(t)} />
          })}
          <path d="M0 -258 8 -243 -8 -243z" className="north" />
        </g>
        <circle r={R} className="path" />
        <line x1="0" y1="0" x2={x} y2={y} className="guide" />
        <circle r="4" className="dot" />
        <Arrow x1={x} y1={y} x2={x - s * v * 6} y2={y + c * v * 6} tone="v" label="v" />
        <Arrow x1={x} y1={y} x2={x - c * a * 8} y2={y - s * a * 8} tone="f" label={a > 1.6 ? 'a' : ''} lx={-s * 14} ly={c * 14} />
        <circle cx={x} cy={y} r="13" className="bob" />
      </svg>
    </Frame>
  )
}

/** Normal reaction on an incline. */
function Incline() {
  const [deg, setDeg] = useState(30)
  const t = (deg * Math.PI) / 180
  const N = 20 * Math.cos(t)
  const ox = 70, oy = 300, L = 330
  const cx = ox + Math.cos(t) * L * 0.52 - Math.sin(t) * 28
  const cy = oy - Math.sin(t) * L * 0.52 - Math.cos(t) * 28
  return (
    <Frame readout={<>N = mg cos θ = 20 × cos {deg}° = <b>{fix(N, 1)} N</b></>}
      controls={<Slider label="Angle of the incline" unit="°" min="0" max="60" step="5" value={deg} onChange={setDeg} />}>
      <svg viewBox="0 0 480 400" role="img" aria-label={`A 2 kilogram block on a ${deg} degree incline. Its weight is 20 newtons and the normal reaction is ${fix(N, 1)} newtons.`}>
        <path d={`M${ox} ${oy}H${ox + Math.cos(t) * L}V${oy - Math.sin(t) * L}Z`} className="solid" />
        <line x1={ox - 30} y1={oy} x2="450" y2={oy} className="path" />
        <g transform={`translate(${cx} ${cy}) rotate(${-deg})`}><rect x="-36" y="-28" width="72" height="56" className="block" /></g>
        <Arrow x1={cx} y1={cy} x2={cx} y2={cy + 110} tone="f" label="mg" lx={26} ly={-38} />
        <Arrow x1={cx} y1={cy} x2={cx - Math.sin(t) * N * 5.5} y2={cy - Math.cos(t) * N * 5.5} tone="b" label="N" />
        {deg > 0 && <text x={ox + 62} y={oy - 9} className="lab">θ</text>}
      </svg>
    </Frame>
  )
}

/** Squares whose sides are the speeds, so their areas are the kinetic energies. */
function Ratio() {
  const [u, setU] = useState(4)
  const [w, setW] = useState(6)
  const k = 20, a = u * k, b = w * k
  return (
    <Frame readout={<>K₂/K₁ = ({w}/{u})² = <b>{fix((w / u) ** 2)}</b></>}
      controls={<>
        <Slider label="First speed" unit="m/s" min="2" max="10" step="1" value={u} onChange={setU} />
        <Slider label="Second speed" unit="m/s" min="2" max="10" step="1" value={w} onChange={setW} />
      </>}>
      <svg viewBox="0 0 480 300" role="img" aria-label={`Two squares with sides ${u} and ${w}. The area of the second is ${fix((w / u) ** 2)} times the first, and so is the kinetic energy.`}>
        <rect x={130 - a / 2} y={250 - a} width={a} height={a} className="solid" />
        <rect x={350 - b / 2} y={250 - b} width={b} height={b} className="block" />
        <line x1="20" x2="460" y1="250" y2="250" className="path" />
        <text x="130" y="280" className="lab" textAnchor="middle">side = {u} m/s</text>
        <text x="350" y="280" className="lab" textAnchor="middle">side = {w} m/s</text>
      </svg>
    </Frame>
  )
}

/** Stretching a wire at constant volume. */
function Wire() {
  const [n, setN] = useState(2)
  const L = 130, th = 44
  return (
    <Frame readout={<>R′ = n²R = {fix(n)}² × R = <b>{fix(n * n)} R</b></>}
      controls={<Slider label="New length ÷ old length" unit="times" min="1" max="3" step="0.5" value={n} onChange={setN} />}>
      <svg viewBox="0 0 480 230" role="img" aria-label={`A wire stretched to ${n} times its length has ${fix(1 / n)} of its area and ${fix(n * n)} times its resistance.`}>
        <text x="45" y="32" className="lab">Before: length L, area A</text>
        <rect x="45" y={70 - th / 2} width={L} height={th} rx="3" className="solid" />
        <text x="45" y="136" className="lab">After: length {fix(n)} L, area {n === 1 ? 'A' : `A ÷ ${fix(n)}`}</text>
        <rect x="45" y={176 - th / Math.sqrt(n) / 2} width={L * n} height={th / Math.sqrt(n)} rx="3" className="block" />
      </svg>
    </Frame>
  )
}

/** One metre pendulum in a lift, swinging with its real period. */
function Lift() {
  const [a, setA] = useState(4)
  const [playing, setPlaying] = useState(() => !still())
  const [phase, setPhase] = useState(0)
  const ref = useRef(null)
  const g = G + a
  const T = 2 * Math.PI * Math.sqrt(1 / g)
  useClock(ref, playing, (dt) => setPhase((p) => (p + (2 * Math.PI * dt) / T) % (2 * Math.PI)))
  const t = 0.24 * Math.cos(phase)
  const bx = 200 + 170 * Math.sin(t), by = 62 + 170 * Math.cos(t)
  return (
    <Frame readout={<>g<sub>eff</sub> = 10 {a < 0 ? '−' : '+'} {Math.abs(a)} = {g} m/s², so T = <b>{fix(T)} s</b> for ℓ = 1 m</>}
      controls={<>
        <Slider label="Upward acceleration of the lift" unit="m/s²" min="-8" max="8" step="1" value={a} onChange={setA} />
        <PlayButton playing={playing} onClick={() => setPlaying(!playing)} />
      </>}>
      <svg ref={ref} viewBox="0 0 480 400" role="img" aria-label={`A pendulum in a lift with upward acceleration ${a}. The effective gravity is ${g} metres per second squared and the period is ${fix(T)} seconds.`}>
        <line x1="200" y1="0" x2="200" y2="40" className="path" />
        <rect x="90" y="40" width="220" height="330" rx="4" className="room" />
        <line x1="165" y1="62" x2="235" y2="62" className="path" />
        <line x1="200" y1="62" x2={bx} y2={by} className="string" />
        <Arrow x1={bx} y1={by} x2={bx} y2={by + 80} tone="f" label="mg" lx={-24} ly={-10} />
        {a !== 0 && <Arrow x1={bx + 16} y1={by} x2={bx + 16} y2={by + a * 8} tone="f" dashed label="ma" lx={16} />}
        <circle cx={bx} cy={by} r="14" className="bob" />
        {a !== 0 && <Arrow x1="375" y1={205 + a * 6} x2="375" y2={205 - a * 6} tone="b" label="a" />}
      </svg>
    </Frame>
  )
}

/** Pendulum hanging still in a car that accelerates forwards. */
function Car() {
  const [a, setA] = useState(7.5)
  const t = Math.atan(a / G)
  const px = 240, py = 78, len = 100
  const bx = px - Math.sin(t) * len, by = py + Math.cos(t) * len
  const g = Math.hypot(G, a)
  return (
    <Frame readout={<>g<sub>eff</sub> = √(10² + {fix(a)}²) = <b>{fix(g)} m/s²</b>, tilted {Math.round((t * 180) / Math.PI)}° from the vertical</>}
      controls={<Slider label="Acceleration of the vehicle" unit="m/s²" min="0" max="10" step="0.5" value={a} onChange={setA} />}>
      <svg viewBox="0 0 480 330" role="img" aria-label={`A pendulum in a vehicle accelerating at ${a} metres per second squared hangs ${Math.round((t * 180) / Math.PI)} degrees from the vertical.`}>
        <rect x="70" y="60" width="320" height="205" rx="12" className="room" />
        <circle cx="140" cy="272" r="24" className="wheel" /><circle cx="320" cy="272" r="24" className="wheel" />
        <line x1="20" x2="460" y1="297" y2="297" className="path" />
        <line x1={px} y1={py} x2={px} y2={py + len + 20} className="guide" />
        <line x1={px} y1={py} x2={bx} y2={by} className="string" />
        <Arrow x1={bx} y1={by} x2={bx} y2={by + 65} tone="f" label="mg" lx={24} ly={-14} />
        {a > 0 && <Arrow x1={bx} y1={by} x2={bx - a * 6.5} y2={by} tone="f" dashed label="ma" lx={-6} ly={-1} />}
        <circle cx={bx} cy={by} r="12" className="bob" />
        {a > 0 && <Arrow x1="300" y1="32" x2={300 + a * 11} y2="32" tone="b" label="a" />}
      </svg>
    </Frame>
  )
}

/** A 20 m drop, with the ball marked every half second. */
function Fall() {
  const [t, setT] = useState(2)
  const y = (s) => 30 + ((0.5 * G * s * s) / 20) * 300
  return (
    <Frame readout={<>After {fix(t)} s: fallen {fix(5 * t * t)} m, speed v = gt = <b>{fix(G * t)} m/s</b></>}
      controls={<Slider label="Time since release" unit="s" min="0" max="2" step="0.25" value={t} onChange={setT} />}>
      <svg viewBox="0 0 480 380" role="img" aria-label={`After ${t} seconds the ball has fallen ${fix(5 * t * t)} metres and moves at ${fix(G * t)} metres per second.`}>
        <line x1="60" x2="420" y1="346" y2="346" className="path" />
        {[0, 5, 10, 15, 20].map((d) => (
          <g key={d}><line x1="112" x2="124" y1={30 + d * 15} y2={30 + d * 15} className="path" /><text x="102" y={35 + d * 15} className="lab" textAnchor="end">{d} m</text></g>
        ))}
        <line x1="124" x2="124" y1="30" y2="330" className="path" />
        {[0, 0.5, 1, 1.5, 2].map((s) => s < t && <circle key={s} cx="240" cy={y(s)} r="12" className="ghost" />)}
        {t > 0 && <Arrow x1="272" y1={y(t) - t * 40} x2="272" y2={y(t)} tone="v" />}
        {t > 0 && <text x="292" y={y(t) - t * 20 + 5} className="lab lab-v">v</text>}
        <circle cx="240" cy={y(t)} r="13" className="bob" />
      </svg>
    </Frame>
  )
}

const figures = { orbit: Orbit, incline: Incline, ratio: Ratio, wire: Wire, lift: Lift, car: Car, fall: Fall }
export default function Figure({ id }) {
  const Fig = figures[id]
  return Fig ? <Fig /> : null
}
