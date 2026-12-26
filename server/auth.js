/* Accounts: registration, verification, sign-in, recovery and sessions. */
import { Router } from 'express'
import { z } from 'zod'
import { policyVersion } from '../src/data/legal.js'
import { Oops, can, checkPassword, hashPassword, normaliseMobile, parse, permissions, sha, sixDigits, token } from './lib.js'

const COOKIE = 'pqn_session'
const DAYS = 30
export const statuses = ['Class XI', 'Class XII', 'Preparing after Class XII', 'Other']

export const field = {
  text: (msg, max = 200) => z.string({ error: msg }).trim().min(1, msg).max(max, `Keep this under ${max} characters.`),
  email: z.string({ error: 'Enter an email address.' }).trim().toLowerCase().max(254).regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter an email address, such as name@example.com.'),
  mobile: z.string({ error: 'Enter a 10 digit Indian mobile number.' }).transform(normaliseMobile).pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10 digit Indian mobile number.')),
  password: z.string({ error: 'Choose a password.' }).min(8, 'Use at least 8 characters.').max(200),
  ticked: (msg) => z.literal(true, { error: msg }),
}
/** Accepts an empty string as "not given". */
export const blank = (schema) => z.preprocess((v) => (v === '' || v === undefined ? null : v), schema.nullable())

/** Reads the session cookie and sets req.user. */
export const session = ({ db }) => async (req, res, next) => {
  const raw = req.headers.cookie?.match(new RegExp(`(?:^|; )${COOKIE}=([\\w-]+)`))?.[1]
  if (raw) {
    req.sessionHash = sha(raw)
    req.user = await db.one('select u.* from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now() and not u.disabled and u.verified_at is not null', req.sessionHash)
  }
  next()
}
export const signedIn = (req, res, next) => next(req.user ? undefined : new Oops(401, 'Sign in to continue.'))
export const allow = (...what) => (req, res, next) =>
  next(!req.user ? new Oops(401, 'Sign in to continue.') : what.some((w) => can(req.user, w)) ? undefined : new Oops(403, 'Your account does not have access to this.'))

export const publicUser = (u) => u && {
  id: u.id, name: u.name, email: u.email, mobile: u.mobile, status: u.academic_status, minor: u.minor, marketing: u.marketing,
  role: u.role, can: permissions[u.role],
}

export function authRoutes(ctx) {
  const { db, mail, config } = ctx
  const r = Router()
  /** Counts tries in the database. `keyed` counts them for one account from one address. */
  const limit = (name, max, minutes, keyed = true) => async (req, res, next) => {
    if (ctx.noLimits) return next()
    const key = sha([name, req.ip, keyed ? String(req.body?.id ?? req.body?.email ?? '').trim().toLowerCase() : ''].join('|'))
    const row = await db.one(`insert into limits (key, hits, resets_at) values ($1, 1, now() + make_interval(mins => $2::int))
      on conflict (key) do update set hits = case when limits.resets_at < now() then 1 else limits.hits + 1 end,
        resets_at = case when limits.resets_at < now() then excluded.resets_at else limits.resets_at end returning hits`, key, minutes)
    next(row.hits > max ? new Oops(429, 'Too many attempts. Wait a few minutes and try again.') : undefined)
  }
  r.use(limit('all', 200, 15, false))
  const strict = limit('strict', 10, 15)
  const sending = limit('sending', 5, 15)

  const cookie = (value, seconds) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${config.url.startsWith('https') ? '; Secure' : ''}`
  async function open(res, user) {
    const value = token()
    await db.all('delete from sessions where expires_at < now()')
    await db.all(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${DAYS} days')`, sha(value), user.id)
    res.setHeader('Set-Cookie', cookie(value, DAYS * 86400))
  }

  const messages = {
    verify: ['Your PhyQNorth verification code', 'Use this code to finish creating your account'],
    reset: ['Reset your PhyQNorth password', 'Use this code to choose a new password'],
    email: ['Confirm your new PhyQNorth email', 'Use this code to confirm your new email address'],
  }
  /** Sends a code. Without an email account in development, the code is returned so it can be shown on screen. */
  async function sendCode(user, purpose, target = null) {
    const code = sixDigits()
    await db.all(`insert into codes (user_id, purpose, code_hash, target, expires_at) values ($1, $2, $3, $4, now() + interval '15 minutes')
      on conflict (user_id, purpose) do update set code_hash = excluded.code_hash, target = excluded.target, tries = 0, sent_at = now(), expires_at = excluded.expires_at`, user.id, purpose, sha(user.id + code), target)
    const [subject, line] = messages[purpose]
    const sent = await mail.send(target || user.email, subject, `Hello ${user.name},\n\n${line}: ${code}\n\nIt works for 15 minutes. If you did not ask for it, you can ignore this message. PhyQNorth will never ask you for this code.`, { secret: true })
    if (!mail.ready && !config.production) return { devCode: code }
    if (!sent) throw new Oops(503, 'We could not send the code just now. Please try again in a few minutes.')
    return {}
  }
  async function useCode(user, purpose, code) {
    const wrong = new Oops(422, 'That code does not match or has expired.', { fields: { code: 'That code does not match or has expired. Check it or ask for a new one.' } })
    // Counting the try in the same statement stops several guesses being checked at once.
    const row = user && await db.one('update codes set tries = tries + 1 where user_id = $1 and purpose = $2 and expires_at > now() and tries < 5 returning *', user.id, purpose)
    if (!row || row.code_hash !== sha(user.id + String(code).trim())) throw wrong
    const used = await db.one('delete from codes where user_id = $1 and purpose = $2 and code_hash = $3 returning target', user.id, purpose, row.code_hash)
    if (!used) throw wrong
    return used
  }
  const find = (id) => {
    const v = String(id ?? '').trim().toLowerCase()
    return v.includes('@') ? db.one('select * from users where email = $1', v) : db.one('select * from users where mobile = $1', normaliseMobile(v) || '-')
  }
  const taken = async (column, value, except = '') =>
    db.one(`select id from users where ${column} = $1 and id <> $2 and verified_at is not null`, value, except)

  r.post('/register', strict, async (req, res) => {
    const v = parse(z.object({
      name: field.text('Enter your full name.', 100), email: field.email, mobile: field.mobile, password: field.password,
      status: z.enum(statuses, { error: 'Choose your academic status.' }), minor: z.enum(['yes', 'no'], { error: 'Tell us whether you are 18 or older.' }),
      guardian: z.boolean().optional(), consent: field.ticked('Agree to the terms to create an account.'), marketing: z.boolean().default(false),
    }), req.body)
    const fields = {}
    if (v.minor === 'yes' && !v.guardian) fields.guardian = 'A parent or guardian needs to agree before you can register.'
    if (await taken('email', v.email)) fields.email = 'This email already has an account. Sign in instead.'
    if (await taken('mobile', v.mobile)) fields.mobile = 'This mobile number already has an account. Sign in instead.'
    if (Object.keys(fields).length) throw new Oops(422, 'Check the highlighted fields and try again.', { fields })
    const hash = await hashPassword(v.password)
    const user = await db.tx(async (t) => {
      // A sign-up that was never verified does not hold on to an email or mobile number.
      await t.all('delete from users where verified_at is null and (email = $1 or mobile = $2)', v.email, v.mobile)
      return t.one(`insert into users (id, name, email, mobile, academic_status, minor, marketing, password_hash, consent_version, consent_at)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, now()) returning *`, ctx.ref('STU'), v.name, v.email, v.mobile, v.status, v.minor === 'yes', v.marketing, hash, policyVersion)
    })
    res.json({ verify: user.email, ...(await sendCode(user, 'verify')) })
  })

  r.post('/verify', strict, async (req, res) => {
    const { email, code } = parse(z.object({ email: field.email, code: field.text('Enter the 6 digit code.', 10) }), req.body)
    const user = await db.one('select * from users where email = $1 and verified_at is null', email)
    await useCode(user, 'verify', code)
    await db.all('update users set verified_at = now() where id = $1', user.id)
    await open(res, user)
    res.json({ ok: true })
  })

  r.post('/resend', sending, async (req, res) => {
    const { email } = parse(z.object({ email: field.email }), req.body)
    const user = await db.one('select * from users where email = $1 and verified_at is null', email)
    res.json(user ? await sendCode(user, 'verify') : {})
  })

  // Checked against when an account does not exist, so that both cases take the same time.
  const decoy = hashPassword(token())
  r.post('/login', strict, async (req, res) => {
    const { id, password } = parse(z.object({ id: field.text('Enter your registered email or mobile number.'), password: field.text('Enter your password.') }), req.body)
    const user = await find(id)
    const right = await checkPassword(password, user?.password_hash ?? (await decoy))
    if (!user || !right || user.disabled) throw new Oops(401, 'We could not sign you in. Check your details or try again.')
    if (!user.verified_at) return res.json({ verify: user.email, ...(await sendCode(user, 'verify')) })
    await open(res, user)
    res.json({ ok: true })
  })

  // The answer is the same whether or not the account exists.
  r.post('/forgot', sending, async (req, res) => {
    const { id } = parse(z.object({ id: field.text('Enter your registered email or mobile number.') }), req.body)
    const user = await find(id)
    res.json(user?.verified_at && !user.disabled ? await sendCode(user, 'reset') : {})
  })
  r.post('/reset', strict, async (req, res) => {
    const v = parse(z.object({ id: field.text('Enter your registered email or mobile number.'), code: field.text('Enter the 6 digit code.', 10), password: field.password }), req.body)
    const user = await find(v.id)
    await useCode(user?.disabled ? null : user, 'reset', v.code)
    await db.all('update users set password_hash = $2 where id = $1', user.id, await hashPassword(v.password))
    await db.all('delete from sessions where user_id = $1', user.id)
    await open(res, user)
    res.json({ ok: true })
  })

  r.post('/logout', async (req, res) => {
    if (req.sessionHash) await db.all('delete from sessions where token_hash = $1', req.sessionHash)
    res.setHeader('Set-Cookie', cookie('', 0))
    res.json({ ok: true })
  })

  // ---------- Changes to your own account ----------
  r.post('/profile', signedIn, async (req, res) => {
    const v = parse(z.object({ name: field.text('Enter your full name.', 100), mobile: req.user.role === 'student' ? field.mobile : blank(field.mobile), status: blank(z.enum(statuses, { error: 'Choose your academic status.' })), marketing: z.boolean() }), req.body)
    if (v.mobile && await taken('mobile', v.mobile, req.user.id)) throw new Oops(422, 'Check the highlighted fields and try again.', { fields: { mobile: 'Another account already uses this.' } })
    await db.all('delete from users where verified_at is null and mobile = $1', v.mobile)
    await db.all('update users set name = $2, mobile = $3, academic_status = $4, marketing = $5 where id = $1', req.user.id, v.name, v.mobile, v.status, v.marketing)
    res.json({ ok: true })
  })
  const ownPassword = async (req) => {
    if (!(await checkPassword(String(req.body?.current ?? ''), req.user.password_hash))) throw new Oops(422, 'That is not your current password.', { fields: { current: 'That is not your current password.' } })
  }
  r.post('/password', signedIn, strict, async (req, res) => {
    const { password } = parse(z.object({ password: field.password }), req.body)
    await ownPassword(req)
    await db.all('update users set password_hash = $2 where id = $1', req.user.id, await hashPassword(password))
    await db.all('delete from sessions where user_id = $1 and token_hash <> $2', req.user.id, req.sessionHash)
    res.json({ ok: true })
  })
  r.post('/email', signedIn, strict, async (req, res) => {
    const { email } = parse(z.object({ email: field.email }), req.body)
    await ownPassword(req)
    if (await taken('email', email)) throw new Oops(422, 'Check the highlighted fields and try again.', { fields: { email: 'Another account already uses this.' } })
    res.json(await sendCode(req.user, 'email', email))
  })
  r.post('/email/confirm', signedIn, strict, async (req, res) => {
    const { target } = await useCode(req.user, 'email', req.body?.code)
    if (await taken('email', target)) throw new Oops(409, 'Another account already uses this email.')
    await db.all('delete from users where verified_at is null and email = $1', target)
    await db.all('update users set email = $2 where id = $1', req.user.id, target)
    res.json({ ok: true })
  })

  return { router: r, open }
}
