/* Orders: pricing, payment results, access and refunds. Every change of money or access goes through here. */
import { totalsOf } from '../src/data/catalogue.js'
import { policyVersion } from '../src/data/legal.js'
import { batchList, getCatalogue } from './catalogue.js'
import { Oops, json, missing, notify, ref } from './lib.js'

const rupees = (p) => 'Rs ' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })
/** Financial year in India: April to March. */
const year = (d = new Date()) => {
  const y = d.getFullYear() - (d.getMonth() < 3 ? 1 : 0)
  return `${y}-${String(y + 1).slice(2)}`
}

/** Prices a basket on the server and refuses anything that cannot be sold. */
export async function quote(ctx, skus, { user, pin, batches = {}, staff = false } = {}) {
  const { offerings, settings, variant } = await getCatalogue(ctx.db, ctx.config, user?.id)
  const picked = [...new Set(skus)].map(variant)
  if (!picked.length) throw new Oops(422, 'Select at least one offering.')
  if (picked.some((v) => !v)) throw new Oops(422, 'One of the selected offerings no longer exists. Please select again.')
  if (new Set(picked.map((v) => v.offering.id)).size < picked.length) throw new Oops(422, 'Choose one class option for each offering.')
  const chosen = {}
  for (const { offering: o } of picked) {
    if (!staff && !o.open) throw new Oops(409, o.full ? `${o.name} is sold out.` : `Enrolment for ${o.name} has not opened yet.`)
    if (!o.batches.length) continue
    const b = o.batches.find((x) => x.id === batches[o.id])
    if (!b) throw new Oops(422, `Choose a batch for ${o.name}.`, { fields: { [`batch-${o.id}`]: 'Choose a batch.' } })
    if (b.seatsLeft === 0) throw new Oops(409, `${b.name} is sold out. Choose another batch.`, { fields: { [`batch-${o.id}`]: 'This batch is sold out.' } })
    chosen[o.id] = b.id
  }
  const t = totalsOf(offerings.flatMap((o) => o.variants).map((v) => variant(v.sku)).filter((v) => picked.some((p) => p.sku === v.sku)), settings.courier)
  if (t.printed && pin != null) {
    const blocked = String(settings.courierExclude).split(/[\s,]+/).filter(Boolean).some((p) => String(pin).startsWith(p))
    if (blocked) throw new Oops(409, 'We cannot deliver printed notes to this PIN code yet.', { fields: { pin: 'We cannot deliver to this PIN code yet. Use another address or choose digital notes.' } })
  }
  return { ...t, chosen }
}

/** Creates the order, or reuses the student's unpaid order for the same basket. */
export async function placeOrder(ctx, user, { skus, details, batches, expected }) {
  const q = await quote(ctx, skus, { user, pin: details.pin ?? '', batches })
  if (q.total !== expected) throw new Oops(409, 'A price has changed. Check the new total before you continue.', { code: 'price-changed' })
  return ctx.db.tx(async (t) => {
    // One order at a time for each student, so a double click cannot create two.
    await t.one('select id from users where id = $1 for update', user.id)
    const mine = await t.all(`select o.*, string_agg(l.sku || coalesce(l.batch_id, ''), ',' order by l.sku) as basket from orders o join order_lines l on l.order_id = o.id
      where o.user_id = $1 and o.status in ('created', 'failed', 'pending') group by o.id`, user.id)
    const basket = q.lines.map((l) => l.sku + (q.chosen[l.offering] ?? '')).sort().join()
    const twin = mine.find((o) => o.basket.split(',').sort().join() === basket)
    if (twin?.status === 'pending') throw new Oops(409, 'A payment for this selection is still being verified. Avoid paying again until it is resolved.', { code: 'pending', order: twin.id })
    // Lock the batches and count again, so the last seat is sold once.
    for (const id of Object.values(q.chosen).sort()) {
      await t.one('select id from batches where id = $1 for update', id)
      const [b] = await batchList(t, user.id, 'b.id = $2', id)
      if (!b?.open || (b.capacity != null && b.taken >= b.capacity)) throw new Oops(409, `${b?.name ?? 'This batch'} is sold out. Choose another batch.`)
    }
    if (twin && twin.total === q.total) {
      await t.all(`update orders set status = 'created', details = $2::jsonb, terms_version = $3, terms_at = now(), created_at = now() where id = $1`, twin.id, json(details), policyVersion)
      return twin.id
    }
    return insertOrder(t, user, q, { details, terms: true })
  })
}

async function insertOrder(t, user, q, { details = {}, terms = false, provider = null, note = null }) {
  const id = ref('PQN')
  await t.all(`insert into orders (id, user_id, base, gst, courier, courier_pending, total, details, terms_version, terms_at, provider, note)
    values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, case when $9::text is null then null else now() end, $10, $11)`, id, user.id, q.base, q.gst, q.courier, q.courierPending, q.total, json(details), terms ? policyVersion : null, provider, note)
  for (const l of q.lines) {
    await t.all('insert into order_lines (id, order_id, sku, offering_id, name, label, printed, base, gst, total, batch_id) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
      ref('LN', 10), id, l.sku, l.offering, l.name, l.label, l.printed, l.base, l.gst, l.total, q.chosen[l.offering] ?? null)
  }
  return id
}

/** Opens a paid line: digital access, a classroom ticket or a dispatch task. */
async function provision(t, line, offering) {
  if (line.printed) return t.all(`update order_lines set access = 'ready', ready_at = coalesce(ready_at, now()), dispatch = coalesce(dispatch, 'waiting') where id = $1`, line.id)
  const ticket = line.offering_id === 'premium-offline-classes' ? ref('TKT', 12) : null
  return t.all(`update order_lines set access = 'ready', ready_at = now(), ticket = coalesce(ticket, $2),
    expires_at = case when $3::int is null then null else now() + make_interval(days => $3::int) end where id = $1`, line.id, ticket, offering.accessDays)
}

/**
 * Records one result from the payment provider. Safe to call any number of times with the same
 * payment: only the first verified, exact payment for an order opens access.
 */
export async function settle(ctx, attemptId, result) {
  const { offerings } = await getCatalogue(ctx.db, ctx.config)
  const outcome = await ctx.db.tx(async (t) => {
    const attempt = await t.one('select * from payments where id = $1', attemptId)
    if (!attempt) throw missing()
    const order = await t.one('select * from orders where id = $1 for update', attempt.order_id)
    const locked = ['paid', 'refunded', 'partial'].includes(order.status)

    if (result.status !== 'paid') {
      if (['paid', 'mismatch', 'duplicate'].includes((await t.one('select status from payments where id = $1', attemptId)).status) || locked) return null
      await t.all('update payments set status = $2, settled_at = now() where id = $1', attemptId, result.status)
      await t.all('update orders set status = $2 where id = $1', order.id, result.status)
      return null
    }
    if (await t.one('select id from payments where provider_payment = $1', result.id)) return null // already counted

    const exact = result.currency === 'INR' && result.amount === order.total && attempt.amount === order.total
    const status = locked ? 'duplicate' : exact ? 'paid' : 'mismatch'
    const row = attempt.provider_payment ? ref('PAY', 10) : attemptId
    if (attempt.provider_payment) await t.all('insert into payments (id, order_id, provider, provider_order, amount) values ($1, $2, $3, $4, $5)', row, order.id, attempt.provider, attempt.provider_order, result.amount)
    await t.all('update payments set status = $2, provider_payment = $3, amount = $4, currency = $5, settled_at = now() where id = $1', row, status, result.id, result.amount, result.currency)
    if (status === 'duplicate') return null
    if (status === 'mismatch') {
      await t.all(`update orders set status = 'partial' where id = $1`, order.id)
      return null
    }
    // One counter row for each financial year keeps receipt numbers in order without gaps.
    const n = await t.one(`insert into settings (key, value) values ($1, '1') on conflict (key) do update set value = to_jsonb((settings.value)::int + 1) returning value`, `receipts ${year()}`)
    await t.all(`update orders set status = 'paid', paid_at = now(), provider = $2, invoice_no = $3 where id = $1`, order.id, attempt.provider, `PQN/${year()}/${String(n.value).padStart(4, '0')}`)
    const lines = await t.all('select * from order_lines where order_id = $1', order.id)
    for (const l of lines) {
      const o = offerings.find((x) => x.id === l.offering_id)
      if (l.printed || o.ready) await provision(t, l, o)
      else await t.all(`update order_lines set access = 'pending' where id = $1`, l.id)
    }
    return { order, lines, ready: lines.filter((l) => !l.printed && offerings.find((x) => x.id === l.offering_id).ready) }
  })
  if (!outcome) return
  const user = await ctx.db.one('select * from users where id = $1', outcome.order.user_id)
  const { order, ready } = outcome
  await notify(ctx, user, {
    title: `Payment confirmed for order ${order.id}`, link: '/student/orders',
    email: { subject: 'Your PhyQNorth payment is confirmed', text: `Hello ${user.name},\n\nWe have verified payment of ${rupees(order.total)} for order ${order.id}. View your order and invoice status in your account. Access details will appear when ready.` },
  })
  // The payer hears about the payment only, not about the student's account.
  if (order.details.payerEmail) await ctx.mail.send(order.details.payerEmail, 'Your PhyQNorth payment is confirmed', `Hello ${order.details.payerName},\n\nWe have verified your payment of ${rupees(order.total)} for order ${order.id}. The receipt is in the student's account.`)
  for (const l of ready) await accessReady(ctx, user, l)
}

const accessReady = (ctx, user, l) => notify(ctx, user, {
  title: `${l.name} is ready`, body: l.label, link: '/student',
  email: { subject: 'Your academic offering is ready', text: `Hello ${user.name},\n\n${l.name} is now available in My Academic Offerings. Sign in to view access instructions.` },
})

/** Staff: open access for paid lines that are waiting. */
export async function grant(ctx, where, ...params) {
  const { offerings } = await getCatalogue(ctx.db, ctx.config)
  const lines = await ctx.db.all(`select l.*, o.user_id from order_lines l join orders o on o.id = l.order_id where o.status = 'paid' and l.access in ('pending', 'revoked') and ${where}`, ...params)
  for (const l of lines) {
    await ctx.db.tx((t) => provision(t, l, offerings.find((x) => x.id === l.offering_id)))
    await accessReady(ctx, await ctx.db.one('select * from users where id = $1', l.user_id), l)
  }
  return lines.length
}

/** Staff: a payment received outside the website, such as a bank transfer. */
export async function recordOfflinePayment(ctx, user, { skus, batches, reference }) {
  const q = await quote(ctx, skus, { batches, staff: true })
  const attempt = ref('PAY', 10)
  const id = await ctx.db.tx(async (t) => {
    const order = await insertOrder(t, user, q, { provider: 'offline', note: reference })
    await t.all(`insert into payments (id, order_id, provider, amount) values ($1, $2, 'offline', $3)`, attempt, order, q.total)
    return order
  })
  await settle(ctx, attempt, { status: 'paid', id: `offline-${id}`, amount: q.total, currency: 'INR' })
  return id
}

/** Staff: the money has been returned at the provider. Closes access to everything in the order. */
export async function refund(ctx, id, note) {
  const o = await ctx.db.tx(async (t) => {
    const order = await t.one('select * from orders where id = $1 for update', id)
    if (!order) throw missing()
    if (!['paid', 'partial'].includes(order.status)) throw new Oops(409, 'Only an order with a payment can be refunded.')
    await t.all(`update orders set status = 'refunded', refunded_at = now(), note = $2 where id = $1`, id, note)
    await t.all(`update order_lines set access = 'revoked', dispatch = case when dispatch = 'waiting' then null else dispatch end where order_id = $1`, id)
    return order
  })
  const user = await ctx.db.one('select * from users where id = $1', o.user_id)
  await notify(ctx, user, { title: `Order ${id} has been refunded`, link: '/student/orders', email: { subject: `Refund for PhyQNorth order ${id}`, text: `Hello ${user.name},\n\nWe have recorded a refund for order ${id}. The offerings in this order are no longer available in your account.` } })
}

// ---------- Paying ----------

export async function startPayment(ctx, order) {
  if (order.status === 'paid') throw new Oops(409, 'This order is already paid.')
  if (!['created', 'failed'].includes(order.status)) throw new Oops(409, 'Check the order status before paying again.')
  if (ctx.config.payments === 'off') throw new Oops(503, 'Online payment is not open yet.')
  if (Date.now() - new Date(order.created_at) > 24 * 3600000) throw new Oops(409, 'This order has expired. Review it again to continue.', { code: 'expired' })
  const attempt = { id: ref('PAY', 10), amount: order.total }
  const started = ctx.provider ? await ctx.provider.start(order, attempt) : { reference: null, checkout: {} }
  await ctx.db.all('insert into payments (id, order_id, provider, provider_order, amount) values ($1, $2, $3, $4, $5)', attempt.id, order.id, ctx.config.payments, started.reference, attempt.amount)
  return { attempt: attempt.id, provider: ctx.config.payments, ...started.checkout }
}

/** Asks the provider about every open attempt of an order and records the answers. */
export async function checkOrder(ctx, orderId) {
  if (!ctx.provider) return
  const open = await ctx.db.all(`select * from payments where order_id = $1 and provider = $2 and provider_order is not null order by created_at`, orderId, ctx.config.payments)
  // A paid result wins over an older failed one, whichever attempt it belongs to.
  const results = (await Promise.all(open.map(async (a) => (await ctx.provider.check(a)).map((r) => [a.id, r])))).flat()
  const order = { paid: 0, pending: 1, failed: 2 }
  const best = results.sort((a, b) => order[a[1].status] - order[b[1].status])
  for (const [id, r] of best.filter(([, r]) => r.status === 'paid')) await settle(ctx, id, r)
  if (best.length && best[0][1].status !== 'paid') await settle(ctx, ...best[0])
}

/** Runs every few minutes: late payments, abandoned orders. */
export async function sweep(ctx) {
  if (ctx.provider) {
    const waiting = await ctx.db.all(`select distinct o.id from orders o join payments p on p.order_id = o.id
      where o.status in ('created', 'pending', 'failed') and p.created_at > now() - interval '3 days' limit 50`)
    for (const o of waiting) await checkOrder(ctx, o.id).catch((e) => console.error('Payment check failed for', o.id, e.message))
  }
  await ctx.db.all(`update orders set status = 'abandoned' where status in ('created', 'failed') and created_at < now() - interval '2 days'`)
}
