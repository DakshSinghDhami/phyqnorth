import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button, Empty, Field, Loaded, Notice, Submit, date, dateTime, rules, useAction, useForm } from '../../components/ui.jsx'
import { offerings, paise } from '../../data/catalogue.js'
import { api, upload, useApi } from '../../lib/api.js'
import { useStore } from '../../lib/store.jsx'
import { Lines } from '../Enrol.jsx'
import { Head, SearchBox, Tabs } from './parts.jsx'

const statusLabel = { created: 'Not paid', pending: 'Being verified', failed: 'Failed', paid: 'Paid', partial: 'Wrong amount', refunded: 'Refunded', abandoned: 'Abandoned' }
const tone = { paid: 'ready', pending: 'pending', partial: 'failed', failed: 'failed' }

export function OrderList() {
  const { user } = useStore()
  const [params, setParams] = useSearchParams()
  const [view, q] = [params.get('view') ?? 'all', params.get('q') ?? '']
  const list = useApi(`/admin/orders?${new URLSearchParams({ view, q })}`)
  const [adding, setAdding] = useState(false)
  return (
    <>
      <Head title="Orders" />
      <Tabs items={[['all', 'All'], ['paid', 'Paid'], ['provisioning', 'Waiting for access'], ['dispatch', 'Dispatch'], ['exceptions', 'Payments to check'], ['unpaid', 'Not paid'], ['refunded', 'Refunded']]} />
      <SearchBox label="Order, name, email or mobile" value={q} onSearch={(x) => setParams({ view, ...(x && { q: x }) })} />
      {user.can.includes('payments') && (adding ? <OfflinePayment onClose={() => setAdding(false)} /> : <Button kind="secondary" onClick={() => setAdding(true)}>Record an offline payment</Button>)}
      <Loaded from={list}>{(items) => items.length ? (
        <ul className="records">{items.map((o) => (
          <li key={o.id}>
            <div><h3><Link to={`/admin/orders/${o.id}`}>{o.id}</Link></h3><p>{o.student.name}. {o.lines.map((l) => `${l.name}, ${l.label}`).join('. ')}</p><p>{dateTime(o.createdAt)}. <b>{paise(o.total)}</b></p></div>
            <span className={`tag tag-${tone[o.status]}`}>{statusLabel[o.status]}</span>
          </li>
        ))}</ul>
      ) : <Empty>No orders here.</Empty>}</Loaded>
    </>
  )
}

function OfflinePayment({ onClose }) {
  const nav = useNavigate()
  const f = useForm({ student: '', sku: '', batch: '', reference: '' }, () => ({ student: rules.required('Enter the student’s registered email or mobile number.'), sku: rules.required('Choose an option.'), reference: rules.required('Enter the receipt or bank reference.') }))
  const o = offerings.find((x) => x.variants.some((v) => v.sku === f.values.sku))
  return (
    <form className="form panel" noValidate onSubmit={f.submit(async (v) => nav(`/admin/orders/${(await api('/admin/orders', v)).id}`))}>
      <h2>Record an offline payment</h2>
      <p>Use this for cash or a bank transfer you have already received. The student gets access and a confirmation.</p>
      <Field label="Student’s registered email or mobile number" {...f.text('student')} />
      <Field as="select" label="Paid for" {...f.text('sku')}><option value="">Choose</option>{offerings.flatMap((x) => x.variants.map((v) => <option key={v.sku} value={v.sku}>{x.name}, {v.label}</option>))}</Field>
      {o?.batches?.length > 0 && <Field as="select" label="Batch" {...f.text('batch')} error={f.errors[`batch-${o.id}`]}><option value="">Choose</option>{o.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Field>}
      <Field label="Receipt or bank reference" {...f.text('reference')} />
      <Submit f={f}>Record payment</Submit>
      <Button kind="quiet" onClick={onClose}>Cancel</Button>
    </form>
  )
}

export function OrderDetail() {
  const { id } = useParams()
  const { user } = useStore()
  const data = useApi(`/admin/orders/${id}`)
  const act = useAction()
  const may = (x) => user.can.includes(x)
  const send = (path, body = {}) => act.run(async () => { await api(path, body); await data.reload() })
  const refund = useForm({ note: '' }, () => ({ note: rules.required('Enter the refund reference and reason.') }))
  return (
    <>
      <Head title={`Order ${id}`} />
      <Loaded from={data}>{(o) => (
        <>
          <dl className="review">
            <div><dt>Status</dt><dd>{statusLabel[o.status]}{o.paidAt && `, ${dateTime(o.paidAt)}`}</dd></div>
            <div><dt>Student</dt><dd><Link to={`/admin/students/${o.student.id}`}>{o.student.name}</Link>, {o.student.email}, {o.student.mobile}</dd></div>
            {o.details.payerName && <div><dt>Payer</dt><dd>{o.details.payerName}, {o.details.payerEmail}, {o.details.payerMobile}</dd></div>}
            {o.details.address && <div><dt>Deliver to</dt><dd>{o.details.address}, {o.details.city}, {o.details.region} {o.details.pin}</dd></div>}
            {o.invoiceNo && <div><dt>Receipt number</dt><dd>{o.invoiceNo}</dd></div>}
            {o.note && <div><dt>Note</dt><dd>{o.note}</dd></div>}
          </dl>
          <Lines t={o} />
          {act.problem}
          {o.status === 'paid' && <section className="dash-sec"><h2>Access and delivery</h2><ul className="records">{o.lines.map((l) => <Line key={l.id} l={l} batches={o.batches.filter((b) => b.offering === l.offering)} may={may} reload={data.reload} send={send} busy={act.busy} />)}</ul></section>}
          <section className="dash-sec"><h2>Payments</h2>
            {o.payments.length ? <ul className="records">{o.payments.map((p) => <li key={p.id}><div><h3>{p.provider_payment ?? p.id}</h3><p>{p.provider}, {dateTime(p.created_at)}</p></div><span>{paise(p.amount)} {p.currency}, {p.status}</span>{p.status === 'duplicate' && <p>This order was already paid. Return this payment at the provider.</p>}{p.status === 'mismatch' && <p>The amount does not match the order, so access was not opened.</p>}</li>)}</ul> : <p>No payment was started.</p>}
            <div className="actions after-form">
              {['created', 'pending', 'failed', 'abandoned'].includes(o.status) && <Button kind="secondary" disabled={act.busy} onClick={() => send(`/admin/orders/${id}/check`)}>Ask the provider again</Button>}
              {may('payments') && o.paidAt && <Upload label={o.invoiceFile ? 'Replace GST invoice' : 'Upload GST invoice'} accept=".pdf" onDone={async (file) => { await api(`/admin/orders/${id}/invoice`, { file }); await data.reload() }} />}
            </div>
          </section>
          {may('payments') && ['paid', 'partial'].includes(o.status) && (
            <section className="dash-sec"><h2>Refund</h2>
              <p>First return the money at the payment provider. Then record it here, which closes the student’s access to this order.</p>
              <form className="form narrow-form after-form" noValidate onSubmit={refund.submit(async (v) => { await api(`/admin/orders/${id}/refund`, v); await data.reload() })}>
                <Field label="Refund reference and reason" {...refund.text('note')} />
                <Submit f={refund} kind="secondary">Record refund and close access</Submit>
              </form>
            </section>
          )}
        </>
      )}</Loaded>
    </>
  )
}

export function Upload({ label, accept = '.pdf,.jpg,.jpeg,.png', onDone }) {
  const act = useAction()
  return (
    <span>
      <label className={`btn btn-secondary file-btn ${act.busy ? 'is-busy' : ''}`}>{act.busy ? 'Uploading…' : label}
        <input type="file" className="sr" accept={accept} disabled={act.busy} onChange={(e) => { const file = e.target.files[0]; e.target.value = ''; if (file) act.run(async () => onDone(await upload('/admin/uploads', file), file)) }} />
      </label>
      {act.problem}
    </span>
  )
}

function Line({ l, batches, may, reload, send, busy }) {
  const f = useForm({ dispatch: l.dispatch ?? 'waiting', courier: l.courierName ?? '', tracking: l.tracking ?? '' })
  return (
    <li>
      <div><h3>{l.name}</h3><p>{l.label}{l.batch && `. ${l.batch.name}`}{l.expiresAt && `. Until ${date(l.expiresAt)}`}{l.ticket && `. Ticket ${l.ticket}`}</p></div>
      <span className={`tag tag-${l.access}`}>{l.printed ? l.dispatch : l.access}</span>
      {l.access === 'pending' && (may('dispatch') || may('payments')) && <div><Button disabled={busy} onClick={() => send(`/admin/lines/${l.id}/access`)}>Open access now</Button></div>}
      {batches.length > 0 && (may('dispatch') || may('academics')) && <div><Field as="select" label="Batch" value={l.batch?.id ?? ''} onChange={(e) => send(`/admin/lines/${l.id}/batch`, { batch: e.target.value })}><option value="" disabled>Not assigned</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Field></div>}
      {l.printed && may('dispatch') && (
        <form className="form line-form" noValidate onSubmit={f.submit(async (v) => { await api(`/admin/lines/${l.id}/dispatch`, v); await reload() })}>
          <Field as="select" label="Delivery" {...f.text('dispatch')}><option value="waiting">Waiting</option><option value="dispatched">Dispatched</option><option value="delivered">Delivered</option><option value="exception">Problem or delay</option></Field>
          <Field label="Courier" optional {...f.text('courier')} />
          <Field label="Tracking reference" {...f.text('tracking')} />
          <Submit f={f} kind="secondary">Save delivery</Submit>
        </form>
      )}
    </li>
  )
}

export function CheckIn() {
  const [seen, setSeen] = useState(null)
  const f = useForm({ ticket: '' }, () => ({ ticket: rules.required('Enter the ticket code.') }))
  return (
    <>
      <Head title="Classroom check-in">Scan the student’s QR code with a scanner, or type the code under it.</Head>
      <form className="form narrow-form" noValidate onSubmit={f.submit(async (v) => { setSeen(null); setSeen(await api('/admin/check-in', v)); f.setValues({ ticket: '' }) })}>
        <Field label="Ticket code" autoFocus autoComplete="off" {...f.text('ticket')} />
        <Submit f={f}>Check in</Submit>
      </form>
      <div role="status">{seen && <Notice tone={seen.before ? 'warn' : 'good'} title={seen.before ? 'Already checked in' : 'Checked in'}>{seen.student}{seen.batch && `, ${seen.batch}`}{seen.before && `. First seen ${dateTime(seen.before)}.`}</Notice>}</div>
    </>
  )
}
