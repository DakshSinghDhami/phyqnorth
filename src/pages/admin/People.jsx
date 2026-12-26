import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { Button, Check, Empty, Field, Loaded, Notice, Submit, date, dateTime, rules, useAction, useForm } from '../../components/ui.jsx'
import { paise } from '../../data/catalogue.js'
import { api, useApi } from '../../lib/api.js'
import { useStore } from '../../lib/store.jsx'
import { Confirm, Head, SearchBox } from './parts.jsx'

export function Students() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const list = useApi(`/admin/students?${new URLSearchParams({ q })}`)
  return (
    <>
      <Head title="Students" />
      <SearchBox label="Name, email, mobile or student number" value={q} onSearch={(x) => setParams(x ? { q: x } : {})} />
      <Loaded from={list}>{(items) => items.length ? <ul className="records">{items.map((s) => <li key={s.id}><div><h3><Link to={`/admin/students/${s.id}`}>{s.name}</Link></h3><p>{s.email}, {s.mobile}. {s.status}. Joined {date(s.created_at)}.</p></div><span className="tag">{s.disabled ? 'Closed' : s.paid ? `${s.paid} paid` : 'Free account'}</span></li>)}</ul> : <Empty>No students found.</Empty>}</Loaded>
    </>
  )
}

export function Student() {
  const { id } = useParams()
  const { user } = useStore()
  const data = useApi(`/admin/students/${id}`)
  return (
    <Loaded from={data}>{(s) => (
      <>
        <Head title={s.name} />
        <dl className="review">
          <div><dt>Contact</dt><dd>{s.email}, {s.mobile}</dd></div><div><dt>Academic status</dt><dd>{s.status}{s.minor && ', under 18'}</dd></div>
          <div><dt>Joined</dt><dd>{date(s.created_at)}, {s.id}</dd></div><div><dt>Consent</dt><dd>Terms {s.consent_version}, {date(s.consent_at)}. News by email: {s.marketing ? 'yes' : 'no'}.</dd></div>
        </dl>
        <section className="dash-sec"><h2>Offerings</h2>{s.owned.length ? <ul className="records">{s.owned.map((l) => <li key={l.id}><div><h3>{l.name}</h3><p>{l.label}{l.batch && `. ${l.batch}`}{l.expires && `. Until ${date(l.expires)}`}</p></div><span className={`tag tag-${l.access}`}>{l.access}</span></li>)}</ul> : <p>Nothing purchased.</p>}</section>
        <section className="dash-sec"><h2>Orders</h2>{s.orders.length ? <ul className="records">{s.orders.map((o) => <li key={o.id}><div><h3><Link to={`/admin/orders/${o.id}`}>{o.id}</Link></h3><p>{date(o.createdAt)}. {paise(o.total)}</p></div><span className="tag">{o.status}</span></li>)}</ul> : <p>No orders.</p>}</section>
        {s.attempts.length > 0 && <section className="dash-sec"><h2>Tests</h2><ul className="records">{s.attempts.map((a) => <li key={a.id}><div><h3>{a.title}</h3><p>{a.submitted_at ? date(a.submitted_at) : 'In progress'}</p></div>{a.submitted_at && <span>{a.score} of {a.max_score}</span>}</li>)}</ul></section>}
        {s.enquiries.length > 0 && <section className="dash-sec"><h2>Enquiries</h2><ul className="records">{s.enquiries.map((e) => <li key={e.id}><div><h3>{e.id}</h3><p>{e.message.slice(0, 160)}</p></div><span className="tag">{e.status}</span></li>)}</ul></section>}
        {user.can.includes('students') && <Confirm kind="secondary" label={s.disabled ? 'Open this account again' : 'Close this account'} question={s.disabled ? 'Let this student sign in again?' : 'Sign this student out and stop them signing in?'} onYes={async () => { await api(`/admin/students/${id}/disabled`, { disabled: !s.disabled }); await data.reload() }} />}
      </>
    )}</Loaded>
  )
}

// ---------- Prices and enrolment ----------

export function Offerings() {
  const data = useApi('/admin/catalogue')
  return (
    <>
      <Head title="Prices and enrolment">Mark an offering ready once its details, batches and delivery are confirmed. Until then real payments cannot be taken for it.</Head>
      <Loaded from={data}>{(d) => d.offerings.map((o) => <Offering key={o.id} o={o} reload={data.reload} />)}</Loaded>
    </>
  )
}
function Offering({ o, reload }) {
  const { refreshSite } = useStore()
  const [saved, setSaved] = useState(null)
  const f = useForm({ ready: o.ready, access_days: o.accessDays ?? '', pending: o.pending.join('\n'), ...Object.fromEntries(o.variants.map((v) => [v.sku, String(v.price)])) })
  return (
    <details className="order">
      <summary><span><b>{o.name}</b> {o.variants.map((v) => `₹${v.price.toLocaleString('en-IN')}`).join(', ')}</span><span className={`tag ${o.ready ? 'tag-ready' : ''}`}>{o.ready ? 'Ready' : 'Not ready'}</span></summary>
      <form className="form narrow-form" noValidate onChange={() => setSaved(null)} onSubmit={f.submit(async (v) => {
        setSaved(await api(`/admin/catalogue/${o.id}`, { ready: v.ready, access_days: v.access_days, pending: v.pending.split('\n'), prices: Object.fromEntries(o.variants.map((x) => [x.sku, v[x.sku]])) }))
        await Promise.all([reload(), refreshSite()])
      })}>
        {o.variants.map((v) => <Field key={v.sku} label={`${v.label}: price in rupees before GST`} inputMode="numeric" {...f.text(v.sku)} />)}
        <Field label="Days of access after payment" optional hint="Leave empty for no end date." inputMode="numeric" {...f.text('access_days')} />
        <Field as="textarea" rows="4" label="Still to be announced" optional hint="One on each line. Shown to visitors while the offering is not ready." {...f.text('pending')} />
        <Check label="Ready: open for enrolment and give access after payment" {...f.box('ready')} />
        {o.printed && <p className="small">Printed notes also need a courier charge in <Link to="/admin/settings">Site settings</Link>.</p>}
        {o.id === 'premium-offline-classes' && <p className="small">Classroom places also need an open batch with a venue under <Link to="/admin/batches">Batches</Link>.</p>}
        <Submit f={f}>Save</Submit>
        <div role="status">{saved && <Notice tone="good">Saved.{saved.opened > 0 && ` ${saved.opened} waiting ${saved.opened === 1 ? 'student now has' : 'students now have'} access.`}</Notice>}</div>
      </form>
    </details>
  )
}

export function Settings() {
  const data = useApi('/admin/settings')
  return <><Head title="Site settings">Anything left empty stays hidden on the website.</Head><Loaded from={data}>{(d) => <SettingsForm d={d} />}</Loaded></>
}
const contactFields = [['phone', 'Phone'], ['whatsapp', 'WhatsApp number, with country code'], ['email', 'Email'], ['hours', 'Hours'], ['address', 'Address']]
const socialFields = [['youtube', 'YouTube'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['linkedin', 'LinkedIn']]
function SettingsForm({ d }) {
  const { refreshSite } = useStore()
  const [saved, setSaved] = useState(false)
  const f = useForm({ ...Object.fromEntries([...contactFields.map(([k]) => [k, d.contact[k] ?? '']), ...socialFields.map(([k]) => [k, d.social[k] ?? ''])]), questionLimit: d.questionLimit, courier: d.courier == null ? '' : d.courier / 100, courierExclude: d.courierExclude, responseTarget: d.responseTarget })
  const pick = (v, fields) => Object.fromEntries(fields.map(([k]) => [k, v[k]]))
  return (
    <form className="form narrow-form" noValidate onChange={() => setSaved(false)} onSubmit={f.submit(async (v) => {
      await api('/admin/settings', { contact: pick(v, contactFields), social: pick(v, socialFields), questionLimit: v.questionLimit, courier: v.courier, courierExclude: v.courierExclude, responseTarget: v.responseTarget })
      await refreshSite()
      setSaved(true)
    })}>
      <h2>Contact details</h2>{contactFields.map(([k, l]) => <Field key={k} label={l} optional {...f.text(k)} />)}
      <h2>Social pages</h2>{socialFields.map(([k, l]) => <Field key={k} label={`${l} link`} type="url" optional {...f.text(k)} error={f.errors.social} />)}
      <h2>Ask Agarwal Sir</h2>
      <Field label="Open questions allowed on a free account" inputMode="numeric" {...f.text('questionLimit')} />
      <Field label="Response time to show" optional hint="For example, within 3 working days. Leave empty to promise nothing." {...f.text('responseTarget')} />
      <h2>Printed notes</h2>
      <Field label="Courier charge for each order, in rupees" optional hint="The final amount the student pays, with any tax. Printed notes cannot be sold for real until this is set." inputMode="decimal" {...f.text('courier')} />
      <Field as="textarea" rows="2" label="PIN codes you cannot deliver to" optional hint="Separate them with commas. The first digits cover a whole area, for example 744." {...f.text('courierExclude')} />
      <Submit f={f}>Save settings</Submit>
      <div role="status">{saved && <Notice tone="good">Settings saved.</Notice>}</div>
    </form>
  )
}

// ---------- Staff and records ----------

const roleHelp = { editor: 'Writes library items, manages classes, notes and tests', reviewer: 'Reviews library items and answers questions', publisher: 'Reviews and publishes, manages classes, notes and tests', support: 'Enquiries, orders and dispatch', finance: 'Orders, refunds, invoices and reports', admin: 'Everything' }
export function Staff() {
  const data = useApi('/admin/staff')
  const { user } = useStore()
  const act = useAction()
  const f = useForm({ name: '', email: '', role: '', password: '' }, () => ({ name: rules.required('Enter their full name.'), email: rules.email, role: rules.required('Choose a role.'), password: rules.password }))
  const change = (s, patch) => act.run(async () => { await api('/admin/staff', { id: s.id, role: s.role, disabled: s.disabled, ...patch }); await data.reload() })
  return (
    <>
      <Head title="Staff" />
      <Loaded from={data}>{(d) => (
        <>
          <ul className="records">{d.staff.map((s) => (
            <li key={s.id}><div><h3>{s.name}</h3><p>{s.email}. {roleHelp[s.role]}.</p></div><span className="tag">{s.disabled ? 'Closed' : s.role}</span>
              {s.id !== user.id && <div className="actions"><Field as="select" label="Role" value={s.role} disabled={act.busy} onChange={(e) => change(s, { role: e.target.value })}>{d.roles.map((r) => <option key={r}>{r}</option>)}</Field><Button kind="quiet" disabled={act.busy} onClick={() => change(s, { disabled: !s.disabled })}>{s.disabled ? 'Open again' : 'Close account'}</Button></div>}
            </li>
          ))}</ul>
          {act.problem}
          <form className="form narrow-form" noValidate onSubmit={f.submit(async (v) => { await api('/admin/staff', v); f.setValues({ name: '', email: '', role: '', password: '' }); await data.reload() })}>
            <h2>Add a staff member</h2>
            <Field label="Full name" {...f.text('name')} /><Field label="Email" type="email" {...f.text('email')} />
            <Field as="select" label="Role" {...f.text('role')}><option value="">Choose</option>{d.roles.map((r) => <option key={r} value={r}>{r}: {roleHelp[r]}</option>)}</Field>
            <Field label="First password" hint="Give it to them privately. They can change it under My profile." autoComplete="off" {...f.text('password')} />
            <Submit f={f}>Add staff member</Submit>
          </form>
        </>
      )}</Loaded>
    </>
  )
}

const reports = [['orders', 'Orders and access', 'One row for each item, with GST and delivery status'], ['payments', 'Payments', 'Every attempt with the provider’s reference'], ['dispatch', 'Printed notes', 'Addresses and tracking'], ['enquiries', 'Enquiries', 'Everything from the contact form and support'], ['students', 'Students', 'Accounts and consent records']]
export const Reports = () => (
  <>
    <Head title="Reports">Files open in Excel or Google Sheets. They hold personal details, so keep them private. Each download is recorded.</Head>
    <ul className="records">{reports.map(([id, title, text]) => <li key={id}><div><h3>{title}</h3><p>{text}</p></div><a className="btn btn-secondary" href={`/api/admin/export/${id}`} download>Download<span className="sr"> {title}</span></a></li>)}</ul>
  </>
)

export function Records() {
  const log = useApi('/admin/audit')
  const mail = useApi('/admin/emails')
  return (
    <>
      <Head title="Activity">What staff changed, and what the site emailed.</Head>
      <section className="dash-sec"><h2>Emails</h2><Loaded from={mail}>{(items) => items.length ? <ul className="records">{items.slice(0, 30).map((m) => <li key={m.id}><div><h3>{m.subject}</h3><p>{m.recipient}, {dateTime(m.created_at)}</p></div><span className={`tag ${m.status === 'sent' ? 'tag-ready' : m.status === 'failed' ? 'tag-failed' : ''}`}>{m.status}</span>{m.error && <p>{m.error}</p>}</li>)}</ul> : <p>No emails yet.</p>}</Loaded></section>
      <section className="dash-sec"><h2>Changes by staff</h2><Loaded from={log}>{(items) => <ul className="records">{items.map((a) => <li key={a.id}><div><h3>{a.action}</h3><p>{[a.target, a.detail].filter(Boolean).join('. ')}</p></div><span className="small">{a.staff}, {dateTime(a.created_at)}</span></li>)}</ul>}</Loaded></section>
    </>
  )
}
