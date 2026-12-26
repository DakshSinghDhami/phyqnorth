import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

/** An error whose message is meant for the person using the site. `fields` puts it beside a form field. */
export class Oops extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}
export const missing = () => new Oops(404, 'We could not find that.')

const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Readable reference such as PQN-7K2MFA. */
export const ref = (prefix, size = 8) => `${prefix}-${Array.from({ length: size }, () => letters[randomInt(letters.length)]).join('')}`
export const token = () => randomBytes(32).toString('hex')
export const sixDigits = () => String(randomInt(100000, 1000000))
export const sha = (text) => createHash('sha256').update(text).digest('hex')
export const same = (a, b) => {
  const [x, y] = [Buffer.from(String(a)), Buffer.from(String(b))]
  return x.length === y.length && timingSafeEqual(x, y)
}

const derive = promisify(scrypt)
const cost = { N: 32768, r: 8, p: 3, maxmem: 128 * 1024 * 1024 }
export async function hashPassword(password) {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${(await derive(password.normalize('NFKC'), salt, 32, cost)).toString('base64')}`
}
export async function checkPassword(password, stored) {
  const [, salt, hash] = stored.split('$')
  return timingSafeEqual(await derive(password.normalize('NFKC'), Buffer.from(salt, 'base64'), 32, cost), Buffer.from(hash, 'base64'))
}

/** Runs a zod schema and turns its first message for each field into form errors. */
export function parse(schema, input) {
  const r = schema.safeParse(input ?? {})
  if (r.success) return r.data
  const fields = {}
  for (const i of r.error.issues) fields[i.path[0] ?? 'form'] ??= i.message
  throw new Oops(422, 'Check the highlighted fields and try again.', { fields })
}

export const normaliseMobile = (v) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
export const json = (v) => JSON.stringify(v ?? null)

/** Staff roles and what each one may do. `admin` may do everything. */
export const permissions = {
  student: [],
  editor: ['content', 'academics'],
  reviewer: ['content', 'review', 'questions'],
  publisher: ['content', 'review', 'publish', 'academics'],
  support: ['enquiries', 'orders', 'dispatch'],
  finance: ['orders', 'payments', 'export'],
  admin: ['content', 'review', 'publish', 'academics', 'questions', 'enquiries', 'orders', 'dispatch', 'payments', 'export', 'students', 'settings', 'staff'],
}
export const can = (user, what) => !!user && permissions[user.role].includes(what)

export const audit = (db, staff, action, target, detail) =>
  db.all('insert into audit (id, staff_id, action, target, detail) values ($1, $2, $3, $4, $5)', ref('LOG', 12), staff?.id ?? null, action, target ?? null, detail ?? null)

/** Adds an update to a student's account and, when `email` is given, sends it to them too. */
export async function notify(ctx, user, { title, body = null, link = null, email }) {
  await ctx.db.all('insert into notifications (id, user_id, title, body, link) values ($1, $2, $3, $4, $5)', ref('NTF', 12), user.id, title, body, link)
  if (email) await ctx.mail.send(user.email, email.subject, email.text)
}

/** Spreadsheet file. Cells that a spreadsheet would run as a formula are made plain text. */
export function csv(rows) {
  if (!rows.length) return 'No records\n'
  const cell = (v) => {
    let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v)
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  const keys = Object.keys(rows[0])
  return '\ufeff' + [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
