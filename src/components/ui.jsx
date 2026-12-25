import { useId, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store.jsx'
import { site } from '../data/site.js'

export function Logo({ light }) {
  return (
    <svg className={light ? 'logo logo-light' : 'logo'} viewBox="0 0 180 40" role="img" aria-label="PhyQNorth">
      <text x="0" y="30" className="logo-phy">Phy</text>
      <g transform="translate(70 19)">
        <circle r="13.2" fill="none" strokeWidth="5.4" className="logo-ring" />
        <path d="M2.4 3.2 13.6 14.4" strokeWidth="9" className="logo-gap" />
        <path d="M3.4 4.2 13.4 14.2" strokeWidth="4.6" strokeLinecap="round" className="logo-ring" />
      </g>
      <text x="88" y="30" className="logo-north">North</text>
    </svg>
  )
}

export const Button = ({ to, kind = 'primary', children, ...rest }) =>
  to ? <Link className={`btn btn-${kind}`} to={to} {...rest}>{children}</Link> : <button type="button" className={`btn btn-${kind}`} {...rest}>{children}</button>

export const More = ({ to, children }) => (
  <Link className="more" to={to}>{children}</Link>
)

export function Crumbs({ trail }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><Link to="/">Home</Link></li>
        {trail.map(([label, to]) => <li key={label}>{to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}</li>)}
      </ol>
    </nav>
  )
}

export const crumbSchema = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...trail].map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(to && { item: site.url + to }) })),
})

/** The compass dial from the homepage, used large and cropped as a backdrop. */
export function Dial() {
  return (
    <svg className="backdrop-dial" viewBox="-250 -250 500 500" aria-hidden="true">
      {Array.from({ length: 72 }, (_, i) => (
        <line key={i} y1={i % 18 === 0 ? -218 : i % 6 === 0 ? -228 : -236} y2="-246" transform={`rotate(${i * 5})`} />
      ))}
      <circle r="150" />
      <circle className="bead" cy="-150" r="9" />
    </svg>
  )
}

/** `cover` gives the main landing pages a tall, full-width opening. */
export function PageHead({ trail, title, lede, children, cover }) {
  const inner = (
    <>
      {trail && <Crumbs trail={trail} />}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      {children}
    </>
  )
  if (cover) return <header className="cover"><Dial /><div className="page-head wrap">{inner}</div></header>
  return <header className="page-head wrap">{inner}</header>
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
  pin: (v) => (/^[1-9]\d{5}$/.test((v || '').trim()) ? null : 'Enter a 6 digit PIN code.'),
  ticked: (msg) => (v) => (v ? null : msg),
}

/** Small form helper: values, errors on submit, and focus on the first field that needs attention. */
export function useForm(initial, checks) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }
  return {
    values, set, setErrors,
    text: (name) => ({ name, value: values[name] ?? '', error: errors[name], onChange: (e) => set(name, e.target.value) }),
    box: (name) => ({ name, checked: !!values[name], error: errors[name], onChange: (e) => set(name, e.target.checked) }),
    submit: (done) => (e) => {
      e.preventDefault()
      const form = e.currentTarget
      const found = {}
      for (const [name, check] of Object.entries(checks(values))) {
        const msg = check && check(values[name])
        if (msg) found[name] = msg
      }
      setErrors(found)
      const first = Object.keys(found)[0]
      if (first) form.elements[first]?.focus?.()
      else done(values)
    },
  }
}

/* ---------- Access ---------- */

/** Sends signed-out visitors to the login page and brings them back afterwards. */
export function RequireStudent({ children }) {
  const { user } = useStore()
  const here = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: here.pathname }} />
  return children
}

export function SaveButton({ slug }) {
  const { user, toggleSaved } = useStore()
  const nav = useNavigate()
  const here = useLocation()
  const saved = user?.saved.includes(slug)
  return (
    <button type="button" className="btn btn-quiet" aria-pressed={!!saved}
      onClick={() => (user ? toggleSaved(slug) : nav('/login', { state: { from: here.pathname, save: slug } }))}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 1.8h9v12.6L8 10.9l-4.5 3.5z" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
      {saved ? 'Saved' : 'Save resource'}
    </button>
  )
}

export const date = (ms) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
