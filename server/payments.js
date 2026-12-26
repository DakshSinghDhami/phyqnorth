/*
 * Payment providers. Each one can start a payment and report what really happened to it.
 *
 * What the browser says after paying is never trusted. The result always comes from asking the
 * provider's own server (`check`), whether that is prompted by the browser, a webhook or the timer.
 */
import { createHmac } from 'node:crypto'
import { Oops, same } from './lib.js'

async function call(url, options) {
  let res
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) })
  } catch {
    throw new Oops(502, 'The payment provider did not answer. Please try again shortly.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('Payment provider error', res.status, body?.error?.code || body?.code || '')
    throw new Oops(502, 'The payment provider could not complete the request. Please try again shortly.')
  }
  return body
}
const signature = (secret, text) => createHmac('sha256', secret).update(text).digest('hex')

/** Standard Checkout. https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/ */
function razorpay({ id, secret, webhook }) {
  const headers = { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'Content-Type': 'application/json' }
  const api = (path, body) => call(`https://api.razorpay.com/v1${path}`, { headers, ...(body && { method: 'POST', body: JSON.stringify(body) }) })
  return {
    async start(order, attempt) {
      const o = await api('/orders', { amount: attempt.amount, currency: 'INR', receipt: attempt.id, notes: { order: order.id } })
      return { reference: o.id, checkout: { key: id, order_id: o.id, amount: attempt.amount, currency: 'INR' } }
    },
    async check(attempt) {
      const { items = [] } = await api(`/orders/${encodeURIComponent(attempt.provider_order)}/payments`)
      const paid = items.filter((p) => p.status === 'captured' || p.status === 'refunded')
      if (paid.length) return paid.map((p) => ({ status: 'paid', id: p.id, amount: p.amount, currency: p.currency }))
      if (items.some((p) => p.status === 'authorized' || p.status === 'created')) return [{ status: 'pending' }]
      return items.length ? [{ status: 'failed' }] : []
    },
    /** Returns the event id and the provider's order reference, or throws if the signature is wrong. */
    webhook(req, raw) {
      if (!webhook || !same(signature(webhook, raw), req.get('X-Razorpay-Signature') ?? '')) throw new Oops(400, 'Signature does not match.')
      const e = JSON.parse(raw)
      return { id: req.get('x-razorpay-event-id') || signature(webhook, raw), kind: e.event, reference: e.payload?.payment?.entity?.order_id ?? e.payload?.order?.entity?.id }
    },
  }
}

/** Zoho Payments checkout widget. https://www.zoho.com/in/payments/developerdocs/web-integration/integrate-widget/ */
function zoho(z) {
  let access = null
  async function api(path, body) {
    if (!access || access.until < Date.now()) {
      const t = await call(`${z.accounts}/oauth/v2/token`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: z.refreshToken, client_id: z.clientId, client_secret: z.clientSecret }) })
      if (!t.access_token) throw new Oops(502, 'The payment provider refused the connection.')
      access = { token: t.access_token, until: Date.now() + 50 * 60000 }
    }
    return call(`${z.api}${path}?account_id=${encodeURIComponent(z.account)}`, {
      headers: { Authorization: `Zoho-oauthtoken ${access.token}`, 'Content-Type': 'application/json' }, ...(body && { method: 'POST', body: JSON.stringify(body) }),
    })
  }
  return {
    async start(order, attempt) {
      const { payments_session: s } = await api('/paymentsessions', { amount: attempt.amount / 100, currency: 'INR', description: `PhyQNorth order ${order.id}`, reference_number: attempt.id })
      return { reference: String(s.payments_session_id), checkout: { account_id: z.account, api_key: z.apiKey, sandbox: z.sandbox, session: String(s.payments_session_id), amount: (attempt.amount / 100).toFixed(2), currency: 'INR' } }
    },
    async check(attempt) {
      const { payments_session: s } = await api(`/paymentsessions/${encodeURIComponent(attempt.provider_order)}`)
      const paid = (s.payments ?? []).filter((p) => p.status === 'succeeded')
      if (paid.length) return paid.map((p) => ({ status: 'paid', id: String(p.payment_id), amount: Math.round(Number(s.amount) * 100), currency: s.currency }))
      if ((s.payments ?? []).some((p) => p.status !== 'failed')) return [{ status: 'pending' }]
      return s.payments?.length ? [{ status: 'failed' }] : []
    },
    /** Only a prompt to go and check: the payment itself is always read from Zoho afterwards. */
    webhook(req, raw) {
      const reference = String(raw).match(/"payments?_session_id"\s*:\s*"?(\d+)/)?.[1]
      return { id: null, kind: 'prompt', reference }
    },
  }
}

export const createProvider = (config) => (config.payments === 'razorpay' ? razorpay(config.razorpay) : config.payments === 'zoho' ? zoho(config.zoho) : null)
