/*
 * Placeholder pictures for courses, notes and tests: simple Physics diagrams in the brand colours, chosen
 * from the chapter or the title. They are decoration, so screen readers skip them.
 */
const Head = ({ x, y, turn = 0 }) => <path className="cv-fill" d="M0 0 L-12 -5 L-12 5 Z" transform={`translate(${x} ${y}) rotate(${turn})`} />

const art = {
  // Equal steps across, so the height follows a parabola.
  projectile: <>
    <path className="cv-soft" d="M40 144H284" />
    <path className="cv-dash" d="M52 144Q160 -28 268 144" />
    <path className="cv-main" d="M52 144L74 109" /><Head x={77} y={104} turn={-58} />
    {[[106, 79.5], [160, 58], [214, 79.5]].map(([x, y], i) => <circle key={x} className={i === 1 ? 'cv-ball' : 'cv-ghost'} cx={x} cy={y} r="8" />)}
  </>,
  circle: <>
    <circle className="cv-soft" cx="160" cy="92" r="58" />
    <circle className="cv-dot" cx="160" cy="92" r="4" />
    <path className="cv-main" d="M201 51L176 76" /><Head x={172} y={80} turn={135} />
    <path className="cv-accent" d="M201 51L232 82" /><g className="cv-on-accent"><Head x={236} y={86} turn={45} /></g>
    <circle className="cv-ball" cx="201" cy="51" r="10" />
  </>,
  pendulum: <>
    <path className="cv-soft" d="M112 34H208" />
    <path className="cv-dash" d="M106 127A107.5 107.5 0 0 0 214 127" />
    <path className="cv-dash" d="M160 34V144" />
    <path className="cv-main" d="M160 34L214 127" />
    <circle className="cv-ball" cx="214" cy="127" r="12" />
  </>,
  // The block rests on the slope; the arrows are its weight and the normal reaction.
  forces: <>
    <path className="cv-soft" d="M64 146H262L64 60Z" />
    <g transform="translate(148 96.5) rotate(23.5)"><rect className="cv-block" x="-22" y="-32" width="44" height="32" rx="3" /><path className="cv-accent" d="M0 -32V-60" /><g className="cv-on-accent"><Head x={0} y={-66} turn={-90} /></g></g>
    <path className="cv-main" d="M154 82V132" /><Head x={154} y={140} turn={90} />
  </>,
  energy: <>
    <path className="cv-soft" d="M66 30V146H266" />
    <path className="cv-main" d="M66 146Q156 146 246 38" />
    <path className="cv-dash" d="M170 146V110H66" />
    <circle className="cv-ball" cx="170" cy="110" r="8" />
  </>,
  fall: <>
    <path className="cv-soft" d="M100 152H220" />
    {[28, 40, 76, 136].map((y, i) => <circle key={y} className={i === 3 ? 'cv-ball' : 'cv-ghost'} cx="160" cy={y} r="9" />)}
    <path className="cv-main" d="M196 40V88" /><Head x={196} y={96} turn={90} />
  </>,
  circuit: <>
    <path className="cv-soft" d="M118 44H86V138H152M168 138H234V44H202" />
    <path className="cv-main" d="M118 44l7 -13l14 26l14 -26l14 26l14 -26l14 26l7 -13" />
    <path className="cv-main" d="M152 120V156M168 128V148" />
    <circle className="cv-ball" cx="86" cy="92" r="8" />
  </>,
  capacitor: <>
    <path className="cv-main" d="M128 42V138M192 42V138" />
    <path className="cv-soft" d="M56 90H128M192 90H264" />
    {[58, 90, 122].map((y) => <g key={y} className="cv-on-accent"><path className="cv-accent" d={`M138 ${y}H174`} /><Head x={182} y={y} /></g>)}
  </>,
  // Rays that arrive parallel to the axis meet at the focus.
  lens: <>
    <path className="cv-dash" d="M36 90H284" />
    <path className="cv-glass" d="M150 28Q176 90 150 152Q124 90 150 28Z" />
    {[56, 124].map((y) => <path key={y} className="cv-main" d={`M44 ${y}H150L276 ${y === 56 ? 107 : 73}`} />)}
    <circle className="cv-ball" cx="234" cy="90" r="7" />
  </>,
  paper: <>
    <rect className="cv-sheet" x="104" y="22" width="112" height="136" rx="6" />
    {[48, 76, 104, 132].map((y, row) => <g key={y}>{[0, 1, 2, 3].map((k) => <circle key={k} className={k === [1, 3, 0, 2][row] ? 'cv-ball' : 'cv-ring'} cx={128 + k * 21} cy={y} r="7" />)}</g>)}
  </>,
  board: <>
    <rect className="cv-sheet" x="66" y="26" width="188" height="108" rx="6" />
    <path className="cv-soft" d="M112 154L122 134M208 154L198 134" />
    <path className="cv-dash" d="M92 114Q132 24 172 114" />
    <path className="cv-main" d="M194 58H232M194 78H222M194 98H232" />
    <circle className="cv-ball" cx="132" cy="69" r="7" />
  </>,
}

const rules = [
  [/mock test/i, 'paper'],
  [/project|motion in a plane|motion-in-a-plane|range|vector/i, 'projectile'], [/circular|centripetal|angular|radius/i, 'circle'], [/pendulum|oscillation|time.period/i, 'pendulum'],
  [/energy|work|power/i, 'energy'], [/capacit|electrostatic/i, 'capacitor'], [/resist|current|circuit/i, 'circuit'], [/optic|refract|lens|light/i, 'lens'],
  [/fall|height|straight.line|velocity/i, 'fall'], [/force|friction|newton|reaction|law|lift|body/i, 'forces'],
]
const byOffering = { 'neet-physics-course': 'circle', 'fundamental-physics': 'projectile', 'premium-offline-classes': 'board', 'neet-test-series': 'paper', 'digital-notes': 'pendulum', 'printed-notes': 'energy' }
const tones = { circle: 'navy', projectile: 'sky', pendulum: 'mint', forces: 'sky', energy: 'sand', fall: 'mint', circuit: 'navy', capacitor: 'sand', lens: 'sky', paper: 'sand', board: 'navy' }

/** `about` is any text that says what the item covers. `offering` is used when the text gives no hint. */
export default function Cover({ about = '', offering, tone }) {
  const name = rules.find(([r]) => r.test(about))?.[1] ?? byOffering[offering] ?? 'circle'
  return <span className={`cover cover-${tone ?? tones[name]}`} aria-hidden="true"><svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">{art[name]}</svg></span>
}
