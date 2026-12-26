/* What a student has paid for, and the classes, tests and materials that opens. Every private page and file asks here. */
import { levelsOf } from '../src/data/catalogue.js'

/** All paid lines, with an expired one marked as such. */
export async function ownedLines(db, userId) {
  const rows = await db.all(`select l.*, o.paid_at, o.id as order_ref, b.name as batch_name, b.venue as batch_venue, b.timings as batch_timings, b.starts_on as batch_starts
    from order_lines l join orders o on o.id = l.order_id left join batches b on b.id = l.batch_id
    where o.user_id = $1 and o.status = 'paid' order by o.paid_at desc, l.id`, userId)
  return rows.map((l) => ({ ...l, access: l.access === 'ready' && l.expires_at && new Date(l.expires_at) < new Date() ? 'expired' : l.access }))
}

/** Does any open purchase cover this class, test or material? */
export const covers = (lines, x) =>
  lines.some((l) => l.access === 'ready' && l.offering_id === x.offering_id && (!x.level || levelsOf(l.sku).includes(x.level)) && (!x.batch_id || x.batch_id === l.batch_id))

export const isPaid = (lines) => lines.some((l) => l.access === 'ready' || l.access === 'pending')

/** Everyone whose open purchase covers x. Used to tell students about changes. */
export async function audience(db, x) {
  const rows = await db.all(`select l.*, u.id as uid, u.name as uname, u.email from order_lines l join orders o on o.id = l.order_id join users u on u.id = o.user_id
    where o.status = 'paid' and l.offering_id = $1 and l.access = 'ready' and (l.expires_at is null or l.expires_at > now()) and not u.disabled`, x.offering_id)
  const people = new Map()
  for (const l of rows) if (covers([l], x)) people.set(l.uid, { id: l.uid, name: l.uname, email: l.email })
  return [...people.values()]
}
