/* The student dashboard: a few calm screens, each with one main thing to do. */
import { createContext, useContext, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Bell, Bookmark, BookOpen, ClipboardCheck, Ellipsis, GraduationCap, LayoutDashboard, LifeBuoy, LogOut, MessageCircleQuestionMark, Receipt, User, X } from 'lucide-react'
import Cover from '../components/Cover.jsx'
import Seo from '../components/Seo.jsx'
import { Button, Check, Field, Loaded, Notice, Submit, date, dateTime, rules, useAction, useForm } from '../components/ui.jsx'
import { offeringCards, paise, priceRange } from '../data/catalogue.js'
import { getChapter, getResource, resources, types } from '../data/resources.js'
import { site } from '../data/site.js'
import { api, useApi } from '../lib/api.js'
import { useStore } from '../lib/store.jsx'
import { CodeForm, statuses } from './Access.jsx'
import { Lines } from './Enrol.jsx'

const study = [
  ['Overview', '/student', LayoutDashboard], ['My Courses', '/student/courses', GraduationCap], ['My Tests', '/student/tests', ClipboardCheck], ['My Notes', '/student/notes', BookOpen],
  ['My Questions', '/student/my-questions', MessageCircleQuestionMark], ['Saved Resources', '/student/saved-resources', Bookmark],
]
const account = [['My Orders', '/student/orders', Receipt], ['Notifications', '/student/notifications', Bell], ['My Profile', '/student/profile', User], ['Support', '/student/support', LifeBuoy]]

const Learning = createContext(null)
/** Classes, tests and notes. Loaded once for all dashboard screens and renewed as the student moves around. */
export const useLearning = () => useContext(Learning)

const Item = ({ item: [label, to, Icon], unread, short }) => (
  <li><NavLink end={to === '/student'} to={to}><Icon size={20} aria-hidden="true" /><span>{short ?? label}</span>{label === 'Notifications' && unread > 0 && <span className="count" aria-label={`, ${unread} new`}>{unread}</span>}</NavLink></li>
)
const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

export function StudentLayout() {
  const { user, signOut, unread } = useStore()
  const { pathname } = useLocation()
  const learning = useApi('/learning')
  const { reload } = learning
  const [more, setMore] = useState(false)
  useEffect(() => { setMore(false); reload() }, [pathname, reload])
  return (
    <div className="desk">
      <div className="wide desk-grid">
        <aside className="side">
          <div className="side-who"><span className="avatar" aria-hidden="true">{initials(user.name)}</span><p><b>{user.name}</b>{user.status}</p></div>
          <nav aria-label="Student account">
            <ul>{study.map((i) => <Item key={i[1]} item={i} />)}</ul>
            <ul>{account.map((i) => <Item key={i[1]} item={i} unread={unread} />)}
              <li><button type="button" onClick={signOut}><LogOut size={20} aria-hidden="true" /><span>Sign out</span></button></li>
            </ul>
          </nav>
        </aside>
        <div className="desk-main"><Learning value={learning}><Outlet /></Learning></div>
      </div>
      <nav className="dock" aria-label="Student account">
        {more && <ul className="dock-more" id="dock-more">{[...study.slice(4), ...account].map((i) => <Item key={i[1]} item={i} unread={unread} />)}<li><button type="button" onClick={signOut}><LogOut size={20} aria-hidden="true" /><span>Sign out</span></button></li></ul>}
        <ul className="dock-bar">
          {study.slice(0, 4).map((i, k) => <Item key={i[1]} item={i} short={['Home', 'Courses', 'Tests', 'Notes'][k]} />)}
          <li><button type="button" aria-expanded={more} aria-controls="dock-more" onClick={() => setMore(!more)}>{more ? <X size={20} aria-hidden="true" /> : <Ellipsis size={20} aria-hidden="true" />}<span>More</span>{unread > 0 && !more && <span className="dot" aria-label=", new notifications" />}</button></li>
        </ul>
      </nav>
    </div>
  )
}

// ---------- Parts ----------

const Head = ({ title, children, action }) => <><Seo title={title} noindex /><header className="desk-head"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{action}</header></>
const Section = ({ title, more, children }) => <section className="desk-sec"><header><h2>{title}</h2>{more && <Link to={more[1]}>{more[0]}</Link>}</header>{children}</section>
/** Shown when there is nothing yet: a picture, one sentence and the next step. */
const Blank = ({ about, offering, title, children, action }) => (
  <div className="tile blank"><Cover about={about} offering={offering} /><div><h2>{title}</h2><p>{children}</p>{action}</div></div>
)
/** A card with a picture on top. The whole card opens the link. */
function Tile({ about, offering, title, meta, to, href, foot, label }) {
  const inside = <><Cover about={about ?? title} offering={offering} /><div className="tile-text">{label && <small>{label}</small>}<h3>{title}</h3>{meta && <p>{meta}</p>}</div>{foot && <div className="tile-foot">{foot}</div>}</>
  return <li>{to ? <Link className="tile" to={to}>{inside}</Link> : href ? <a className="tile" href={href} target="_blank" rel="noreferrer">{inside}</a> : <div className="tile">{inside}</div>}</li>
}
/** Two or three views of one screen. The choice is part of the address, so Back works. */
function useTabs(list) {
  const [query, setQuery] = useSearchParams()
  const at = list.some(([id]) => id === query.get('show')) ? query.get('show') : list[0][0]
  const bar = list.length > 1 && <div className="seg" role="group" aria-label="Show">{list.map(([id, label, n]) => <button key={id} type="button" aria-pressed={id === at} onClick={() => setQuery({ show: id }, { replace: true, preventScrollReset: true })}>{label}{n > 0 && <span>{n}</span>}</button>)}</div>
  return [at, bar]
}

const accessText = { pending: 'Opens soon', ready: 'Active', expired: 'Expired', revoked: 'Closed' }
const levelName = { xi: 'Class XI', xii: 'Class XII' }
const orderStatus = { created: 'Payment not started', pending: 'Payment being verified', partial: 'Payment being checked', failed: 'Payment not completed', paid: 'Paid', refunded: 'Refunded', abandoned: 'Closed without payment' }
const orderTone = { pending: 'pending', partial: 'pending', failed: 'failed', paid: 'paid' }
/** The three kinds of purchase in the student menu, by the first letters of the option code. */
const kinds = { courses: /^(NPC|FP|POC)/, tests: /^NTS/, notes: /^(DN|PN)/ }
const useOwned = (kind) => useStore().owned.filter((l) => kinds[kind].test(l.sku))

const time = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
function dayName(t) {
  const days = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000)
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : new Date(t).toLocaleDateString('en-IN', { weekday: 'long' })
}
const endOf = (c) => new Date(c.startsAt).getTime() + c.minutes * 60000
const isOver = (c) => endOf(c) < Date.now()

// ---------- Overview ----------

export function Dashboard() {
  const { user, owned, questions, orders } = useStore()
  const waiting = orders.find((o) => o.status === 'pending' || o.status === 'partial')
  const unpaid = orders.find((o) => o.status === 'created' || o.status === 'failed')
  const main = owned.find((l) => kinds.courses.test(l.sku))
  return (
    <>
      <Head title={`Welcome, ${user.name.split(' ')[0]}`}>{main ? [main.name, main.batch?.name].filter(Boolean).join(', ') : 'Your Physics learning space'}</Head>
      {waiting && <Notice tone="warn" title={`Order ${waiting.id} is waiting for payment verification.`}>Avoid paying again until it is resolved. <Link to={`/enrol/payment-pending?order=${waiting.id}`}>Check order status</Link></Notice>}
      {!waiting && unpaid && <Notice title={`Order ${unpaid.id} is not paid yet.`}><Link to={`/enrol/payment?order=${unpaid.id}`}>Continue to payment</Link></Notice>}
      <Loaded from={useLearning()}>{(d) => (owned.length ? <Today d={d} question={questions[0]} /> : <FreeStart question={questions[0]} />)}</Loaded>
    </>
  )
}

const onePerChapter = (list) => list.filter((m, i) => list.findIndex((x) => (x.chapter ?? x.title) === (m.chapter ?? m.title)) === i)

function Today({ d, question }) {
  const coming = d.classes.filter((c) => !isOver(c) && !c.cancelled)
  const [next, ...later] = coming
  const paper = d.tests.find((t) => t.state === 'resume') ?? d.tests.find((t) => t.state === 'open')
  const daily = resources.filter((r) => r.type === 'question-of-the-day')
  const today = daily[Math.floor(Date.now() / 86400000) % daily.length]
  return (
    <>
      {next ? <NextClass c={next} early={d.joinEarly} /> : (
        <div className="tile next"><div><small>Next class</small><h2>No class is scheduled yet</h2><p>New classes appear here as soon as they are added.</p></div><Cover offering="premium-offline-classes" tone="navy" /></div>
      )}
      <div className="desk-pair">
        <Section title="Coming up" more={['All classes', '/student/courses']}>
          {later.length ? <ClassList items={later.slice(0, 3)} early={d.joinEarly} /> : <p className="tile quiet">Nothing else is scheduled.</p>}
        </Section>
        <Section title="Practise" more={['All tests', '/student/tests']}>
          {paper ? (
            <ul className="tiles one"><Tile offering="neet-test-series" about="" title={paper.title} meta={`${paper.count} questions, ${paper.minutes} minutes`} to={`/student/tests/${paper.id}`} foot={<b>{paper.state === 'resume' ? 'Continue test' : 'Start test'}</b>} /></ul>
          ) : <ul className="tiles one"><Tile label="Question of the day" about={today.chapter} title={today.title} meta={today.summary} to={today.path} foot={<b>Try it</b>} /></ul>}
        </Section>
      </div>
      {d.materials.length > 0 && <Section title="Continue studying" more={['All notes', '/student/notes']}><ul className="tiles">{onePerChapter(d.materials).slice(0, 3).map((m) => <Material key={m.id} m={m} />)}</ul></Section>}
      <Section title="Your latest question" more={['All questions', '/student/my-questions']}>
        {question ? <ul className="stackup"><Ask q={question} brief /></ul> : <AskCard />}
      </Section>
    </>
  )
}

/** The dashboard of a free account: things to study today, then the paid options. */
function FreeStart({ question }) {
  const pick = ['concepts', 'faster-calculations', 'question-of-the-day'].map((t) => resources.find((r) => r.type === t)).filter(Boolean)
  return (
    <>
      <div className="tile next"><div><small>Your free account is ready</small><h2>Start with one idea today</h2><p>Concepts, faster calculations and a daily question are free.</p><Button kind="light" to="/physics-universe">Study for free</Button></div><Cover about="circular" tone="navy" /></div>
      <Section title="Free for you" more={['Physics Universe', '/physics-universe']}><ul className="tiles">{pick.map((r) => <Resource key={r.slug} r={r} />)}</ul></Section>
      <Offers title="When you want more" />
      <Section title="Stuck on a question?">{question ? <ul className="stackup"><Ask q={question} brief /></ul> : <AskCard />}</Section>
    </>
  )
}
const AskCard = () => <div className="tile quiet split-row"><p>Ask Agarwal Sir. Show what you tried and where you got stuck.</p><Button kind="secondary" to="/ask-agarwal-sir/submit">Ask a question</Button></div>
const Offers = ({ title, only }) => (
  <Section title={title} more={['Compare all', '/offerings']}><ul className="tiles">{offeringCards.filter((o) => !only || only.includes(o.id)).slice(0, 3).map((o) => <Tile key={o.id} offering={o.id === 'physics-notes' ? 'digital-notes' : o.id} about="" title={o.name} meta={o.short} to={o.path} foot={<b>{priceRange(o)}<i> + GST</i></b>} />)}</ul></Section>
)

// ---------- Classes ----------

/** Opens a class or a recording. The link itself is handed out by the server at that moment. */
function useOpen() {
  const act = useAction()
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
  return [open, act.problem]
}
/** Keeps the Join button in step with the clock. */
function useNow() {
  const [now, set] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => set(Date.now()), 30000); return () => clearInterval(t) }, [])
  return now
}
const canJoin = (c, early, now) => c.online && !c.cancelled && now >= new Date(c.startsAt).getTime() - early * 60000 && now <= endOf(c) + 1800000

function NextClass({ c, early }) {
  const [open, problem] = useOpen()
  const now = useNow()
  return (
    <div className="tile next">
      <div>
        <small>Next class{c.sample && ' (sample)'}</small>
        <h2>{c.title}</h2>
        <p>{dayName(c.startsAt)}, {dateTime(c.startsAt).replace(/^\w+,? /, '')}{c.venue ? `. ${c.venue}` : `. ${c.minutes} minutes`}</p>
        {c.online && <Button kind="gold" disabled={!canJoin(c, early, now)} onClick={() => open(c, 'join')}>{canJoin(c, early, now) ? 'Join class' : `Opens ${early} minutes before`}</Button>}
        {problem}
      </div>
      <Cover about={c.title} offering={c.offering} tone="navy" />
    </div>
  )
}

function ClassList({ items, early }) {
  const [open, problem] = useOpen()
  const now = useNow()
  return (
    <>
      <ul className="tile agenda">
        {items.map((c) => (
          <li key={c.id}>
            <time dateTime={c.startsAt}><b>{new Date(c.startsAt).getDate()}</b>{new Date(c.startsAt).toLocaleDateString('en-IN', { month: 'short' })}</time>
            <div><h3>{c.title}</h3><p>{dayName(c.startsAt)}, {time(c.startsAt)}{c.venue && `. ${c.venue}`}{c.sample && '. Sample'}</p></div>
            {c.cancelled ? <span className="tag tag-failed">Cancelled</span>
              : c.recording ? <Button kind="secondary" onClick={() => open(c, 'recording')}>Watch<span className="sr"> the recording of {c.title}</span></Button>
                : canJoin(c, early, now) ? <Button onClick={() => open(c, 'join')}>Join</Button>
                  : isOver(c) && c.attended ? <span className="tag">Attended</span> : null}
          </li>
        ))}
      </ul>
      {problem}
    </>
  )
}

function Ticket({ code, batch, used }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { import('qrcode').then((q) => q.toDataURL(code, { margin: 1, width: 320, color: { dark: '#24396d' } })).then(setSrc) }, [code])
  return (
    <details className="ticket">
      <summary>Show classroom ticket</summary>
      <div>
        {src && <img src={src} width="140" height="140" alt={`QR code for ticket ${code}`} />}
        <div><p><b className="code">{code}</b></p><p>{[batch?.venue, batch?.timings].filter(Boolean).join('. ')}</p><p>{used ? `Checked in on ${dateTime(used)}.` : 'Show this at the venue.'}</p></div>
      </div>
    </details>
  )
}

const accessNote = (l) => l.access === 'pending' ? 'Your payment is verified. This opens here when it is ready; you do not need to pay again.'
  : l.access === 'expired' ? <>Your access ended on {date(l.expiresAt)}. <Link to={`/enrol?select=${l.sku}`}>Buy it again</Link></> : l.expiresAt ? `Open until ${date(l.expiresAt)}.` : null

function Course({ l, classes }) {
  const mine = classes.filter((c) => c.offering === l.offering && !c.cancelled)
  const held = mine.filter(isOver).length
  return (
    <li className="tile course">
      <Cover offering={l.offering} />
      <div>
        <div className="split-row"><h2>{l.name}</h2><span className={`tag tag-${l.access}`}>{accessText[l.access]}</span></div>
        <p>{[l.label, l.batch?.name, l.batch?.timings].filter(Boolean).join('. ')}</p>
        {accessNote(l) && <p>{accessNote(l)}</p>}
        {mine.length > 0 && <div className="meter"><progress max={mine.length} value={held} aria-label="Classes held" /><span>{held} of {mine.length} classes held</span></div>}
        {l.ticket && <Ticket code={l.ticket} batch={l.batch} used={l.checkedInAt} />}
      </div>
    </li>
  )
}

const courseIds = ['neet-physics-course', 'fundamental-physics', 'premium-offline-classes']
export function Courses() {
  const owned = useOwned('courses')
  return (
    <>
      <Head title="My Courses">{owned.length ? 'Join your classes, watch recordings and open study material.' : 'Your classes will appear here once you join a course.'}</Head>
      {owned.length ? <Loaded from={useLearning()}>{(d) => <><ul className="stackup">{owned.map((l) => <Course key={l.id} l={l} classes={d.classes} />)}</ul><CourseTabs d={d} /></>}</Loaded>
        : <Offers title="Choose how you want to learn" only={courseIds} />}
    </>
  )
}
function CourseTabs({ d }) {
  const coming = d.classes.filter((c) => !isOver(c))
  const past = d.classes.filter(isOver).reverse()
  const files = d.materials.filter((m) => courseIds.includes(m.offering))
  const [at, bar] = useTabs([['upcoming', 'Upcoming', coming.length], ['past', 'Past', past.length], ['material', 'Material', files.length]])
  const list = { upcoming: coming, past }[at]
  return (
    <section className="desk-sec" aria-label="Classes and material">
      <h2 className="sr">Classes and material</h2>
      {bar}
      {at === 'material' ? files.length ? <ul className="tiles">{files.map((m) => <Material key={m.id} m={m} />)}</ul> : <p className="tile quiet">Study material appears here as soon as it is added.</p>
        : list.length ? <ClassList items={list} early={d.joinEarly} /> : <p className="tile quiet">{at === 'past' ? 'Finished classes and their recordings appear here.' : 'No class is scheduled yet. New classes appear here as soon as they are added.'}</p>}
    </section>
  )
}

// ---------- Notes ----------

const Material = ({ m }) => <Tile about={`${m.chapter ?? ''} ${m.title}`} offering={m.offering} label={levelName[m.level]} title={m.title} meta={[m.chapter !== m.title && m.chapter, m.description, m.sample && 'Sample'].filter(Boolean).join('. ')} href={`/api/materials/${m.id}/open`} foot={<b>Open</b>} />

const steps = ['waiting', 'dispatched', 'delivered']
const Parcel = ({ l }) => (
  <li className="tile course">
    <Cover offering="printed-notes" />
    <div>
      <h2>{l.name}</h2><p>{l.label}. <Link to={`/student/orders/${l.orderId}`}>Order {l.orderId}</Link></p>
      {l.dispatch === 'exception' ? <p className="warn-text">Your parcel is delayed. We are looking into it.</p>
        : <ol className="track">{['Preparing', 'Dispatched', 'Delivered'].map((s, i) => <li key={s} className={i <= Math.max(0, steps.indexOf(l.dispatch)) ? 'is-done' : undefined}>{s}</li>)}</ol>}
      <p>{l.tracking ? `Tracking reference: ${l.tracking}${l.courierName ? ` (${l.courierName})` : ''}` : 'The tracking reference appears here once your notes are sent.'}</p>
    </div>
  </li>
)

export function Notes() {
  const owned = useOwned('notes')
  const digital = owned.filter((l) => !l.printed)
  return (
    <>
      <Head title="My Notes">{owned.length ? 'Choose a chapter and start reading.' : 'Chapter by chapter Physics notes, digital or printed.'}</Head>
      {!owned.length && <Blank offering="digital-notes" title="No notes yet" action={<Button kind="gold" to="/offerings/physics-notes">See the notes</Button>}>Buy digital or printed notes and they appear here by chapter.</Blank>}
      {owned.some((l) => l.printed) && <ul className="stackup">{owned.filter((l) => l.printed).map((l) => <Parcel key={l.id} l={l} />)}</ul>}
      {digital.filter((l) => l.access !== 'ready').map((l) => <Notice key={l.id} title={`${l.name}, ${l.label}: ${accessText[l.access].toLowerCase()}`}>{accessNote(l)}</Notice>)}
      {digital.some((l) => l.access === 'ready') && <Loaded from={useLearning()}>{(d) => <NoteShelf items={d.materials.filter((m) => m.offering === 'digital-notes')} />}</Loaded>}
    </>
  )
}
function NoteShelf({ items }) {
  const [at, bar] = useTabs(['xi', 'xii'].map((l) => [l, levelName[l], items.filter((m) => m.level === l).length]).filter(([, , n]) => n))
  if (!items.length) return <Blank offering="digital-notes" title="Your notes are on their way">They are listed here as soon as they are published.</Blank>
  return <section className="desk-sec" aria-label="Digital notes"><h2 className="sr">Digital notes</h2>{bar}<ul className="tiles">{items.filter((m) => !m.level || m.level === at).map((m) => <Material key={m.id} m={m} />)}</ul></section>
}

// ---------- Tests ----------

export function Tests() {
  const owned = useOwned('tests')
  const [entry] = owned
  return (
    <>
      <Head title="My Tests">{entry ? 'Take a test, then learn from the solutions.' : 'Timed papers with a full solution to every question.'}</Head>
      {!entry && <Blank offering="neet-test-series" title="No test series yet" action={<Button kind="gold" to="/enrol">See the test series</Button>}>Your papers, scores and solutions appear here.</Blank>}
      {entry && entry.access !== 'ready' && <Notice title={`${entry.name}: ${accessText[entry.access].toLowerCase()}`}>{accessNote(entry)}</Notice>}
      {entry?.access === 'ready' && <Loaded from={useLearning()}>{(d) => <Papers tests={d.tests} />}</Loaded>}
    </>
  )
}
function Papers({ tests }) {
  const todo = tests.filter((t) => ['open', 'resume', 'upcoming'].includes(t.state))
  const taken = tests.flatMap((t) => t.attempts.map((a) => ({ ...a, t }))).sort((a, b) => new Date(b.at) - new Date(a.at))
  if (!tests.length) return <Blank offering="neet-test-series" title="No tests yet">New papers are listed here as soon as they are published.</Blank>
  return (
    <>
      <Section title="To take">
        {todo.length ? <ul className="tiles">{todo.map((t) => (
          <Tile key={t.id} about={t.title.replace(/test/gi, '')} offering="neet-test-series" title={t.title} meta={`${t.count} questions, ${t.minutes} minutes${t.sample ? '. Sample' : ''}`} to={t.state === 'upcoming' ? undefined : `/student/tests/${t.id}`}
            foot={t.state === 'upcoming' ? <span>Opens {dateTime(t.opensAt)}</span> : <b>{t.state === 'resume' ? 'Continue test' : t.attempts.length ? 'Take it again' : 'Start test'}</b>} />
        ))}</ul> : <p className="tile quiet">You have taken every paper. New ones appear here.</p>}
      </Section>
      {taken.length > 0 && (
        <Section title="Results"><ul className="tile agenda">{taken.map((a) => (
          <li key={a.id}>
            {a.released ? <Ring value={a.score} max={a.max} /> : <time><b>?</b></time>}
            <div><h3>{a.t.title}</h3><p>{a.released ? `${a.score} out of ${a.max} marks. ` : 'Result not released yet. '}{date(a.at)}</p></div>
            {a.released && <Button kind="secondary" to={`/student/results/${a.id}`}>Solutions<span className="sr"> for {a.t.title}</span></Button>}
          </li>
        ))}</ul></Section>
      )}
    </>
  )
}
/** A score as part of a circle. */
export function Ring({ value, max, big }) {
  const part = Math.max(0, Math.min(1, max ? value / max : 0))
  return <span className={big ? 'ring-score big-ring' : 'ring-score'} aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" pathLength="1" /><circle cx="20" cy="20" r="17" pathLength="1" strokeDasharray={`${part} 1`} /></svg><b>{Math.round(part * 100)}%</b></span>
}

// ---------- Questions, saved resources, notifications ----------

const Ask = ({ q, brief }) => (
  <li className="tile ask">
    <div className="split-row"><small>{q.chapter}. {date(q.createdAt)}</small><span className={`tag ${q.status === 'Answered' ? 'tag-ready' : 'tag-pending'}`}>{q.status}</span></div>
    <h3>{q.question}</h3>
    {q.answer ? (brief ? <Link to="/student/my-questions">Read the answer</Link> : <div className="answer"><b>Answer</b>{q.answer.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>) : <p>We will tell you here when it is answered.</p>}
    {!brief && q.file && <a href={`/api/questions/${q.id}/file`} target="_blank" rel="noreferrer">Your attachment</a>}
  </li>
)

export function MyQuestions() {
  const { questions } = useStore()
  const button = <Button to="/ask-agarwal-sir/submit">Ask a question</Button>
  return (
    <>
      <Head title="My Questions" action={questions.length > 0 && button}>Your Physics doubts and the answers to them.</Head>
      {questions.length > 0 && <h2 className="sr">Your questions</h2>}
      {questions.length ? <ul className="stackup">{questions.map((q) => <Ask key={q.id} q={q} />)}</ul> : <Blank about="lens" title="Stuck on something?" action={button}>Send the question, show what you tried, and read the answer here.</Blank>}
    </>
  )
}

const Resource = ({ r }) => <Tile about={`${r.chapter ?? ''} ${r.title}`} offering="fundamental-physics" label={types.find((t) => t.id === r.type)?.one ?? 'Answer'} title={r.title} meta={getChapter(r.chapter)?.name} to={r.path} foot={<b>Open</b>} />

export function Saved() {
  const { user } = useStore()
  const items = user.saved.map(getResource).filter(Boolean)
  return (
    <>
      <Head title="Saved Resources">The Physics Universe items you want to return to.</Head>
      {items.length > 0 && <h2 className="sr">Saved items</h2>}
      {items.length ? <ul className="tiles">{items.map((r) => <Resource key={r.slug} r={r} />)}</ul> : <Blank about="energy" title="Nothing saved yet" action={<Button to="/physics-universe">Browse Physics Universe</Button>}>Choose Save on any concept, formula or question to keep it here.</Blank>}
    </>
  )
}

const noteIcon = (link = '') => (link.includes('order') ? Receipt : link.includes('question') ? MessageCircleQuestionMark : link.includes('test') || link.includes('result') ? ClipboardCheck : link.includes('support') ? LifeBuoy : link.includes('notes') ? BookOpen : link ? GraduationCap : Bell)
export function Notifications() {
  const { refresh, unread } = useStore()
  const list = useApi('/notifications')
  // Opening the page counts as reading. The "new" marks stay until the next visit.
  useEffect(() => { if (list.data && unread) api('/notifications/read', {}).then(refresh, () => {}) }, [list.data]) // eslint-disable-line
  return (
    <>
      <Head title="Notifications">Updates about your classes, tests, orders and questions.</Head>
      <Loaded from={list}>{(items) => items.length ? (
        <><h2 className="sr">Latest updates</h2><ul className="tile agenda">{items.map((n) => {
          const Icon = noteIcon(n.link ?? '')
          return <li key={n.id}><span className="chip-icon"><Icon size={20} aria-hidden="true" /></span><div><h3>{n.link ? <Link to={n.link}>{n.title}</Link> : n.title}</h3><p>{n.body && `${n.body}. `}{dateTime(n.at)}</p></div>{!n.read && <span className="tag tag-pending">New</span>}</li>
        })}</ul></>
      ) : <Blank about="pendulum" title="You are up to date">New classes, results and answers are announced here.</Blank>}</Loaded>
    </>
  )
}

// ---------- Orders ----------

export function Orders() {
  const { orders } = useStore()
  const go = { created: ['Continue to payment', '/enrol/payment'], failed: ['Try payment again', '/enrol/payment'], pending: ['Check status', '/enrol/payment-pending'], partial: ['Check status', '/enrol/payment-pending'] }
  return (
    <>
      <Head title="My Orders">What you bought, with receipts.</Head>
      {!orders.length && <Blank offering="neet-physics-course" title="No orders yet" action={<Button kind="gold" to="/enrol">Choose a course or batch</Button>}>Your account is free. You pay only when you choose a course, batch, test series or notes.</Blank>}
      {orders.length > 0 && <ul className="stackup">{orders.map((o) => (
        <li key={o.id} className="tile order-card">
          <div className="split-row"><small>{date(o.createdAt)}. {o.id}</small><span className={`tag tag-${orderTone[o.status]}`}>{orderStatus[o.status]}</span></div>
          <ul>{o.lines.map((l) => <li key={l.id}><Cover offering={l.offering} /><p><b>{l.name}</b>{[l.label, l.batch?.name].filter(Boolean).join(', ')}</p></li>)}</ul>
          <div className="split-row"><b className="num">{paise(o.total)}</b><span className="actions">{go[o.status] && <Button to={`${go[o.status][1]}?order=${o.id}`}>{go[o.status][0]}</Button>}<Button kind="secondary" to={`/student/orders/${o.id}`}>{o.invoiceNo ? 'View receipt' : 'View order'}</Button></span></div>
        </li>
      ))}</ul>}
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
      <div className="tile sheet">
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
      </div>
      <div className="actions no-print">
        {o.invoiceFile && <a className="btn btn-primary" href={`/api/orders/${o.id}/invoice`} target="_blank" rel="noreferrer">Download GST invoice</a>}
        {o.invoiceNo && <Button kind="secondary" onClick={() => window.print()}>Print receipt</Button>}
        <Button kind="quiet" to="/student/support" state={{ orderRef: o.id }}>Get help with this order</Button>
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
      <Head title="My Profile">Keep your details up to date.</Head>
      <form className="tile sheet form" noValidate onChange={() => setSaved(null)} onSubmit={f.submit(async (v) => { await api('/auth/profile', v); await done('profile') })}>
        <Field label="Full name" autoComplete="name" {...f.text('name')} />
        <Field label="Mobile number" type="tel" autoComplete="tel" optional={staff} {...f.text('mobile')} />
        {!staff && <Field as="select" label="Academic status" {...f.text('status')}>{statuses.map((s) => <option key={s}>{s}</option>)}</Field>}
        {!staff && <Check label="Send me study tips and news about new batches. Messages about your orders and classes are always sent." {...f.box('marketing')} />}
        <Submit f={f}>Save changes</Submit>
        <Saver on={saved === 'profile'}>Your changes have been saved.</Saver>
      </form>
      <details className="tile sheet fold" open={!!moving || saved === 'email' || undefined}><summary><span><b>Email</b>{user.email}</span><i>Change</i></summary>
        {moving ? (
          <CodeForm to={moving.email} devCode={moving.devCode} action="Confirm new email" onCode={async (code) => { await api('/auth/email/confirm', { code }); setMoving(null); await done('email') }} />
        ) : (
          <form className="form" noValidate onSubmit={e.submit(async (v) => { const r = await api('/auth/email', v); setSaved(null); setMoving({ email: v.email, ...r }); e.setValues({ email: '', current: '' }) })}>
            <Field label="New email" type="email" autoComplete="email" {...e.text('email')} />
            <Field label="Current password" type="password" autoComplete="current-password" {...e.text('current')} />
            <Submit f={e} kind="secondary">Change email</Submit>
          </form>
        )}
        <Saver on={saved === 'email'}>Your email has been changed.</Saver>
      </details>
      <details className="tile sheet fold"><summary><span><b>Password</b>Used to sign in on any device</span><i>Change</i></summary>
        <form className="form" noValidate onSubmit={p.submit(async (v) => { await api('/auth/password', v); p.setValues({ current: '', password: '' }); await done('password') })}>
          <Field label="Current password" type="password" autoComplete="current-password" {...p.text('current')} />
          <Field label="New password" type="password" hint="At least 8 characters. This signs you out on other devices." autoComplete="new-password" {...p.text('password')} />
          <Submit f={p} kind="secondary">Change password</Submit>
          <Saver on={saved === 'password'}>Your password has been changed.</Saver>
        </form>
      </details>
    </>
  )
}

// ---------- Support ----------

function Thread({ item, reload }) {
  const f = useForm({ text: '' }, () => ({ text: rules.required('Write a message.') }))
  return (
    <details className="tile sheet fold">
      <summary><span><b>{item.data.issue || 'Enquiry'}</b>{item.id}, {date(item.at)}</span><span className={`tag ${item.status === 'Resolved' ? 'tag-ready' : ''}`}>{{ New: 'Received' }[item.status] ?? item.status}</span></summary>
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
      <Head title="Support">Tell us what went wrong and we will reply here.</Head>
      {sent ? <Notice tone="good" title="Your request has been received." role="status"><p>Reference: {sent}. The reply will appear below{site.responseTarget && ` ${site.responseTarget}`}.</p><Button kind="secondary" onClick={() => setSent(null)}>Send another request</Button></Notice> : (
        <form className="tile sheet form" noValidate onSubmit={f.submit(async (v) => { setSent((await api('/support', v)).id); f.setValues({ issue: '', orderRef: '', message: '' }); await list.reload() })}>
          <Field as="select" label="What do you need help with?" {...f.text('issue')}><option value="">Choose</option><option>Payment or order</option><option>Access to an offering</option><option>Classes or tests</option><option>Delivery of printed notes</option><option>My account</option><option>Something else</option></Field>
          {orders.length > 0 && <Field as="select" label="Order" optional {...f.text('orderRef')}><option value="">Not about an order</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.id}, {o.lines.map((l) => l.name).join(', ')}</option>)}</Field>}
          <Field as="textarea" rows="5" label="Message" hint="Do not share passwords, OTPs or card details." {...f.text('message')} />
          <Submit f={f}>Send support request</Submit>
        </form>
      )}
      <p className="small">For a Physics doubt, <Link to="/ask-agarwal-sir/submit">ask Agarwal Sir</Link>.</p>
      {list.data?.length > 0 && <Section title="Your requests"><div className="stackup">{list.data.map((x) => <Thread key={x.id} item={x} reload={list.reload} />)}</div></Section>}
    </>
  )
}
