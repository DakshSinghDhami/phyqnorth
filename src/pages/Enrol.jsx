/*
 * Buying, one small choice at a time: goal, format, class, batch. Then a free account, details,
 * review and payment. The question on screen is part of the address, so the browser's Back button works.
 */
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Atom, BookOpen, ClipboardCheck, GraduationCap, Presentation, Printer, Tablet } from 'lucide-react'
import Seo from '../components/Seo.jsx'
import { Choices, Question } from '../components/Wizard.jsx'
import { Button, Check, Field, Notice, Submit, date, rules, useAction, useForm } from '../components/ui.jsx'
import { getOffering, getVariant, paise, priceRange, rupees, totals } from '../data/catalogue.js'
import { site } from '../data/site.js'
import { api } from '../lib/api.js'
import { openCheckout } from '../lib/checkout.js'
import { canBuy, useStore } from '../lib/store.jsx'

const steps = ['Choose', 'Account', 'Details', 'Review', 'Payment']
const Progress = ({ step }) => (
  <>
    <p className="step-note">Step {step + 1} of {steps.length}: {steps[step]}</p>
    <div className="steps" aria-hidden="true"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
  </>
)

function Shell({ step, title, lede, children, order, side = true }) {
  return (
    <div className="wide enrol">
      <Seo title={title} noindex />
      {step !== undefined && <Progress step={step} />}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      <div className={side ? 'enrol-grid' : ''}>
        <div>{children}</div>
        {side && <Summary order={order} />}
      </div>
    </div>
  )
}

export function Lines({ t }) {
  return (
    <table className="mini-table">
      <tbody>
        {t.lines.map((l) => <tr key={l.sku}><th scope="row">{l.name}<span>{[l.label, l.batch?.name].filter(Boolean).join(', ')}</span></th><td className="num">{paise(l.base)}</td></tr>)}
        <tr className="rule"><th scope="row">Base fee</th><td className="num">{paise(t.base)}</td></tr>
        <tr><th scope="row">GST at 18%</th><td className="num">{paise(t.gst)}</td></tr>
        {t.printed && <tr><th scope="row">Courier</th><td className="num">{t.courierPending ? 'To be confirmed' : paise(t.courier)}</td></tr>}
        <tr className="sum"><th scope="row">{t.courierPending ? 'Total before courier' : 'Total'}</th><td className="num">{paise(t.total)}</td></tr>
      </tbody>
    </table>
  )
}

/** The selection with prices and chosen batches. */
function useSelection() {
  const { basket, batches } = useStore()
  const t = totals(basket, site.courier)
  return { ...t, lines: t.lines.map((l) => ({ ...l, batch: getOffering(l.offering).batches?.find((b) => b.id === batches[l.offering]) })) }
}
/** Offerings in the basket whose batch is not chosen yet, or is no longer available. */
const missingBatch = (t) => t.lines.find((l) => getOffering(l.offering).batches?.length && !(l.batch && l.batch.seatsLeft !== 0))

function Summary({ order }) {
  const mine = useSelection()
  const t = order || mine
  return (
    <aside className="buy" aria-label="Your selection">
      <h2>Your selection</h2>
      <div aria-live="polite">{t.lines.length ? <Lines t={t} /> : <p className="small">Nothing selected yet.</p>}</div>
    </aside>
  )
}

// ---------- Choosing ----------

const goals = [
  { id: 'neet-physics-course', icon: GraduationCap, label: 'Live preparation for NEET', text: 'Guided classes online: NEET Physics Course' },
  { id: 'fundamental-physics', icon: Atom, label: 'Stronger basics', text: 'Chapter by chapter: Fundamental Physics' },
  { id: 'neet-test-series', icon: ClipboardCheck, label: 'Timed practice', text: 'Examination style papers: NEET Test Series' },
  { id: 'premium-offline-classes', icon: Presentation, label: 'Learning in a classroom', text: 'In person: Premium Offline Classes' },
  { id: 'notes', icon: BookOpen, label: 'Notes to study from', text: 'Digital or printed: Physics Notes' },
]
const priceOf = (id) => (id === 'notes' ? `from ${rupees(Math.min(...['digital-notes', 'printed-notes'].flatMap((n) => getOffering(n).variants.map((v) => v.price))))}` : priceRange(getOffering(id)))
const batchText = (b) => [b.startsOn && `Starts ${date(b.startsOn)}`, b.timings, b.venue, b.seatsLeft != null && (b.seatsLeft ? `${b.seatsLeft} seats left` : 'Sold out')].filter(Boolean).join('. ')

export function Select() {
  const { basket, batches, choose, chooseBatch, owned, user, online } = useStore()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const t = useSelection()
  const preset = params.get('select')
  const wanted = getVariant(preset)
  const id = params.get('for')
  const offering = getOffering(id)
  const step = params.get('step') ?? (basket.length ? 'basket' : 'goal')

  const to = (next, forId, replace = false) => setParams({ step: next, ...(forId && { for: forId }) }, { replace })
  const afterClass = (o, replace) => (o.batches?.length ? to('batch', o.id, replace) : to('basket', null, replace))
  const start = (o) => {
    if (!canBuy(o)) return to('closed', o.id)
    if (o.variants.length > 1) return to('class', o.id)
    choose(o.id, o.variants[0].sku)
    afterClass(o)
  }

  // An offering page links here with ?select=SKU, so its questions are already answered.
  useEffect(() => {
    if (!preset) return
    if (!wanted) return setParams({}, { replace: true })
    if (!canBuy(wanted.offering)) return to('closed', wanted.offering.id, true)
    choose(wanted.offering.id, wanted.sku)
    afterClass(getOffering(wanted.offering.id), true)
  }, [preset]) // eslint-disable-line
  if (preset) return null

  const place = { goal: 1, format: 2, class: 2, batch: 3, basket: 4, closed: 2 }[step] ?? 1
  const goBack = () => (window.history.state?.idx > 0 ? nav(-1) : to('goal'))
  const ask = (props, children) => (
    <div className="wrap band wizard-page">
      <Seo title="Select your Academic Offerings" noindex />
      <Question id={step + (id ?? '')} step={place} of={4} onBack={step === 'goal' ? (basket.length ? () => to('basket') : undefined) : step === 'basket' ? undefined : goBack} {...props}>{children}</Question>
    </div>
  )

  if (!online) return ask({ title: 'Enrolment is not available right now', onBack: undefined }, <Notice tone="warn"><p>We cannot load prices and batches at the moment. Please try again shortly.</p><Button kind="secondary" onClick={() => window.location.reload()}>Try again</Button></Notice>)

  if (step === 'closed' && offering) return ask({ title: offering.full ? `${offering.name} is sold out` : `${offering.name} has not opened yet` }, (
    <>
      <p>{offering.full ? 'Leave your details and we will tell you about the next batch.' : 'Leave your details and we will tell you when enrolment opens.'}</p>
      <div className="actions"><Button to={`/contact?type=programme&offering=${offering.id}`}>Send an enquiry</Button><Button kind="secondary" to={offering.path}>View details</Button></div>
    </>
  ))
  if (step === 'format') return ask({ title: 'Digital or printed?', hint: 'You can add the other one later.' }, (
    <Choices label="Format" onPick={(o) => start(getOffering(o))} options={[
      { value: 'digital-notes', icon: Tablet, label: 'Digital', text: 'Study and revise on a device', end: priceRange(getOffering('digital-notes')) },
      { value: 'printed-notes', icon: Printer, label: 'Printed', text: 'On paper, by courier. Courier charges are extra', end: priceRange(getOffering('printed-notes')) },
    ]} />
  ))
  if (step === 'class' && offering) return ask({ title: 'Which class do you need?', hint: `${offering.name}. Prices are before 18% GST.` }, (
    <Choices label="Class" value={basket.find((s) => getVariant(s).offering.id === offering.id)} onPick={(sku) => { choose(offering.id, sku); afterClass(offering) }}
      options={offering.variants.map((v) => ({ value: v.sku, label: v.label, end: rupees(v.price) }))} />
  ))
  if (step === 'batch' && offering?.batches?.length) return ask({ title: 'Which batch suits you?', hint: offering.name }, (
    <Choices label="Batch" value={batches[offering.id]} onPick={(b) => { chooseBatch(offering.id, b); to('basket') }}
      options={offering.batches.map((b) => ({ value: b.id, label: b.name, text: batchText(b), disabled: b.seatsLeft === 0 }))} />
  ))
  if (step === 'basket' && basket.length) {
    const open = missingBatch(t)
    const has = new Set(owned.filter((l) => l.access !== 'expired').map((l) => l.offering))
    return ask({ title: 'Your selection', hint: 'Add another offering or continue. You can still change everything.' }, (
      <>
        <ul className="picked-list">
          {t.lines.map((l) => {
            const o = getOffering(l.offering)
            return (
              <li key={l.sku}>
                <div>
                  <h2>{l.name}</h2>
                  <p>{[l.label, l.batch && l.batch.name, l.batch && batchText(l.batch)].filter(Boolean).join('. ')}</p>
                  {has.has(o.id) && <p className="warn-text">Your account already has {l.name}. Continue only if you want a new batch or class.</p>}
                  <div className="actions">
                    {o.variants.length > 1 && <Button kind="quiet" onClick={() => to('class', o.id)}>Change class</Button>}
                    {o.batches?.length > 0 && <Button kind="quiet" onClick={() => to('batch', o.id)}>{l.batch ? 'Change batch' : 'Choose batch'}</Button>}
                    <Button kind="quiet" onClick={() => { choose(o.id, null); if (basket.length === 1) to('goal', null, true) }} aria-label={`Remove ${l.name}`}>Remove</Button>
                  </div>
                </div>
                <b className="num">{paise(l.base)}</b>
              </li>
            )
          })}
        </ul>
        <table className="mini-table"><tbody>
          <tr><th scope="row">GST at 18%</th><td className="num">{paise(t.gst)}</td></tr>
          {t.printed && <tr><th scope="row">Courier</th><td className="num">{t.courierPending ? 'To be confirmed' : paise(t.courier)}</td></tr>}
          <tr className="sum"><th scope="row">{t.courierPending ? 'Total before courier' : 'Total'}</th><td className="num">{paise(t.total)}</td></tr>
        </tbody></table>
        <div className="actions">
          {open ? <Button onClick={() => to('batch', open.offering)}>Choose a batch</Button> : <Button kind="gold" onClick={() => nav(user ? '/enrol/details' : '/enrol/identify')}>Continue</Button>}
          <Button kind="secondary" onClick={() => to('goal')}>Add another offering</Button>
        </div>
      </>
    ))
  }
  return ask({ title: basket.length ? 'What else do you need?' : 'What do you need most?', hint: 'Choose one to begin. Prices are before 18% GST.' }, (
    <>
      <Choices label="Your goal" onPick={(g) => (g === 'notes' ? to('format') : start(getOffering(g)))}
        options={goals.map((g) => ({ value: g.id, icon: g.icon, label: g.label, text: g.text, end: priceOf(g.id) }))} />
      <p className="small">Not sure? <Link to="/contact?type=guidance">Ask for guidance</Link>, or <Link to="/register">sign up free</Link> and explore first.</p>
    </>
  ))
}

// ---------- Account, details and review ----------

const NeedBasket = ({ children }) => {
  const { basket } = useStore()
  const t = useSelection()
  if (!basket.length || missingBatch(t)) return <Navigate to="/enrol" replace />
  return children
}
const NeedUser = ({ children }) => {
  const { user } = useStore()
  if (!user) return <Navigate to="/enrol/identify" replace />
  if (user.role !== 'student') return <div className="wrap band"><Notice title="This is a staff account">Offerings can be bought only with a student account.</Notice></div>
  return children
}

export function Identify() {
  const { user } = useStore()
  if (user) return <NeedBasket><Navigate to="/enrol/details" replace /></NeedBasket>
  const from = { from: '/enrol/details' }
  return (
    <NeedBasket>
      <Shell step={1} title="Create your free account" lede="Your selection is saved. Signing up costs nothing; you pay only for what you selected, at the last step.">
        <div className="actions"><Link className="btn btn-primary" to="/register" state={from}>Create free account</Link><Link className="btn btn-secondary" to="/login" state={from}>I already have one</Link></div>
      </Shell>
    </NeedBasket>
  )
}

export function Details() {
  const { user, basket, details, setDetails } = useStore()
  const nav = useNavigate()
  const { printed } = totals(basket)
  const [at, setAt] = useState('payer')
  const f = useForm(
    { payer: '', payerName: '', payerEmail: '', payerMobile: '', address: '', city: '', region: '', pin: '', ...details },
    () => (at === 'payerDetails'
      ? { payerName: rules.required('Enter the payer’s full name.'), payerEmail: rules.email, payerMobile: rules.mobile }
      : { address: rules.required('Enter the delivery address.'), city: rules.required('Enter the city or town.'), region: rules.required('Enter the state.'), pin: rules.pin }),
  )
  const finish = (v) => { setDetails(v); nav('/enrol/review') }
  const afterPayer = (v) => (printed ? setAt('address') : finish(v))
  const pick = (payer) => {
    f.set('payer', payer)
    payer === 'other' ? setAt('payerDetails') : afterPayer({ ...f.values, payer })
  }
  const title = { payer: 'Who is paying?', payerDetails: 'Who should get the payment receipt?', address: 'Where should we send your printed notes?' }[at]
  return (
    <NeedBasket><NeedUser>
      {user && (
        <Shell step={2} title={title} lede={at === 'payer' ? `This order is for ${user.name}.` : undefined}>
          {at === 'payer' && <Choices label="Payer" value={f.values.payer} onPick={pick} options={[{ value: 'student', label: 'I am the student and I am paying' }, { value: 'other', label: 'A parent or someone else is paying' }]} />}
          {at === 'payerDetails' && (
            <form className="form" noValidate key="payer" onSubmit={f.submit(afterPayer)}>
              <Field label="Payer’s full name" autoFocus {...f.text('payerName')} />
              <div className="row"><Field label="Payer’s email" type="email" {...f.text('payerEmail')} /><Field label="Payer’s mobile number" type="tel" {...f.text('payerMobile')} /></div>
              <Submit f={f}>Continue</Submit>
            </form>
          )}
          {at === 'address' && (
            <form className="form" noValidate key="address" onSubmit={f.submit(finish)}>
              <Field label="Address" as="textarea" rows="3" autoComplete="street-address" autoFocus {...f.text('address')} />
              <div className="row"><Field label="City or town" autoComplete="address-level2" {...f.text('city')} /><Field label="State" autoComplete="address-level1" {...f.text('region')} /></div>
              <Field label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" {...f.text('pin')} />
              <Submit f={f}>Continue</Submit>
            </form>
          )}
          <p className="after-form">{at === 'payer' ? <Button kind="quiet" to="/enrol?step=basket">Edit selection</Button> : <Button kind="quiet" onClick={() => setAt('payer')}>Back</Button>}</p>
        </Shell>
      )}
    </NeedUser></NeedBasket>
  )
}

export function Review() {
  const { user, basket, batches, details, refresh, refreshSite } = useStore()
  const nav = useNavigate()
  const t = useSelection()
  const [changed, setChanged] = useState(false)
  const f = useForm({ terms: false }, () => ({ terms: rules.ticked('Read and accept the terms before you pay.') }))
  const ready = details && (!t.printed || details.address)
  if (user && basket.length && !ready) return <Navigate to="/enrol/details" replace />
  const unready = t.lines.map((l) => getOffering(l.offering)).filter((o) => !o.ready && o.pending.length)
  const place = async () => {
    setChanged(false)
    try {
      const { id } = await api('/orders', { skus: basket, batches: Object.fromEntries(t.lines.filter((l) => l.batch).map((l) => [l.offering, batches[l.offering]])), details, terms: true, expected: t.total })
      await refresh()
      nav(`/enrol/payment?order=${id}`)
    } catch (e) {
      if (e.code === 'pending') { await refresh(); return nav(`/enrol/payment-pending?order=${e.order}`) }
      // A new price or a sold out batch: show the latest and let the student look again.
      if (e.status === 409) { await refreshSite(); f.set('terms', false) }
      if (e.code === 'price-changed') return setChanged(true)
      throw e
    }
  }
  return (
    <NeedBasket><NeedUser>
      {user && ready && (
        <Shell step={3} title="Review your order" lede="Check every line before you pay.">
          <form className="form" noValidate onSubmit={f.submit(place)}>
            {changed && <Notice tone="warn" title="A price has changed" role="alert">Your selection now shows the latest prices. Check the total, then accept the terms again to continue.</Notice>}
            <dl className="review">
              <div><dt>Student</dt><dd>{user.name}, {user.status}</dd></div>
              <div><dt>Payer</dt><dd>{details.payer === 'other' ? `${details.payerName}, ${details.payerMobile}` : 'The student'}</dd></div>
              {t.lines.filter((l) => l.batch).map((l) => <div key={l.sku}><dt>Batch for {l.name}</dt><dd>{l.batch.name}. {batchText(l.batch)}</dd></div>)}
              {t.printed && <div><dt>Deliver to</dt><dd>{details.address}, {details.city}, {details.region} {details.pin}</dd></div>}
            </dl>
            <p><Link to="/enrol/details">Edit details</Link></p>
            {unready.length > 0 && (
              <Notice tone="warn" title="Still to be announced">
                <ul className="bullets">{unready.map((o) => <li key={o.id}>{o.name}: {o.pending.join(', ').toLowerCase()}</li>)}</ul>
              </Notice>
            )}
            <Check label={<>I have read the <Link to="/terms-and-conditions" target="_blank">Terms & Conditions</Link>, <Link to="/refund-policy" target="_blank">Cancellation & Refund Policy</Link>{t.printed && <> and <Link to="/shipping-policy" target="_blank">Shipping & Delivery Policy</Link></>}.</>} {...f.box('terms')} />
            <Submit f={f} kind="gold">Proceed to payment</Submit>
          </form>
        </Shell>
      )}
    </NeedUser></NeedBasket>
  )
}

// ---------- Payment and its results ----------

const path = { paid: '/enrol/confirmation', pending: '/enrol/payment-pending', partial: '/enrol/payment-pending', failed: '/enrol/payment-failed', created: '/enrol/payment' }
const result = (order) => `${path[order.status] ?? '/student/orders'}?order=${order.id}`

/** Finds the order in the address among the student's own orders, and opens the page that fits its real status. */
function OrderPage({ status, children }) {
  const { user, orders } = useStore()
  const [params] = useSearchParams()
  if (!user) return <Navigate to="/login" replace state={{ from: '/student/orders' }} />
  const order = orders.find((o) => o.id === params.get('order'))
  if (!order) return <Navigate to="/student/orders" replace />
  if (!status.includes(order.status)) return <Navigate to={result(order)} replace />
  return children(order)
}

export function Payment() {
  const { refresh, clearSelection } = useStore()
  const nav = useNavigate()
  const pay = useAction()
  const show = async (order, status) => {
    await refresh()
    if (status === 'paid') clearSelection()
    nav(result({ id: order.id, status }), { replace: true })
  }
  const open = (order) => pay.run(async () => {
    const start = await api(`/orders/${order.id}/pay`, {})
    await openCheckout(start)
    // Whatever the payment window said, the server asks the provider what happened.
    const { status } = await api(`/orders/${order.id}/check`, {})
    if (status === 'created') return pay.setProblem('No payment was made. You can try again when you are ready.')
    await show(order, status)
  })
  const pretend = (order, value) => pay.run(async () => {
    const { attempt } = await api(`/orders/${order.id}/pay`, {})
    const { status } = await api(`/orders/${order.id}/test-result`, { result: value, attempt })
    await show(order, status)
  })
  return (
    <OrderPage status={['created', 'failed']}>{(order) => (
      <Shell step={4} order={order} title="Complete your payment" lede={`Order ${order.id}. Amount: ${paise(order.total)}.`}>
        {site.payments === 'test' ? (
          <Notice title="Test payment">
            <p>No payment provider is connected and no money moves. Choose the result you want to try.</p>
            <div className="actions">
              <Button disabled={pay.busy} onClick={() => pretend(order, 'paid')}>Payment succeeds</Button>
              <Button disabled={pay.busy} kind="secondary" onClick={() => pretend(order, 'pending')}>Payment stays pending</Button>
              <Button disabled={pay.busy} kind="secondary" onClick={() => pretend(order, 'failed')}>Payment fails</Button>
            </div>
          </Notice>
        ) : site.payments === 'off' ? <Notice>Online payment is not open yet. <Link to="/contact?type=payment">Contact us</Link> with your order reference.</Notice>
          : <Button kind="gold" disabled={pay.busy} onClick={() => open(order)}>{pay.busy ? 'Please wait…' : 'Continue to payment'}</Button>}
        {pay.problem}
        <p className="small after-form">Do not share OTPs or payment credentials with anyone.</p>
      </Shell>
    )}</OrderPage>
  )
}

export function Confirmation() {
  return (
    <OrderPage status={['paid']}>{(order) => (
      <Shell side={false} title="Payment confirmed" lede={`Your payment has been verified. Order reference: ${order.id}.`}>
        <div className="narrow-form"><Lines t={order} />
          <h2>What happens next</h2>
          <ul className="bullets">
            {order.lines.map((l) => <li key={l.id}>{l.name}: {l.printed ? 'we will dispatch your notes and add the tracking reference to your account.' : l.access === 'ready' ? 'ready in your dashboard now.' : 'your place is confirmed. It opens in your dashboard as soon as it is ready, and we will tell you.'}</li>)}
          </ul>
          <div className="actions"><Button to="/student">Go to my dashboard</Button><Button kind="secondary" to={`/student/orders/${order.id}`}>View receipt</Button></div></div>
      </Shell>
    )}</OrderPage>
  )
}

export function Pending() {
  const { refresh, clearSelection } = useStore()
  const check = useAction()
  const [checked, setChecked] = useState(false)
  const again = (order, value) => check.run(async () => {
    const { status } = await (value ? api(`/orders/${order.id}/test-result`, { result: value }) : api(`/orders/${order.id}/check`, {}))
    if (status === 'paid') clearSelection()
    await refresh()
    setChecked(true)
  })
  return (
    <OrderPage status={['pending', 'partial']}>{(order) => (
      <Shell side={false} title="Payment verification pending" lede="We have not yet confirmed your payment. If money has been debited, avoid paying again until the status is resolved.">
        <div className="narrow-form"><p>Order reference: {order.id}. Amount: {paise(order.total)}.</p>
          {order.status === 'partial' && <Notice tone="warn">The amount we received does not match this order. Our team will check it and contact you.</Notice>}
          <div className="actions"><Button disabled={check.busy} onClick={() => again(order)}>Check order status</Button><Link className="btn btn-secondary" to="/student/support" state={{ orderRef: order.id }}>Contact support</Link></div>
          {check.problem}
          <div role="status">{checked && <Notice title="Still pending">{site.payments === 'test' ? <><p>Test payments need you to choose the provider’s answer.</p><div className="actions"><Button kind="secondary" onClick={() => again(order, 'paid')}>Provider confirms</Button><Button kind="secondary" onClick={() => again(order, 'failed')}>Provider declines</Button></div></> : 'We are still waiting for the payment provider. We check by ourselves too, so you can close this page.'}</Notice>}</div></div>
      </Shell>
    )}</OrderPage>
  )
}

export function Failed() {
  return (
    <OrderPage status={['failed']}>{(order) => (
      <Shell side={false} title="Payment not completed" lede="Your payment has not been confirmed as successful. Check whether your account was debited before retrying.">
        <p>Order reference: {order.id}. Your order is still saved.</p>
        <div className="actions after-form"><Button to={`/enrol/payment?order=${order.id}`}>Try again</Button><Link className="btn btn-secondary" to="/student/support" state={{ orderRef: order.id }}>Contact support</Link></div>
      </Shell>
    )}</OrderPage>
  )
}
