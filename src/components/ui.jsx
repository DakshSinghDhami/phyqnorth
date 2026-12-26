import { useId, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api.js'
import { useStore } from '../lib/store.jsx'
import { Rich } from '../lib/math.jsx'
import { site } from '../data/site.js'
import { offeringCards, priceRange } from '../data/catalogue.js'
import { Atom, BookA, BookOpen, Bookmark, Calculator, CircleHelp, ClipboardCheck, GraduationCap, Lightbulb, Newspaper, Presentation, Target } from 'lucide-react'

export const Logo = () => <img className="logo" {...site.logo} alt="PhyQNorth. Master Physics. Crack NEET." />

export const Button = ({ to, kind = 'primary', children, ...rest }) =>
  to ? <Link className={`btn btn-${kind}`} to={to} {...rest}>{children}</Link> : <button type="button" className={`btn btn-${kind}`} {...rest}>{children}</button>

export const More = ({ to, children }) => (
  <Link className="more" to={to}>{children}</Link>
)

/** The one list style: a title, a line of text and, if useful, a price. */
export const Rows = ({ items }) => (
  <ul className="rows">
    {items.map((x) => (
      <li key={x.to}><Link to={x.to}><h3>{x.title}</h3>{x.text && <p>{x.text}</p>}<span className="end">{x.end}</span></Link></li>
    ))}
  </ul>
)

const icons = {
  'neet-physics-course': GraduationCap, 'fundamental-physics': Atom, 'neet-test-series': ClipboardCheck, 'premium-offline-classes': Presentation, 'physics-notes': BookOpen,
  glossary: BookA, concepts: Lightbulb, 'faster-calculations': Calculator, 'question-of-the-day': CircleHelp, challenges: Target, blogs: Newspaper,
}
const CardIcon = ({ id }) => { const I = icons[id]; return <I size={32} strokeWidth={1.75} aria-hidden="true" /> }

/** The five offerings: the flagship course first and larger, then the other four. */
export const OfferingCards = () => (
  <ul className="cards offers">
    {offeringCards.map((o) => (
      <li key={o.id} className={o.flagship ? 'flagship' : undefined}>
        <Link to={o.path}>
          <CardIcon id={o.id} />
          <div><h3>{o.flagship ? `${o.name} 2027` : o.name}</h3><p>{o.short}</p></div>
          <p className="price"><b>{priceRange(o)}</b> + 18% GST</p>
          {o.flagship && <span className="btn btn-gold">View course</span>}
        </Link>
      </li>
    ))}
  </ul>
)

/** One problem solved twice: the usual way, then the shorter valid way. */
export const Compare = ({ solutions, heading: H = 'h2' }) => (
  <div className="compare">
    {solutions.map((steps, i) => <section key={i}><H>{['Conventional solution', 'Efficient solution'][i]}</H><ol>{steps.map((s) => <li key={s}><Rich>{s}</Rich></li>)}</ol></section>)}
  </div>
)

/** Kinds of free resource. */
export const TypeCards = ({ items }) => (
  <ul className="cards types">
    {items.map((t) => <li key={t.id}><Link to={`/physics-universe/${t.id}`}><CardIcon id={t.id} /><div><h3>{t.label}</h3><p>{t.hint}</p></div></Link></li>)}
  </ul>
)

export const crumbSchema = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...trail].map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(to && { item: site.url + to }) })),
})

/** Page heading. `trail` lists the pages above this one. */
export function PageHead({ trail = [], title, lede, children }) {
  const above = trail.filter(([, to]) => to)
  return (
    <header className="page-head wrap">
      {above.length > 0 && <nav className="crumbs" aria-label="Breadcrumb"><ol>{[['Home', '/'], ...above].map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ol></nav>}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      {children}
    </header>
  )
}

export function Faq({ items }) {
  return (
    <div className="faq">
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  )
}

export function Notice({ tone = 'info', title, children, ...rest }) {
  return (
    <div className={`notice notice-${tone}`} {...rest}>
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  )
}

export const Empty = ({ children, action }) => (
  <div className="empty"><p>{children}</p>{action}</div>
)

/* ---------- Forms ---------- */

export function Field({ label, hint, error, as: As = 'input', children, optional, ...rest }) {
  const id = useId()
  const described = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined
  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label htmlFor={id}>{label}{optional && <span className="optional"> (optional)</span>}</label>
      {hint && <p className="hint" id={`${id}-h`}>{hint}</p>}
      <As id={id} aria-describedby={described} aria-invalid={error ? true : undefined} {...rest}>{children}</As>
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

export function Check({ label, error, ...rest }) {
  const id = useId()
  return (
    <div className={error ? 'check has-error' : 'check'}>
      <input type="checkbox" id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} {...rest} />
      <label htmlFor={id}>{label}</label>
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

export const rules = {
  required: (msg) => (v) => (String(v ?? '').trim() ? null : msg),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || '').trim()) ? null : 'Enter an email address, such as name@example.com.'),
  mobile: (v) => (/^[6-9]\d{9}$/.test((v || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')) ? null : 'Enter a 10 digit Indian mobile number.'),
  password: (v) => ((v || '').length >= 8 ? null : 'Use at least 8 characters.'),
  pin: (v) => (/^[1-9]\d{5}$/.test((v || '').trim()) ? null : 'Enter a 6 digit PIN code.'),
  ticked: (msg) => (v) => (v ? null : msg),
}

/**
 * Small form helper: values, checks on submit, and focus on the first field that needs attention.
 * `done` may talk to the server. Its answer lands beside the right field, or in `problem`.
 */
export function useForm(initial, checks = () => ({})) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }
  const focus = (form, found) => {
    const name = Object.keys(found).find((n) => form.elements[n])
    if (name) form.elements[name].focus?.()
  }
  return {
    values, set, setValues, errors, setErrors, busy, problem,
    text: (name) => ({ name, value: values[name] ?? '', error: errors[name], onChange: (e) => set(name, e.target.value) }),
    box: (name) => ({ name, checked: !!values[name], error: errors[name], onChange: (e) => set(name, e.target.checked) }),
    submit: (done) => async (e) => {
      e.preventDefault()
      if (busy) return
      const form = e.currentTarget
      const found = {}
      for (const [name, check] of Object.entries(checks(values))) {
        const msg = check && check(values[name])
        if (msg) found[name] = msg
      }
      setErrors(found)
      setProblem(null)
      if (Object.keys(found).length) return focus(form, found)
      setBusy(true)
      try {
        await done(values)
      } catch (err) {
        if (!(err instanceof ApiError)) throw err
        setErrors(err.fields ?? {})
        // A message about a field that is not on this screen is shown above the button instead.
        const hidden = Object.entries(err.fields ?? {}).filter(([n]) => !form.elements[n]).map(([, m]) => m)
        setProblem(!err.fields ? err.message : hidden.length ? hidden.join(' ') : null)
        if (err.fields) focus(form, err.fields)
      } finally {
        setBusy(false)
      }
    },
  }
}

/** The button that sends a form, with any message that belongs to the whole form above it. */
export const Submit = ({ f, kind = 'primary', children }) => (
  <>
    {f.problem && <p className="error" role="alert">{f.problem}</p>}
    <button className={`btn btn-${kind}`} disabled={f.busy}>{f.busy ? 'Please wait…' : children}</button>
  </>
)

/** For a button outside a form that talks to the server. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const run = async (work) => {
    if (busy) return
    setBusy(true)
    setProblem(null)
    try {
      return await work()
    } catch (e) {
      if (!(e instanceof ApiError)) throw e
      setProblem(e.message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, run, setProblem, problem: problem && <p className="error" role="alert">{problem}</p> }
}

/** Shows a loading or error line until the data for a screen has arrived. */
export function Loaded({ from, children }) {
  if (from.data) return children(from.data)
  if (from.error) return <Notice tone="warn" title="We cannot load this information right now."><p>{from.error.message}</p><Button kind="secondary" onClick={from.reload}>Try again</Button></Notice>
  return <p className="small" aria-busy="true">Loading…</p>
}

/* ---------- Access ---------- */

/** Sends signed-out visitors to the login page and brings them back afterwards. */
export function RequireStudent({ children }) {
  const { user } = useStore()
  const here = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: here.pathname }} />
  if (user.role !== 'student') return <Navigate to="/admin" replace />
  return children
}

export function SaveButton({ slug }) {
  const { user, setSaved } = useStore()
  const nav = useNavigate()
  const here = useLocation()
  const saved = user?.saved.includes(slug)
  return (
    <button type="button" className="btn btn-quiet" aria-pressed={!!saved}
      onClick={() => (user ? setSaved(slug, !saved) : nav('/login', { state: { from: here.pathname, save: slug } }))}>
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      {saved ? 'Saved' : 'Save resource'}
    </button>
  )
}

export const date = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
/** Date and time where the student is, with the time zone named only outside India. */
export const dateTime = (t) => new Date(t).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', ...(new Date().getTimezoneOffset() !== -330 && { timeZoneName: 'short' }) })
