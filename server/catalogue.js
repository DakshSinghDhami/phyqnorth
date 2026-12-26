/* Prices, readiness, batches and settings: the values in src/data with staff changes from the database on top. */
import { offerings as defaults } from '../src/data/catalogue.js'
import { site } from '../src/data/site.js'

export const settingDefaults = {
  contact: site.contact,
  social: site.social,
  questionLimit: site.questionLimit, // open questions at a time on a free account
  courier: null,       // paise for each order with printed notes; null until it is agreed
  courierExclude: '',  // PIN codes, or the first digits of them, that cannot be served
  responseTarget: '',  // shown to students once agreed, e.g. "within 3 working days"
}

export async function getSettings(db) {
  const saved = Object.fromEntries((await db.all('select key, value from settings')).map((r) => [r.key, r.value]))
  return { ...settingDefaults, ...saved }
}

/**
 * Seats are held by paid orders, payments being verified and checkouts started in the last 30 minutes.
 * A student's own unfinished checkout ($1) does not count against them.
 */
const seats = `(select count(*)::int from order_lines l join orders o on o.id = l.order_id where l.batch_id = b.id and not (o.user_id = $1 and o.status in ('created', 'failed'))
  and l.access <> 'revoked' and (o.status in ('paid', 'pending') or (o.status in ('created', 'failed') and o.created_at > now() - interval '30 minutes')))`

export const batchList = (db, userId, where = 'true', ...params) =>
  db.all(`select b.*, ${seats} as taken from batches b where ${where} order by b.starts_on nulls last, b.name`, userId ?? '', ...params)

export async function getCatalogue(db, config, userId) {
  const [prices, saved, batches, settings] = await Promise.all([
    db.all('select sku, price from prices'), db.all('select * from offering_settings'), batchList(db, userId, 'b.open'), getSettings(db),
  ])
  const price = Object.fromEntries(prices.map((p) => [p.sku, p.price]))
  const offerings = defaults.map((o) => {
    const s = saved.find((x) => x.offering_id === o.id)
    const mine = batches.filter((b) => b.offering_id === o.id).map((b) => ({
      id: b.id, name: b.name, venue: b.venue, timings: b.timings, startsOn: b.starts_on, endsOn: b.ends_on, sample: b.sample,
      seatsLeft: b.capacity == null ? null : Math.max(0, b.capacity - b.taken),
    }))
    const ready = s?.ready ?? o.ready
    const full = mine.length > 0 && mine.every((b) => b.seatsLeft === 0)
    // Outside test mode an offering sells only when it is ready, and classroom places need a real batch.
    const complete = ready && (!o.printed || settings.courier != null) && (o.id !== 'premium-offline-classes' || mine.length > 0)
    return {
      ...o, ready, full, batches: mine, accessDays: s?.access_days ?? null, pending: ready ? [] : s?.pending ?? o.pending,
      open: !full && (config.payments === 'test' || (config.payments !== 'off' && complete)),
      variants: o.variants.map((v) => ({ ...v, price: price[v.sku] ?? v.price })),
    }
  })
  return { offerings, settings, variant: (sku) => {
    for (const o of offerings) for (const v of o.variants) if (v.sku === sku) return { ...v, offering: o }
  } }
}
