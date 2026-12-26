/* The student dashboard. */
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import { Button, Check, Empty, Field, Loaded, Notice, Submit, date, dateTime, rules, useAction, useForm } from '../components/ui.jsx'
import { paise } from '../data/catalogue.js'
import { getResource } from '../data/resources.js'
import { site } from '../data/site.js'
import { api, useApi } from '../lib/api.js'
import { useStore } from '../lib/store.jsx'
import { CodeForm, statuses } from './Access.jsx'
import { Lines } from './Enrol.jsx'
import { ResourceList } from './Universe.jsx'

const menu = [
  ['Overview', '/student'], ['My Courses', '/student/courses'], ['My Tests', '/student/tests'], ['My Notes', '/student/notes'], ['My Questions', '/student/my-questions'],
  ['Saved Resources', '/student/saved-resources'], ['My Orders', '/student/orders'], ['My Profile', '/student/profile'], ['Notifications', '/student/notifications'], ['Support', '/student/support'],
]

export function StudentLayout() {
  const { user, signOut, unread } = useStore()
  return (
    <div className="wide dash">
      <aside>
        <p className="dash-name">{user.name}<span>{user.status}</span></p>
        <nav aria-label="Student account"><ul>{menu.map(([l, to]) => <li key={to}><NavLink end={to === '/student'} to={to}>{l}{l === 'Notifications' && unread > 0 && <span className="count" aria-label={`, ${unread} new`}>{unread}</span>}</NavLink></li>)}</ul></nav>
        <Button kind="quiet" onClick={signOut}>Sign out</Button>
      </aside>
      <div className="dash-main"><Outlet /></div>
    </div>
  )
}

const Head = ({ title, children }) => <><Seo title={title} noindex /><header className="dash-head"><h1>{title}</h1>{children && <p className="lede">{children}</p>}</header></>
const Section = ({ title, children }) => <section className="dash-sec"><h2>{title}</h2>{children}</section>
const access = { pending: 'Access pending', ready: 'Access ready', expired: 'Expired', revoked: 'Closed' }
const dispatch = { waiting: 'Preparing', dispatched: 'Dispatched', delivered: 'Delivered', exception: 'Delayed' }
const orderStatus = { created: 'Payment not started', pending: 'Payment being verified', partial: 'Payment being checked', failed: 'Payment not completed', paid: 'Paid', refunded: 'Refunded', abandoned: 'Closed without payment' }
const orderTone = { pending: 'pending', partial: 'pending', failed: 'failed', paid: 'paid' }
/** The three kinds of purchase in the student menu, by the first letters of the option code. */
const kinds = { courses: /^(NPC|FP|POC)/, tests: /^NTS/, notes: /^(DN|PN)/ }

// ---------- Overview ----------

export function Dashboard() {
  const { user, owned, questions, orders } = useStore()
  const learning = useApi('/learning')
  const waiting = orders.find((o) => o.status === 'pending' || o.status === 'partial')
  const unpaid = orders.find((o) => o.status === 'created' || o.status === 'failed')
  const saved = user.saved.map(getResource).filter(Boolean)
  const next = learning.data?.classes.filter((c) => !isOver(c)).slice(0, 2) ?? []
  const papers = learning.data?.tests.filter((t) => t.state === 'open' || t.state === 'resume').slice(0, 2) ?? []
  return (
    <>
      <Seo title="Your Physics learning space" noindex />
      <header className="dash-head"><h1>Welcome, {user.name.split(' ')[0]}</h1><p className="lede">Your classes, tests, notes and questions in one place.</p></header>
      {waiting && <Notice tone="warn" title={`Order ${waiting.id} is waiting for payment verification.`}>Avoid paying again until it is resolved. <Link to={`/enrol/payment-pending?order=${waiting.id}`}>Check order status</Link></Notice>}
      {!waiting && unpaid && <Notice title={`Order ${unpaid.id} is not paid yet.`}><Link to={`/enrol/payment?order=${unpaid.id}`}>Continue to payment</Link></Notice>}
      {next.length > 0 && <Section title="Next classes"><ClassList items={next} early={learning.data.joinEarly} /></Section>}
      {papers.length > 0 && <Section title="Tests to take"><TestList items={papers} /></Section>}
      {owned.length > 0 && <Section title="My Academic Offerings"><OwnedList items={owned} /></Section>}
      {!owned.length && (
        <Notice title="You are on a free account">
          <p>Free for you: Physics Universe, saved resources, challenges and questions to Agarwal Sir. Classes, tests and notes open here once you purchase a course, batch or notes.</p>
          <div className="actions"><Button to="/physics-universe">Study for free</Button><Button kind="gold" to="/enrol">Choose a course or batch</Button></div>
        </Notice>
      )}
      {questions.length > 0 && <Section title="Recent questions"><QuestionList items={questions.slice(0, 2)} /></Section>}
      {saved.length > 0 && <Section title="Saved resources"><ResourceList items={saved.slice(0, 3)} /></Section>}
    </>
  )
}

function OwnedList({ items }) {
  return (
    <ul className="records">
      {items.map((l) => (
        <li key={l.id}>
          <div><h3>{l.name}</h3><p>{[l.label, l.batch?.name].filter(Boolean).join('. ')}. <Link to={`/student/orders/${l.orderId}`}>Order {l.orderId}</Link></p></div>
          <span className={`tag tag-${l.printed && l.dispatch !== 'delivered' ? 'pending' : l.access}`}>{l.printed ? dispatch[l.dispatch] ?? 'Preparing' : access[l.access]}</span>
          <div>
            {l.printed ? (
              <p>{l.tracking ? `Tracking reference: ${l.tracking}${l.courierName ? ` (${l.courierName})` : ''}.` : 'We will add the tracking reference here once your notes are dispatched.'}</p>
            ) : l.access === 'pending' ? <p>Your payment is verified. This opens here when it is ready; you do not need to pay again.</p>
              : l.access === 'expired' ? <p>Your access ended on {date(l.expiresAt)}. <Link to={`/enrol?select=${l.sku}`}>Buy it again</Link></p>
                : l.expiresAt && <p>Open until {date(l.expiresAt)}.</p>}
            {l.ticket && <Ticket code={l.ticket} batch={l.batch} used={l.checkedInAt} />}
          </div>
        </li>
      ))}
    </ul>
  )
}

function Ticket({ code, batch, used }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { import('qrcode').then((q) => q.toDataURL(code, { margin: 1, width: 320, color: { dark: '#24396d' } })).then(setSrc) }, [code])
  return (
    <details className="ticket">
      <summary>Classroom ticket</summary>
      <div>
        {src && <img src={src} width="160" height="160" alt={`QR code for ticket ${code}`} />}
        <div><p><b className="code">{code}</b></p><p>{[batch?.name, batch?.venue, batch?.timings, batch?.startsOn && `Starts ${date(batch.startsOn)}`].filter(Boolean).join('. ')}</p><p>{used ? `Checked in on ${dateTime(used)}.` : 'Show this at the venue.'}</p></div>
      </div>
    </details>
  )
}

/** A page for one kind of purchase: what is owned, and what it opens. */
function Owned({ kind, title, intro, empty, children }) {
  const items = useStore().owned.filter((l) => kinds[kind].test(l.sku))
  const learning = useApi(items.length ? '/learning' : null)
  return (
    <>
      <Head title={title}>{intro}</Head>
      {items.length ? <OwnedList items={items} /> : <Empty action={<Button kind="gold" to="/enrol">See the options</Button>}>{empty}</Empty>}
      {items.length > 0 && <Loaded from={learning}>{(d) => children(d, items)}</Loaded>}
    </>
  )
}

// ---------- Classes and materials ----------

const endOf = (c) => new Date(c.startsAt).getTime() + c.minutes * 60000
const isOver = (c) => endOf(c) < Date.now()

function ClassList({ items, early }) {
  const [, tick] = useState(0)
  const act = useAction()
  // Keeps the Join button in step with the clock.
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t) }, [])
  const open = (c, what) => {
    // Opened now, while the browser still counts it as part of the click, and pointed at the link afterwards.
    const tab = window.open('', '_blank')
    act.run(async () => {
      try {
        const { url } = await api(`/classes/${c.id}/${what}`, {})
        if (tab) { tab.opener = null; tab.location.replace(url) } else window.location.assign(url)
      } catch (e) {
        tab?.close()
        throw e
      }
    })
  }
  return (
    <>
      <ul className="records">
        {items.map((c) => {
          const opens = new Date(c.startsAt).getTime() - early * 60000
          const now = Date.now()
          return (
            <li key={c.id}>
              <div><h3>{c.title}</h3><p>{dateTime(c.startsAt)}. {c.minutes} minutes.{c.venue && ` ${c.venue}.`}</p></div>
              {c.cancelled ? <span className="tag tag-failed">Cancelled</span>
                : c.recording ? <Button kind="secondary" onClick={() => open(c, 'recording')}>Watch recording</Button>
                  : c.online && now >= opens && now <= endOf(c) + 1800000 ? <Button onClick={() => open(c, 'join')}>Join class</Button>
                    : isOver(c) ? <span className="tag">{c.attended ? 'Attended' : 'Ended'}</span>
                      : c.online ? <span className="tag">Opens {early} min before</span> : null}
              {c.description && <p>{c.description}</p>}
            </li>
          )
        })}
      </ul>
      {act.problem}
    </>
  )
}

const MaterialList = ({ items }) => (
  <ul className="records">
    {items.map((m) => (
      <li key={m.id}>
        <div><h3>{m.title}</h3><p>{[{ xi: 'Class XI', xii: 'Class XII' }[m.level], m.chapter, m.description].filter(Boolean).join('. ')}</p></div>
        <a className="btn btn-secondary" href={`/api/materials/${m.id}/open`} target="_blank" rel="noreferrer">Open<span className="sr"> {m.title}</span></a>
      </li>
    ))}
  </ul>
)

const courseIds = ['neet-physics-course', 'fundamental-physics', 'premium-offline-classes']
export const Courses = () => (
  <Owned kind="courses" title="My Courses" intro="Your classes, joining links and study material." empty="You have not joined a course yet. Your classes will appear here when you do.">
    {(d) => {
      const [past, coming] = [d.classes.filter(isOver).reverse(), d.classes.filter((c) => !isOver(c))]
      const files = d.materials.filter((m) => courseIds.includes(m.offering))
      return (
        <>
          <Section title="Upcoming classes">{coming.length ? <ClassList items={coming} early={d.joinEarly} /> : <p>No upcoming classes are listed. New classes appear here as soon as they are scheduled.</p>}</Section>
          {files.length > 0 && <Section title="Study material"><MaterialList items={files} /></Section>}
          {past.length > 0 && <Section title="Past classes"><ClassList items={past} early={d.joinEarly} /></Section>}
          <p className="small">Missed a class or cannot join? <Link to="/student/support">Contact support</Link>.</p>
        </>
      )
    }}
  </Owned>
)

export const Notes = () => (
  <Owned kind="notes" title="My Notes" intro="Your digital and printed Physics notes." empty="You have not purchased notes yet.">
    {(d, items) => {
      const files = d.materials.filter((m) => m.offering === 'digital-notes')
      if (!items.some((l) => !l.printed && l.access === 'ready')) return null
      return <Section title="Digital notes">{files.length ? <MaterialList items={files} /> : <p>Your notes will be listed here once they are published.</p>}<p className="small after-form">A file does not open? <Link to="/student/support">Contact support</Link>.</p></Section>
    }}
  </Owned>
)

// ---------- Tests ----------

const testNote = {
  upcoming: (t) => `Opens ${dateTime(t.opensAt)}.`,
  open: (t) => (t.closesAt ? `Open until ${dateTime(t.closesAt)}.` : 'Open now.'),
  resume: () => 'You have started this test. The clock is running.',
  done: () => 'Completed.', closed: () => 'Closed.',
}
function TestList({ items }) {
  return (
    <ul className="records">
      {items.map((t) => (
        <li key={t.id}>
          <div><h3>{t.title}</h3><p>{t.count} questions, {t.minutes} minutes. {testNote[t.state](t)}</p></div>
          {(t.state === 'open' || t.state === 'resume') && <Button to={`/student/tests/${t.id}`}>{t.state === 'resume' ? 'Continue test' : t.attempts.length ? 'Take it again' : 'Start test'}</Button>}
          {t.attempts.length > 0 && <div>{t.attempts.map((a) => <p key={a.id}>{date(a.at)}: {a.released ? <><b>{a.score} out of {a.max}</b>. <Link to={`/student/results/${a.id}`}>See result and solutions</Link></> : 'handed in. The result has not been released yet.'}</p>)}</div>}
        </li>
      ))}
    </ul>
  )
}
export const Tests = () => (
  <Owned kind="tests" title="My Tests" intro="Take a test, then learn from the solutions." empty="You have not purchased a test series yet.">
    {(d) => <Section title="Test papers">{d.tests.length ? <TestList items={d.tests} /> : <p>No tests are published yet. They appear here as soon as they are.</p>}</Section>}
  </Owned>
)

// ---------- Questions, saved resources, notifications ----------

function QuestionList({ items }) {
  return (
    <ul className="records">{items.map((q) => (
      <li key={q.id}>
        <div><h3>{q.question}</h3><p>{q.chapter}. {q.id}, {date(q.createdAt)}.{q.file && <> <a href={`/api/questions/${q.id}/file`} target="_blank" rel="noreferrer">Your attachment</a></>}</p></div>
        <span className={`tag ${q.status === 'Answered' ? 'tag-ready' : ''}`}>{q.status}</span>
        {q.answer && <div className="answer"><b>Answer</b>{q.answer.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      </li>
    ))}</ul>
  )
}

export function MyQuestions() {
  const { questions } = useStore()
  return <><Head title="My Questions">Track your submitted questions and read available answers.</Head>{questions.length > 0 ? <QuestionList items={questions} /> : <Empty>You have not submitted a question.</Empty>}<Button to="/ask-agarwal-sir/submit">Submit a question</Button></>
}

export function Saved() {
  const { user } = useStore()
  const items = user.saved.map(getResource).filter(Boolean)
  return <><Head title="Saved Resources">Return to the Physics resources you have bookmarked.</Head>{items.length ? <ResourceList items={items} /> : <Empty action={<Button to="/physics-universe">Browse Physics Universe</Button>}>Save a resource while browsing Physics Universe.</Empty>}</>
}

export function Notifications() {
  const { refresh, unread } = useStore()
  const list = useApi('/notifications')
  // Opening the page counts as reading. The "new" marks stay until the next visit.
  useEffect(() => { if (list.data && unread) api('/notifications/read', {}).then(refresh, () => {}) }, [list.data]) // eslint-disable-line
  return (
    <>
      <Head title="Notifications">Updates about your classes, tests, orders and questions.</Head>
      <Loaded from={list}>{(items) => items.length ? (
        <ul className="records">{items.map((n) => <li key={n.id}><div><h3>{n.link ? <Link to={n.link}>{n.title}</Link> : n.title}</h3><p>{dateTime(n.at)}</p></div>{!n.read && <span className="tag tag-pending">New</span>}{n.body && <p>{n.body}</p>}</li>)}</ul>
      ) : <Empty>You have no notifications.</Empty>}</Loaded>
    </>
  )
}

// ---------- Orders ----------

export function Orders() {
  const { orders } = useStore()
  const go = { created: ['Continue to payment', '/enrol/payment'], failed: ['Try payment again', '/enrol/payment'], pending: ['Check order status', '/enrol/payment-pending'], partial: ['Check order status', '/enrol/payment-pending'] }
  return (
    <>
      <Head title="My Orders">Order details, payment status and receipts.</Head>
      {!orders.length && <Empty action={<Button kind="gold" to="/enrol">Choose a course or batch</Button>}>No orders yet.</Empty>}
      {orders.length > 0 && (
        <ul className="records">{orders.map((o) => (
          <li key={o.id}>
            <div><h3><Link to={`/student/orders/${o.id}`}>{o.id}</Link></h3><p>{o.lines.map((l) => `${l.name}, ${l.label}`).join('. ')}</p><p>{date(o.createdAt)}. <b>{paise(o.total)}</b></p></div>
            <span className={`tag tag-${orderTone[o.status]}`}>{orderStatus[o.status]}</span>
            {go[o.status] && <div><Button kind="secondary" to={`${go[o.status][1]}?order=${o.id}`}>{go[o.status][0]}</Button></div>}
          </li>
        ))}</ul>
      )}
    </>
  )
}

export function OrderPage() {
  const { orders, user } = useStore()
  const o = orders.find((x) => x.id === useParams().id)
  if (!o) return <><Head title="Order not found" /><Button to="/student/orders">My Orders</Button></>
  const d = o.details
  return (
    <>
      <Head title={o.invoiceNo ? 'Payment receipt' : `Order ${o.id}`} />
      <dl className="review">
        {o.invoiceNo && <div><dt>Receipt number</dt><dd>{o.invoiceNo}</dd></div>}
        <div><dt>Order</dt><dd>{o.id}</dd></div>
        <div><dt>Status</dt><dd>{orderStatus[o.status]}{o.paidAt && `, ${date(o.paidAt)}`}</dd></div>
        <div><dt>Student</dt><dd>{user.name}, {user.email}</dd></div>
        {d.payerName && <div><dt>Paid by</dt><dd>{d.payerName}, {d.payerEmail}</dd></div>}
        {d.address && <div><dt>Deliver to</dt><dd>{d.address}, {d.city}, {d.region} {d.pin}</dd></div>}
      </dl>
      <Lines t={o} />
      {o.provider === 'test' && <p className="warn-text">This was a test payment. No money was received.</p>}
      <p className="small">{o.status === 'paid' || o.status === 'refunded' ? o.invoiceFile ? 'Your GST invoice is ready to download.' : 'This is a payment receipt. Your GST invoice will appear here once it has been issued.' : 'A receipt is issued only after payment is verified.'}</p>
      <div className="actions no-print">
        {o.invoiceFile && <a className="btn btn-primary" href={`/api/orders/${o.id}/invoice`} target="_blank" rel="noreferrer">Download GST invoice</a>}
        {o.invoiceNo && <Button kind="secondary" onClick={() => window.print()}>Print receipt</Button>}
        <Button kind="quiet" to="/student/support" state={{ orderRef: o.id }}>Contact support</Button>
      </div>
    </>
  )
}

// ---------- Profile ----------

const Saver = ({ children, on }) => <div role="status">{on && <Notice tone="good">{children}</Notice>}</div>

export function Profile() {
  const { user, refresh } = useStore()
  const [saved, setSaved] = useState(null)
  const [moving, setMoving] = useState(null)
  const staff = user.role !== 'student'
  const f = useForm({ name: user.name, mobile: user.mobile ?? '', status: user.status ?? '', marketing: user.marketing }, () => ({ name: rules.required('Enter your full name.'), mobile: !staff && rules.mobile, status: !staff && rules.required('Choose your academic status.') }))
  const e = useForm({ email: '', current: '' }, () => ({ email: rules.email, current: rules.required('Enter your current password.') }))
  const p = useForm({ current: '', password: '' }, () => ({ current: rules.required('Enter your current password.'), password: rules.password }))
  const done = (what) => { setSaved(what); return refresh() }
  return (
    <>
      <Head title="My Profile">Review your contact and academic details.</Head>
      <form className="form narrow-form" noValidate onChange={() => setSaved(null)} onSubmit={f.submit(async (v) => { await api('/auth/profile', v); await done('profile') })}>
        <Field label="Full name" autoComplete="name" {...f.text('name')} />
        <Field label="Mobile number" type="tel" autoComplete="tel" optional={staff} {...f.text('mobile')} />
        {!staff && <Field as="select" label="Academic status" {...f.text('status')}>{statuses.map((s) => <option key={s}>{s}</option>)}</Field>}
        {!staff && <Check label="Send me study tips and news about new batches. Messages about your orders and classes are always sent." {...f.box('marketing')} />}
        <Submit f={f}>Save changes</Submit>
        <Saver on={saved === 'profile'}>Your changes have been saved.</Saver>
      </form>
      <Section title="Email">
        {moving ? (
          <CodeForm to={moving.email} devCode={moving.devCode} action="Confirm new email" onCode={async (code) => { await api('/auth/email/confirm', { code }); setMoving(null); await done('email') }} />
        ) : (
          <form className="form narrow-form" noValidate onSubmit={e.submit(async (v) => { const r = await api('/auth/email', v); setSaved(null); setMoving({ email: v.email, ...r }); e.setValues({ email: '', current: '' }) })}>
            <p>You sign in with {user.email}.</p>
            <Field label="New email" type="email" autoComplete="email" {...e.text('email')} />
            <Field label="Current password" type="password" autoComplete="current-password" {...e.text('current')} />
            <Submit f={e} kind="secondary">Change email</Submit>
          </form>
        )}
        <Saver on={saved === 'email'}>Your email has been changed.</Saver>
      </Section>
      <Section title="Password">
        <form className="form narrow-form" noValidate onSubmit={p.submit(async (v) => { await api('/auth/password', v); p.setValues({ current: '', password: '' }); await done('password') })}>
          <Field label="Current password" type="password" autoComplete="current-password" {...p.text('current')} />
          <Field label="New password" type="password" hint="At least 8 characters. This signs you out on other devices." autoComplete="new-password" {...p.text('password')} />
          <Submit f={p} kind="secondary">Change password</Submit>
          <Saver on={saved === 'password'}>Your password has been changed.</Saver>
        </form>
      </Section>
    </>
  )
}

// ---------- Support ----------

function Thread({ item, reload }) {
  const f = useForm({ text: '' }, () => ({ text: rules.required('Write a message.') }))
  return (
    <details className="order">
      <summary><span><b>{item.data.issue || 'Enquiry'}</b> {item.id}, {date(item.at)}</span><span className={`tag ${item.status === 'Resolved' ? 'tag-ready' : ''}`}>{{ New: 'Received' }[item.status] ?? item.status}</span></summary>
      <div className="stack">
        <p>{item.message}</p>
        {item.messages.map((m, i) => <div key={i} className="answer"><b>{m.kind === 'reply' ? 'PhyQNorth' : 'You'}, {date(m.at)}</b><p>{m.text}</p></div>)}
        <form className="form" noValidate onSubmit={f.submit(async (v) => { await api(`/support/${item.id}`, v); f.setValues({ text: '' }); await reload() })}>
          <Field as="textarea" rows="3" label={item.status === 'Resolved' ? 'Still need help? Write to us' : 'Add a message'} {...f.text('text')} />
          <Submit f={f} kind="secondary">Send</Submit>
        </form>
      </div>
    </details>
  )
}

export function Support() {
  const { orders } = useStore()
  const { state } = useLocation()
  const list = useApi('/support')
  const [sent, setSent] = useState(null)
  const f = useForm({ issue: state?.orderRef ? 'Payment or order' : '', orderRef: state?.orderRef || '', message: '' }, () => ({ issue: rules.required('Choose what you need help with.'), message: rules.required('Describe the problem.') }))
  return (
    <>
      <Head title="Support">Tell us what you need help with. Select an order where relevant.</Head>
      {sent ? <Notice tone="good" title="Your request has been received." role="status"><p>Reference: {sent}. The reply will appear below{site.responseTarget && ` ${site.responseTarget}`}.</p><Button kind="secondary" onClick={() => setSent(null)}>Send another request</Button></Notice> : (
        <form className="form narrow-form" noValidate onSubmit={f.submit(async (v) => { setSent((await api('/support', v)).id); f.setValues({ issue: '', orderRef: '', message: '' }); await list.reload() })}>
          <Field as="select" label="What do you need help with?" {...f.text('issue')}><option value="">Choose</option><option>Payment or order</option><option>Access to an offering</option><option>Classes or tests</option><option>Delivery of printed notes</option><option>My account</option><option>Something else</option></Field>
          {orders.length > 0 && <Field as="select" label="Order" optional {...f.text('orderRef')}><option value="">Not about an order</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.id}, {o.lines.map((l) => l.name).join(', ')}</option>)}</Field>}
          <Field as="textarea" rows="5" label="Message" hint="Do not share passwords, OTPs or card details." {...f.text('message')} />
          <Submit f={f}>Send support request</Submit>
        </form>
      )}
      <p className="small">For a Physics doubt, <Link to="/ask-agarwal-sir/submit">ask Agarwal Sir</Link>.</p>
      {list.data?.length > 0 && <Section title="Your requests">{list.data.map((x) => <Thread key={x.id} item={x} reload={list.reload} />)}</Section>}
    </>
  )
}
