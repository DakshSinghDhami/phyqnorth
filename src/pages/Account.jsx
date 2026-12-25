import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import { Button, Check, Empty, Field, Notice, PageHead, date, rules, useForm } from '../components/ui.jsx'
import { paise } from '../data/catalogue.js'
import { getResource } from '../data/resources.js'
import { useStore } from '../lib/store.jsx'
import { ResourceList } from './Universe.jsx'

/** Only same-site paths are accepted as a place to return to. */
const back = (state) => (typeof state?.from === 'string' && /^\/(?!\/)/.test(state.from) ? state.from : '/student')

const statuses = ['Class XI', 'Class XII', 'Preparing after Class XII', 'Other']

/** Verification step. The real site sends this code by email or SMS; here it is shown on screen. */
function Verify({ to, onDone, onBack }) {
  const [code] = useState(() => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)))
  const f = useForm({ code: '' }, () => ({ code: (v) => (v.trim() === code ? null : 'That code does not match. Check it and try again.') }))
  const ref = useRef(null)
  useEffect(() => ref.current?.querySelector('input')?.focus(), [])
  return (
    <form className="form" noValidate ref={ref} onSubmit={f.submit(onDone)}>
      <Notice title="Development preview">No message was sent. The code for {to} is <b className="code">{code}</b>.</Notice>
      <Field label="6 digit verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...f.text('code')} />
      <div className="actions"><button className="btn btn-primary">Verify and continue</button><Button kind="quiet" onClick={onBack}>Change details</Button></div>
    </form>
  )
}

export function Login() {
  const { user, findUser, signIn, toggleSaved } = useStore()
  const { state } = useLocation()
  const nav = useNavigate()
  const [match, setMatch] = useState(null)
  const [todo, setTodo] = useState(null)
  const f = useForm({ id: '' }, () => ({ id: rules.required('Enter your registered email or mobile number.') }))
  // Finish what the visitor was doing, such as saving a resource, then return them to that page.
  useEffect(() => {
    if (!user) return
    if (todo && !user.saved.includes(todo)) toggleSaved(todo)
    nav(back(state), { replace: true })
  }, [user]) // eslint-disable-line
  return (
    <>
      <Seo title="Student Login" noindex />
      <PageHead title="Welcome back" lede="Sign in to access your academic offerings, saved resources and questions." />
      <div className="wrap band">
        {match ? <Verify to={match.email} onBack={() => setMatch(null)} onDone={() => { setTodo(state?.save); signIn(match.id) }} /> : (
          <form className="form" noValidate onSubmit={f.submit((v) => { const u = findUser(v.id); u ? setMatch(u) : f.setErrors({ id: 'We could not sign you in. Check your details or create an account.' }) })}>
            <Field label="Registered email or mobile number" autoComplete="username" {...f.text('id')} />
            <button className="btn btn-primary">Sign in</button>
          </form>
        )}
        <p className="after-form">New student? <Link to="/register" state={state}>Create account</Link>. <Link to="/contact?type=technical">Get help signing in</Link>.</p>
      </div>
    </>
  )
}

export function Register() {
  const { user, findUser, register, toggleSaved } = useStore()
  const { state } = useLocation()
  const nav = useNavigate()
  const [ready, setReady] = useState(null)
  const f = useForm({ name: '', email: '', mobile: '', status: '', minor: '', guardian: false, consent: false }, (v) => ({
    name: rules.required('Enter your full name.'),
    email: (x) => rules.email(x) || (findUser(x) ? 'This email already has an account. Sign in instead.' : null),
    mobile: (x) => rules.mobile(x) || (findUser(x) ? 'This mobile number already has an account. Sign in instead.' : null),
    status: rules.required('Choose your academic status.'),
    minor: rules.required('Tell us whether you are 18 or older.'),
    guardian: v.minor === 'yes' && rules.ticked('A parent or guardian needs to agree before you can register.'),
    consent: rules.ticked('Agree to the terms to create an account.'),
  }))
  useEffect(() => {
    if (!user) return
    if (state?.save && !user.saved.includes(state.save)) toggleSaved(state.save)
    nav(back(state), { replace: true })
  }, [user]) // eslint-disable-line
  return (
    <>
      <Seo title="Create your free student account" noindex />
      <PageHead title="Create your free student account" lede="Save resources, submit eligible questions and manage purchases." />
      <div className="wrap band">
        {ready ? <Verify to={ready.email} onBack={() => setReady(null)} onDone={() => register({ ...ready, consentAt: Date.now() })} /> : (
          <form className="form" noValidate onSubmit={f.submit(({ name, email, mobile, status, minor }) => setReady({ name: name.trim(), email, mobile, status, minor: minor === 'yes' }))}>
            <Field label="Student’s full name" autoComplete="name" {...f.text('name')} />
            <Field label="Email" type="email" autoComplete="email" {...f.text('email')} />
            <Field label="Mobile number" type="tel" autoComplete="tel" {...f.text('mobile')} />
            <Field as="select" label="Academic status" {...f.text('status')}><option value="">Choose</option>{statuses.map((s) => <option key={s}>{s}</option>)}</Field>
            <Field as="select" label="Are you under 18?" {...f.text('minor')}><option value="">Choose</option><option value="yes">Yes, I am under 18</option><option value="no">No, I am 18 or older</option></Field>
            {f.values.minor === 'yes' && <Check label="My parent or guardian agrees to me creating this account." {...f.box('guardian')} />}
            <Check label={<>I agree to the <Link to="/terms-and-conditions" target="_blank">Terms & Conditions</Link> and <Link to="/privacy-policy" target="_blank">Privacy Policy</Link>.</>} {...f.box('consent')} />
            <button className="btn btn-primary">Create account</button>
          </form>
        )}
        <p className="after-form">Existing account? <Link to="/login" state={state}>Sign in</Link>.</p>
      </div>
    </>
  )
}

const menu = [
  ['Overview', '/student'], ['My Courses', '/student/courses'], ['My Tests', '/student/tests'], ['My Notes', '/student/notes'], ['My Questions', '/student/my-questions'],
  ['Saved Resources', '/student/saved-resources'], ['My Orders', '/student/orders'], ['My Profile', '/student/profile'], ['Notifications', '/student/notifications'], ['Support', '/student/support'],
]

export function StudentLayout() {
  const { user, signOut } = useStore()
  return (
    <div className="wide dash">
      <aside>
        <p className="dash-name">{user.name}<span>{user.status}</span></p>
        <nav aria-label="Student account"><ul>{menu.map(([l, to]) => <li key={to}><NavLink end to={to}>{l}</NavLink></li>)}</ul></nav>
        <Button kind="quiet" onClick={signOut}>Sign out</Button>
      </aside>
      <div className="dash-main"><Outlet /></div>
    </div>
  )
}

const Head = ({ title, children }) => <><Seo title={title} noindex /><header className="dash-head"><h1>{title}</h1>{children && <p className="lede">{children}</p>}</header></>
const access = { pending: 'Access pending', ready: 'Access ready', expired: 'Expired', locked: 'Not paid' }
const orderStatus = { created: 'Payment not started', pending: 'Payment verification pending', failed: 'Payment not completed', paid: 'Paid' }
/** The three kinds of purchase in the student menu, by the first letters of the option code. */
const kinds = { courses: /^(NPC|FP|POC)/, tests: /^NTS/, notes: /^(DN|PN)/ }

export function Dashboard() {
  const { user, owned, questions, orders } = useStore()
  const waiting = orders.find((o) => o.status === 'pending')
  const saved = user.saved.map(getResource).filter(Boolean)
  return (
    <>
      <Seo title="Your Physics learning space" noindex />
      <header className="dash-head"><h1>Welcome, {user.name.split(' ')[0]}</h1><p className="lede">Find your purchased offerings, upcoming classes, questions and saved resources in one place.</p></header>
      {waiting && <Notice tone="warn" title={`Order ${waiting.id} is waiting for payment verification.`}>Avoid paying again until it is resolved. <Link to="/student/orders">View order</Link></Notice>}
      {!owned.length && !questions.length && !saved.length && <Empty action={<div className="actions"><Button to="/physics-universe">Explore Physics Universe</Button><Button kind="secondary" to="/offerings">Academic Offerings</Button></div>}>Your account is ready. Explore Physics Universe or choose an Academic Offering.</Empty>}
      {owned.length > 0 && <section className="dash-sec"><h2>My Academic Offerings</h2><OwnedList items={owned} /></section>}
      {questions.length > 0 && <section className="dash-sec"><h2>Recent questions</h2><QuestionList items={questions.slice(0, 3)} /></section>}
      {saved.length > 0 && <section className="dash-sec"><h2>Saved resources</h2><ResourceList items={saved.slice(0, 3)} /></section>}
    </>
  )
}

function OwnedList({ items }) {
  return (
    <ul className="records">
      {items.map((l) => (
        <li key={l.orderId + l.sku}>
          <div><h3>{l.name}</h3><p>{l.label}. Order {l.orderId}, {date(l.paidAt)}</p></div>
          <span className={`tag tag-${l.access}`}>{l.printed ? 'Dispatch pending' : access[l.access]}</span>
          <p className="small">{l.printed ? 'We will add the tracking reference here once your notes are dispatched.' : l.access === 'ready' ? 'Open your learning resources.' : 'Your payment is verified. Access details will appear here when ready; you do not need to pay again.'}</p>
        </li>
      ))}
    </ul>
  )
}

function Owned({ kind, title, intro, empty, children }) {
  const items = useStore().owned.filter((l) => kinds[kind].test(l.sku))
  return (
    <>
      <Head title={title}>{intro}</Head>
      {items.length ? <OwnedList items={items} /> : <Empty action={<Button kind="secondary" to="/offerings">Academic Offerings</Button>}>{empty}</Empty>}
      {items.length > 0 && children}
    </>
  )
}

export const Courses = () => (
  <Owned kind="courses" title="My Courses" intro="Your courses, and joining instructions for enrolled classes." empty="You have not enrolled in a course yet.">
    <section className="dash-sec"><h2>Upcoming classes</h2><p>No upcoming classes are listed. Your batch schedule will appear here once it is confirmed.</p></section>
  </Owned>
)
export const Tests = () => <Owned kind="tests" title="My Tests" intro="Your test series and its calendar." empty="You have not purchased a test series yet." />
export const Notes = () => <Owned kind="notes" title="My Notes" intro="Your digital and printed Physics notes." empty="You have not purchased notes yet." />

/** Built from the student's own orders and questions, newest first. */
export function Notifications() {
  const { orders, questions } = useStore()
  const items = [
    ...orders.map((o) => ({ at: o.createdAt, to: '/student/orders', title: `Order ${o.id}: ${orderStatus[o.status].toLowerCase()}` })),
    ...questions.map((q) => ({ at: q.createdAt, to: '/student/my-questions', title: `Question ${q.id}: ${q.status.toLowerCase()}` })),
  ].sort((a, b) => b.at - a.at)
  return (
    <>
      <Head title="Notifications">Updates about your orders and questions.</Head>
      {items.length ? <ul className="records">{items.map((n) => <li key={n.title}><div><h3><Link to={n.to}>{n.title}</Link></h3><p>{date(n.at)}</p></div></li>)}</ul> : <Empty>You have no notifications.</Empty>}
    </>
  )
}

const QuestionList = ({ items }) => (
  <ul className="records">{items.map((q) => <li key={q.id}><div><h3>{q.question}</h3><p>{q.chapter}. {q.id}, {date(q.createdAt)}{q.attachment && `. Attached: ${q.attachment}`}</p></div><span className="tag">{q.status}</span></li>)}</ul>
)

export function MyQuestions() {
  const { questions } = useStore()
  return <><Head title="My Questions">Track your submitted questions and read available answers.</Head>{questions.length > 0 && <QuestionList items={questions} />}{!questions.length && <Empty>You have not submitted a question.</Empty>}<Button to="/ask-agarwal-sir/submit">Submit a question</Button></>
}

export function Saved() {
  const { user } = useStore()
  const items = user.saved.map(getResource).filter(Boolean)
  return <><Head title="Saved Resources">Return to the Physics resources you have bookmarked.</Head>{items.length ? <ResourceList items={items} /> : <Empty action={<Button to="/physics-universe">Browse Physics Universe</Button>}>Save a resource while browsing Physics Universe.</Empty>}</>
}

export function Orders() {
  const { orders, openOrder } = useStore()
  const nav = useNavigate()
  const go = { created: ['Continue to payment', '/enrol/payment'], failed: ['Review payment', '/enrol/payment-failed'], pending: ['Check order status', '/enrol/payment-pending'] }
  return (
    <>
      <Head title="My Orders">Order details, payment status and invoices.</Head>
      {!orders.length && <Empty action={<Button to="/enrol">Select Academic Offerings</Button>}>No orders yet.</Empty>}
      {orders.map((o) => (
        <details key={o.id} className="order">
          <summary><span><b>{o.id}</b> {date(o.createdAt)}</span><span>{paise(o.total)}</span><span className={`tag tag-${o.status}`}>{orderStatus[o.status]}</span></summary>
          <table className="mini-table"><tbody>
            {o.lines.map((l) => <tr key={l.sku}><th scope="row">{l.name}, {l.label}</th><td className="num">{paise(l.base)}</td></tr>)}
            <tr><th scope="row">GST at 18%</th><td className="num">{paise(o.gst)}</td></tr>
            <tr className="sum"><th scope="row">Total</th><td className="num">{paise(o.total)}</td></tr>
          </tbody></table>
          <p className="small">{o.status === 'paid' ? 'Your GST invoice will appear here once it has been issued.' : 'An invoice is issued only after payment is verified.'}</p>
          <div className="actions">
            {go[o.status] && <Button onClick={() => { openOrder(o.id); nav(go[o.status][1]) }}>{go[o.status][0]}</Button>}
            <Button kind="secondary" to="/student/support" state={{ orderRef: o.id }}>Contact support</Button>
          </div>
        </details>
      ))}
    </>
  )
}

export function Profile() {
  const { user, updateProfile, findUser } = useStore()
  const [saved, setSaved] = useState(false)
  const f = useForm({ name: user.name, email: user.email, mobile: user.mobile, status: user.status }, () => {
    const free = (check) => (x) => check(x) || (findUser(x) && findUser(x).id !== user.id ? 'Another account already uses this.' : null)
    return { name: rules.required('Enter your full name.'), email: free(rules.email), mobile: free(rules.mobile), status: rules.required('Choose your academic status.') }
  })
  return (
    <>
      <Head title="My Profile">Review your contact and academic details.</Head>
      <form className="form narrow-form" noValidate onChange={() => setSaved(false)} onSubmit={f.submit((v) => { updateProfile({ ...v, email: v.email.trim().toLowerCase(), mobile: v.mobile.replace(/\D/g, '').slice(-10) }); setSaved(true) })}>
        <Field label="Student’s full name" {...f.text('name')} />
        <Field label="Email" type="email" {...f.text('email')} />
        <Field label="Mobile number" type="tel" {...f.text('mobile')} />
        <Field as="select" label="Academic status" {...f.text('status')}>{statuses.map((s) => <option key={s}>{s}</option>)}</Field>
        <button className="btn btn-primary">Save changes</button>
        <div role="status">{saved && <Notice tone="good">Your changes have been saved.</Notice>}</div>
      </form>
    </>
  )
}

export function Support() {
  const { user, orders, enquire } = useStore()
  const { state } = useLocation()
  const [sent, setSent] = useState(null)
  const f = useForm({ issue: state?.orderRef ? 'Payment or order' : '', orderRef: state?.orderRef || '', message: '' }, () => ({ issue: rules.required('Choose what you need help with.'), message: rules.required('Describe the problem.') }))
  return (
    <>
      <Head title="Support">Tell us what you need help with. Select an order where relevant.</Head>
      {sent ? <Notice tone="good" title="Your request has been received." role="status">Reference: {sent}.</Notice> : (
        <form className="form narrow-form" noValidate onSubmit={f.submit((v) => setSent(enquire({ ...v, category: 'support', name: user.name, email: user.email })))}>
          <Field as="select" label="What do you need help with?" {...f.text('issue')}><option value="">Choose</option><option>Payment or order</option><option>Access to an offering</option><option>Delivery of printed notes</option><option>My account</option><option>Something else</option></Field>
          {orders.length > 0 && <Field as="select" label="Order" optional {...f.text('orderRef')}><option value="">Not about an order</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.id}, {o.lines.map((l) => l.name).join(', ')}</option>)}</Field>}
          <Field as="textarea" rows="5" label="Message" hint="Do not share passwords, OTPs or card details." {...f.text('message')} />
          <button className="btn btn-primary">Send support request</button>
        </form>
      )}
      <p className="after-form">For a Physics doubt, <Link to="/ask-agarwal-sir/submit">ask Agarwal Sir</Link>.</p>
    </>
  )
}
