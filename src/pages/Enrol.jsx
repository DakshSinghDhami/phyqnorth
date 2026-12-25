import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import { Button, Check, Field, Notice, rules, useForm } from '../components/ui.jsx'
import { getVariant, offerings, paise, rupees, totals } from '../data/catalogue.js'
import { site } from '../data/site.js'
import { canBuy, useStore } from '../lib/store.jsx'

const steps = ['Select', 'Account', 'Details', 'Review', 'Payment']

function Shell({ step, title, lede, children, side = true }) {
  return (
    <div className="wrap enrol">
      <Seo title={title} noindex />
      {step !== undefined && (
        <ol className="stepper" aria-label="Enrolment steps">
          {steps.map((s, i) => <li key={s} className={i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>{s}</li>)}
        </ol>
      )}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      <div className={side ? 'enrol-grid' : ''}>
        <div>{children}</div>
        {side && <Summary editable={step !== 4} />}
      </div>
    </div>
  )
}

function Lines({ t }) {
  return (
    <table className="mini-table">
      <tbody>
        {t.lines.map((l) => <tr key={l.sku}><th scope="row">{l.name}<span>{l.label}</span></th><td className="num">{paise(l.base)}</td></tr>)}
        <tr className="rule"><th scope="row">Base fee</th><td className="num">{paise(t.base)}</td></tr>
        <tr><th scope="row">GST at 18%</th><td className="num">{paise(t.gst)}</td></tr>
        {t.printed && <tr><th scope="row">Courier</th><td className="num">To be confirmed</td></tr>}
        <tr className="sum"><th scope="row">{t.printed ? 'Total before courier' : 'Total'}</th><td className="num">{paise(t.total)}</td></tr>
      </tbody>
    </table>
  )
}

function Summary({ editable }) {
  const { basket, order } = useStore()
  const t = editable ? totals(basket) : order || totals(basket)
  return (
    <aside className="buy" aria-label="Your selection">
      <h2>Your selection</h2>
      <div aria-live="polite">{t.lines.length ? <Lines t={t} /> : <p className="small">Nothing selected yet.</p>}</div>
    </aside>
  )
}

export function Select() {
  const { basket, choose, owned, user } = useStore()
  const [params, setParams] = useSearchParams()
  const [error, setError] = useState(false)
  const nav = useNavigate()

  // An offering page links here with ?select=SKU. Apply it once, then clean the address.
  useEffect(() => {
    const v = getVariant(params.get('select'))
    if (v && canBuy(v.offering)) choose(v.offering.id, v.sku)
    if (params.has('select')) setParams({}, { replace: true })
  }, [params, setParams, choose])

  const ownedIds = new Set(owned.map((l) => getVariant(l.sku)?.offering.id))
  const next = (e) => {
    e.preventDefault()
    if (!basket.length) return setError(true)
    nav(user ? '/enrol/details' : '/enrol/identify')
  }
  return (
    <Shell step={0} title="Select your Academic Offerings" lede="Choose one or more offerings. Prices exclude GST and applicable courier charges.">
      <form onSubmit={next}>
        {offerings.map((o) => {
          const current = basket.find((s) => getVariant(s).offering.id === o.id) || ''
          const open = canBuy(o)
          return (
            <fieldset key={o.id} className={`pick ${current ? 'picked' : ''}`} disabled={!open}>
              <legend>{o.name}</legend>
              <p>{o.short} <Link to={o.path}>View details</Link></p>
              {!open && <p className="small">Enrolment has not opened yet. <Link to={`/contact?type=programme&offering=${o.id}`}>Send an enquiry</Link></p>}
              {ownedIds.has(o.id) && <p className="warn-text">You already have a {o.name} purchase in your account.</p>}
              <div className="pick-options">
                {o.variants.length === 1 ? (
                  <label><input type="checkbox" checked={!!current} onChange={(e) => { choose(o.id, e.target.checked ? o.variants[0].sku : null); setError(false) }} /><span>{o.variants[0].label}</span><b>{rupees(o.variants[0].price)}</b></label>
                ) : (
                  [{ sku: '', label: 'None' }, ...o.variants].map((v) => (
                    <label key={v.sku}><input type="radio" name={o.id} checked={current === v.sku} onChange={() => { choose(o.id, v.sku || null); setError(false) }} /><span>{v.label}</span>{v.price && <b>{rupees(v.price)}</b>}</label>
                  ))
                )}
              </div>
            </fieldset>
          )
        })}
        {error && !basket.length && <p className="error" role="alert">Select at least one offering.</p>}
        <button className="btn btn-primary">Continue</button>
      </form>
    </Shell>
  )
}

const NeedBasket = ({ children }) => (useStore().basket.length ? children : <Navigate to="/enrol" replace />)
const NeedUser = ({ children }) => (useStore().user ? children : <Navigate to="/enrol/identify" replace />)
const NeedOrder = ({ children }) => {
  const { order } = useStore()
  return order ? children(order) : <Navigate to="/enrol" replace />
}

export function Identify() {
  const { user } = useStore()
  if (user) return <NeedBasket><Navigate to="/enrol/details" replace /></NeedBasket>
  const from = { from: '/enrol/details' }
  return (
    <NeedBasket>
      <Shell step={1} title="Identify your student account" lede="Your selection will be retained.">
        <div className="two-up">
          <section><h2>New student?</h2><p>Create an account to continue. It takes a minute and is free.</p><Link className="btn btn-primary" to="/register" state={from}>Create account</Link></section>
          <section><h2>Already registered?</h2><p>Sign in to add this to your existing account.</p><Link className="btn btn-secondary" to="/login" state={from}>Sign in</Link></section>
        </div>
      </Shell>
    </NeedBasket>
  )
}

export function Details() {
  const { user, basket, details, setDetails } = useStore()
  const nav = useNavigate()
  const { printed } = totals(basket)
  const f = useForm(
    { payer: 'student', payerName: '', payerEmail: '', payerMobile: '', address: '', city: '', region: '', pin: '', ...details },
    (v) => ({
      ...(v.payer === 'other' && { payerName: rules.required('Enter the payer’s full name.'), payerEmail: rules.email, payerMobile: rules.mobile }),
      ...(printed && { address: rules.required('Enter the delivery address.'), city: rules.required('Enter the city or town.'), region: rules.required('Enter the state.'), pin: rules.pin }),
    }),
  )
  return (
    <NeedBasket><NeedUser>
      {user && (
        <Shell step={2} title="Student and delivery details" lede="Confirm student and payer details.">
          <form className="form" noValidate onSubmit={f.submit((v) => { setDetails(v); nav('/enrol/review') })}>
            <h2>Student</h2>
            <p>{user.name}, {user.status}<br />{user.email}, {user.mobile}<br /><Link to="/student/profile">Change student details</Link></p>
            <Field as="select" label="Who is paying?" {...f.text('payer')}><option value="student">The student</option><option value="other">A parent or someone else</option></Field>
            {f.values.payer === 'other' && <>
              <Field label="Payer’s full name" {...f.text('payerName')} />
              <div className="row"><Field label="Payer’s email" type="email" {...f.text('payerEmail')} /><Field label="Payer’s mobile number" type="tel" {...f.text('payerMobile')} /></div>
            </>}
            {printed && <>
              <h2>Delivery address for printed notes</h2>
              <Field label="Address" as="textarea" rows="3" autoComplete="street-address" {...f.text('address')} />
              <div className="row"><Field label="City or town" autoComplete="address-level2" {...f.text('city')} /><Field label="State" autoComplete="address-level1" {...f.text('region')} /></div>
              <Field label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" {...f.text('pin')} />
            </>}
            <div className="actions"><button className="btn btn-primary">Review order</button><Button kind="quiet" to="/enrol">Edit selection</Button></div>
          </form>
        </Shell>
      )}
    </NeedUser></NeedBasket>
  )
}

export function Review() {
  const { user, basket, details, startOrder } = useStore()
  const nav = useNavigate()
  const t = totals(basket)
  const f = useForm({ terms: false }, () => ({ terms: rules.ticked('Read and accept the terms before you pay.') }))
  if (user && basket.length && !details) return <Navigate to="/enrol/details" replace />
  const unready = t.lines.map((l) => getVariant(l.sku).offering).filter((o) => !o.ready)
  return (
    <NeedBasket><NeedUser>
      {user && details && (
        <Shell step={3} title="Review your order" lede="Check every line before you pay.">
          <form className="form" noValidate onSubmit={f.submit(() => { startOrder(); nav('/enrol/payment') })}>
            <dl className="review">
              <div><dt>Student</dt><dd>{user.name}, {user.status}</dd></div>
              <div><dt>Payer</dt><dd>{details.payer === 'other' ? `${details.payerName}, ${details.payerMobile}` : 'The student'}</dd></div>
              {t.printed && <div><dt>Deliver to</dt><dd>{details.address}, {details.city}, {details.region} {details.pin}</dd></div>}
            </dl>
            <p><Link to="/enrol/details">Edit details</Link></p>
            {unready.length > 0 && (
              <Notice tone="warn" title="Still to be announced">
                <ul className="bullets">{unready.map((o) => <li key={o.id}>{o.name}: {o.pending.join(', ').toLowerCase()}</li>)}</ul>
              </Notice>
            )}
            <Check label={<>I have read the <Link to="/terms-and-conditions" target="_blank">Terms & Conditions</Link>, <Link to="/refund-policy" target="_blank">Cancellation & Refund Policy</Link>{t.printed && <> and <Link to="/shipping-policy" target="_blank">Shipping & Delivery Policy</Link></>}.</>} {...f.box('terms')} />
            <button className="btn btn-primary">Proceed to payment</button>
          </form>
        </Shell>
      )}
    </NeedUser></NeedBasket>
  )
}

const after = { paid: '/enrol/confirmation', pending: '/enrol/payment-pending', failed: '/enrol/payment-failed' }

export function Payment() {
  const { settle } = useStore()
  const nav = useNavigate()
  const finish = (order, result) => { settle(order.id, result); nav(after[result], { replace: true }) }
  return (
    <NeedOrder>{(order) => order.status === 'paid' || order.status === 'pending' ? <Navigate to={after[order.status]} replace /> : (
      <Shell step={4} title="Complete your payment" lede={`Order ${order.id}. Amount: ${paise(order.total)}.`}>
        {site.paymentMode === 'test' ? (
          <Notice title="Test payment">
            <p>No payment provider is connected and no money moves. Choose the result you want to try.</p>
            <div className="actions">
              <Button onClick={() => finish(order, 'paid')}>Payment succeeds</Button>
              <Button kind="secondary" onClick={() => finish(order, 'pending')}>Payment stays pending</Button>
              <Button kind="secondary" onClick={() => finish(order, 'failed')}>Payment fails</Button>
            </div>
          </Notice>
        ) : <Notice>Online payment is not open yet. <Link to="/contact?type=payment">Contact us</Link> with your order reference.</Notice>}
        <p className="small">Do not share OTPs or payment credentials with anyone.</p>
      </Shell>
    )}</NeedOrder>
  )
}

export function Confirmation() {
  return (
    <NeedOrder>{(order) => order.status !== 'paid' ? <Navigate to={after[order.status] || '/enrol/payment'} replace /> : (
      <Shell side={false} title="Payment confirmed" lede={`Your payment has been verified. Order reference: ${order.id}.`}>
        <div className="narrow-form"><Lines t={order} />
          <h2>What happens next</h2>
          <p>View your order for invoice and access status. Each offering opens in My Academic Offerings when it is ready{order.printed && ', and printed notes are dispatched to your delivery address'}.</p>
          <div className="actions"><Button to="/student/my-offerings">Go to My Offerings</Button><Button kind="secondary" to="/student/orders">View order</Button></div></div>
      </Shell>
    )}</NeedOrder>
  )
}

export function Pending() {
  const { settle } = useStore()
  const [checked, setChecked] = useState(false)
  return (
    <NeedOrder>{(order) => order.status !== 'pending' ? <Navigate to={after[order.status] || '/enrol/payment'} replace /> : (
      <Shell side={false} title="Payment verification pending" lede="We have not yet confirmed your payment. If money has been debited, avoid paying again until the status is resolved.">
        <div className="narrow-form"><p>Order reference: {order.id}. Amount: {paise(order.total)}.</p>
          <div className="actions"><Button onClick={() => setChecked(true)}>Check order status</Button><Link className="btn btn-secondary" to="/student/support" state={{ orderRef: order.id }}>Contact support</Link></div>
          <div role="status">{checked && <Notice title="Still pending">{site.paymentMode === 'test' ? <><p>Test payments need you to choose the provider’s answer.</p><div className="actions"><Button kind="secondary" onClick={() => settle(order.id, 'paid')}>Provider confirms</Button><Button kind="secondary" onClick={() => settle(order.id, 'failed')}>Provider declines</Button></div></> : 'We are still waiting for the payment provider.'}</Notice>}</div></div>
      </Shell>
    )}</NeedOrder>
  )
}

export function Failed() {
  return (
    <NeedOrder>{(order) => order.status !== 'failed' ? <Navigate to={after[order.status] || '/enrol/payment'} replace /> : (
      <Shell side={false} title="Payment not completed" lede="Your payment has not been confirmed as successful. Check whether your account was debited before retrying.">
        <p>Order reference: {order.id}. Your selection is still saved.</p>
        <div className="actions"><Button to="/enrol/review">Review order</Button><Link className="btn btn-secondary" to="/student/support" state={{ orderRef: order.id }}>Contact support</Link></div>
      </Shell>
    )}</NeedOrder>
  )
}
