/* Staff area. `allow('orders')` and similar name the permission each route needs; see `permissions` in lib.js. */
import { Router } from 'express'
import { z } from 'zod'
import { offerings as offeringData } from '../src/data/catalogue.js'
import { answers, chapters, resources, types } from '../src/data/resources.js'
import { audience, ownedLines } from './access.js'
import { allow, blank, field } from './auth.js'
import { batchList, getCatalogue, getSettings } from './catalogue.js'
import { ownFile, savePart, sendFile } from './files.js'
import { Oops, audit, can, csv, hashPassword, json, missing, normaliseMobile, notify, parse, permissions, ref, same } from './lib.js'
import { checkOrder, grant, recordOfflinePayment, refund } from './orders.js'
import { addSample, removeSample } from './sample.js'
import { orderViews } from './student.js'
import { finish } from './tests.js'

const offeringIds = offeringData.map((o) => o.id)
const skuList = offeringData.flatMap((o) => o.variants.map((v) => v.sku))
const link = z.string().trim().max(1000).regex(/^https:\/\/\S+$/, 'Enter a full link that starts with https://')
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.')
const moment = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Choose a date and time.')
const whole = (msg, min = 1) => z.coerce.number({ error: msg }).int(msg).min(min, msg).max(1000000, msg)
const common = {
  offering_id: z.enum(offeringIds, { error: 'Choose an offering.' }),
  level: blank(z.enum(['xi', 'xii'])),
}
/** Staff records that are simply listed, saved and deleted. The keys are also the column names. */
const tables = {
  batches: z.object({ offering_id: common.offering_id, name: field.text('Name the batch.', 120), venue: blank(z.string().trim().max(300)), timings: blank(z.string().trim().max(200)), starts_on: blank(day), ends_on: blank(day), capacity: blank(whole('Enter a number of seats.')), open: z.boolean() }),
  classes: z.object({ ...common, batch_id: blank(z.string()), title: field.text('Name the class.'), description: blank(z.string().trim().max(3000)), starts_at: moment, minutes: whole('Enter the length in minutes.'), join_url: blank(link), venue: blank(z.string().trim().max(300)), recording_url: blank(link), cancelled: z.boolean().default(false) }),
  materials: z.object({ ...common, chapter: blank(z.string().max(120)), title: field.text('Name the material.'), description: blank(z.string().trim().max(3000)), url: blank(link), file_id: blank(z.string()), published: z.boolean(), position: z.coerce.number().int().default(0) })
    .refine((m) => m.url || m.file_id, { path: ['url'], message: 'Add a link or upload a file.' }),
  tests: z.object({ ...common, title: field.text('Name the test.'), instructions: blank(z.string().trim().max(5000)), minutes: whole('Enter the time allowed in minutes.'), marks_right: z.coerce.number().positive('Enter the marks for a correct answer.'), marks_wrong: z.coerce.number().min(0, 'Enter 0 or more.'), attempts_allowed: whole('Enter how many attempts are allowed.'), opens_at: blank(moment), closes_at: blank(moment), auto_release: z.boolean(), published: z.boolean() }),
}
const contentTypes = [...types.map((t) => t.id), 'faq', 'answer']
const builtIn = (type) => (type === 'answer' ? answers : type === 'faq' ? [] : resources.filter((r) => r.type === type))

export function adminRoutes(ctx, auth) {
  const { db, config } = ctx
  const r = Router()

  // ---------- First administrator ----------
  const noAdmin = async () => !(await db.one(`select id from users where role = 'admin' and verified_at is not null limit 1`))
  r.get('/setup', async (req, res) => res.json({ needed: await noAdmin(), key: config.production }))
  r.post('/setup', async (req, res) => {
    const v = parse(z.object({ name: field.text('Enter your full name.', 100), email: field.email, password: field.password, key: z.string().default('') }), req.body)
    if (config.production && !(config.setupKey && same(v.key, config.setupKey))) throw new Oops(403, 'The setup key is not right.', { fields: { key: 'Enter the SETUP_KEY from the server settings.' } })
    const hash = await hashPassword(v.password)
    const user = await db.tx(async (t) => {
      await t.all('select pg_advisory_xact_lock(7272)')
      if (await t.one(`select id from users where role = 'admin' and verified_at is not null limit 1`)) throw new Oops(409, 'An administrator already exists. Sign in instead.')
      if (await t.one('select id from users where email = $1 and verified_at is not null', v.email)) throw new Oops(422, 'Check the highlighted fields and try again.', { fields: { email: 'This email already has a student account. Use another one.' } })
      await t.all('delete from users where email = $1', v.email)
      return t.one(`insert into users (id, name, email, role, password_hash, verified_at) values ($1, $2, $3, 'admin', $4, now()) returning *`, ref('STF'), v.name, v.email, hash)
    })
    await audit(db, user, 'Set up the first administrator')
    await auth.open(res, user)
    res.json({ ok: true })
  })

  r.use((req, res, next) => next(!req.user ? new Oops(401, 'Sign in to continue.') : req.user.role === 'student' ? new Oops(403, 'This area is for staff.') : undefined))
  const log = (req, action, target, detail) => audit(db, req.user, action, target, detail)
  const like = (q) => `%${String(q ?? '').trim().toLowerCase().replace(/[\\%_]/g, '\\$&')}%`

  r.get('/overview', async (req, res) => {
    const n = await db.one(`select
      (select count(*)::int from orders where status in ('paid')) as paid,
      (select count(*)::int from orders where status in ('partial', 'pending')) + (select count(*)::int from payments where status = 'duplicate') as exceptions,
      (select count(*)::int from order_lines l join orders o on o.id = l.order_id where o.status = 'paid' and l.access = 'pending') as provisioning,
      (select count(*)::int from order_lines where dispatch in ('waiting', 'exception')) as dispatch,
      (select count(*)::int from questions where status in ('Received', 'Under review')) as questions,
      (select count(*)::int from enquiries where status <> 'Resolved') as enquiries,
      (select count(*)::int from users where role = 'student' and verified_at is not null) as students,
      (select count(*)::int from content where status in ('review', 'approved')) as content,
      (select count(*)::int from emails where status = 'failed' and created_at > now() - interval '7 days') as emails,
      (select count(*)::int from classes where sample) + (select count(*)::int from tests where sample) as sample`)
    const upcoming = await db.all('select id, title, offering_id, starts_at from classes where starts_at > now() and not cancelled order by starts_at limit 5')
    res.json({ ...n, upcoming, mail: ctx.mail.ready, payments: config.payments, development: !config.production })
  })

  // ---------- Orders, access and dispatch ----------
  const orderSelect = async (where, ...params) => {
    const list = await orderViews(db, where, ...params)
    const people = await db.all(`select distinct u.id, u.name, u.email, u.mobile, o.id as oid from users u join orders o on o.user_id = u.id where ${where}`, ...params)
    return list.map((o) => { const p = people.find((x) => x.oid === o.id); return { ...o, student: { id: p.id, name: p.name, email: p.email, mobile: p.mobile } } })
  }
  const views = {
    all: 'true', paid: `o.status = 'paid'`, unpaid: `o.status in ('created', 'failed', 'abandoned')`, refunded: `o.status = 'refunded'`,
    exceptions: `(o.status in ('partial', 'pending') or exists (select 1 from payments p where p.order_id = o.id and p.status = 'duplicate'))`,
    provisioning: `o.status = 'paid' and exists (select 1 from order_lines l where l.order_id = o.id and l.access = 'pending')`,
    dispatch: `exists (select 1 from order_lines l where l.order_id = o.id and l.dispatch in ('waiting', 'exception', 'dispatched'))`,
  }
  r.get('/orders', allow('orders'), async (req, res) => {
    const view = views[req.query.view] ?? views.all
    res.json(await orderSelect(`o.id in (select o.id from orders o join users u on u.id = o.user_id where ${view} and lower(o.id || ' ' || u.name || ' ' || u.email || ' ' || coalesce(u.mobile, '')) like $1 order by o.created_at desc limit 100)`, like(req.query.q)))
  })
  r.get('/orders/:id', allow('orders'), async (req, res) => {
    const [o] = await orderSelect('o.id = $1', req.params.id)
    if (!o) throw missing()
    const payments = await db.all('select id, provider, provider_payment, amount, currency, status, created_at from payments where order_id = $1 order by created_at', o.id)
    const { note } = await db.one('select note from orders where id = $1', o.id)
    const batches = await batchList(db, null, 'b.offering_id = any($2)', o.lines.map((l) => l.offering))
    res.json({ ...o, note, payments, batches: batches.map((b) => ({ id: b.id, offering: b.offering_id, name: b.name })) })
  })
  r.post('/orders', allow('payments'), async (req, res) => {
    const v = parse(z.object({ student: field.text('Enter the student’s registered email or mobile number.'), sku: z.enum(skuList, { error: 'Choose an option.' }), batch: blank(z.string()), reference: field.text('Enter the receipt or bank reference.') }), req.body)
    const id = v.student.toLowerCase()
    const user = await db.one(`select * from users where role = 'student' and verified_at is not null and (email = $1 or mobile = $2)`, id, normaliseMobile(id) || '-')
    if (!user) throw new Oops(422, 'No student account uses that.', { fields: { student: 'No student account uses this. Ask the student to sign up first; it is free.' } })
    const offering = offeringData.find((o) => o.variants.some((x) => x.sku === v.sku)).id
    const order = await recordOfflinePayment(ctx, user, { skus: [v.sku], batches: { [offering]: v.batch }, reference: v.reference })
    await log(req, 'Recorded an offline payment', order, v.reference)
    res.json({ id: order })
  })
  r.post('/orders/:id/check', allow('orders'), async (req, res) => { await checkOrder(ctx, req.params.id); res.json({ ok: true }) })
  r.post('/orders/:id/refund', allow('payments'), async (req, res) => {
    const { note } = parse(z.object({ note: field.text('Enter the refund reference and reason.', 500) }), req.body)
    await refund(ctx, req.params.id, note)
    await log(req, 'Recorded a refund', req.params.id, note)
    res.json({ ok: true })
  })
  r.post('/uploads', allow('academics', 'payments'), async (req, res) => res.json(await savePart(db, req, 60)))
  r.post('/orders/:id/invoice', allow('payments'), async (req, res) => {
    const file = await ownFile(db, req.user, req.body?.file)
    const o = file && await db.one('update orders set invoice_file = $2 where id = $1 and paid_at is not null returning user_id', req.params.id, file)
    if (!o) throw new Oops(422, 'Upload the invoice for a paid order.')
    await notify(ctx, { id: o.user_id }, { title: `Invoice added to order ${req.params.id}`, link: '/student/orders' })
    await log(req, 'Added an invoice', req.params.id)
    res.json({ ok: true })
  })
  r.post('/lines/:id/access', allow('dispatch', 'payments'), async (req, res) => {
    if (!(await grant(ctx, 'l.id = $1', req.params.id))) throw new Oops(409, 'This line is not waiting for access.')
    await log(req, 'Opened access', req.params.id)
    res.json({ ok: true })
  })
  r.post('/lines/:id/batch', allow('dispatch', 'academics'), async (req, res) => {
    const line = await db.one('select * from order_lines where id = $1', req.params.id)
    const [batch] = line ? await batchList(db, null, 'b.id = $2 and b.offering_id = $3', String(req.body?.batch), line.offering_id) : []
    if (!batch) throw new Oops(422, 'Choose a batch of the same offering.')
    if (batch.capacity != null && line.batch_id !== batch.id && batch.taken >= batch.capacity) throw new Oops(409, 'That batch is full.')
    await db.all('update order_lines set batch_id = $2 where id = $1', line.id, batch.id)
    await log(req, 'Changed batch', line.order_id, batch.name)
    res.json({ ok: true })
  })
  r.post('/lines/:id/dispatch', allow('dispatch'), async (req, res) => {
    const v = parse(z.object({ dispatch: z.enum(['waiting', 'dispatched', 'delivered', 'exception']), courier: blank(z.string().trim().max(100)), tracking: blank(z.string().trim().max(100)) })
      .refine((x) => x.dispatch !== 'dispatched' || x.tracking, { path: ['tracking'], message: 'Enter the tracking reference.' }), req.body)
    const before = await db.one(`select l.*, o.user_id from order_lines l join orders o on o.id = l.order_id where l.id = $1 and l.printed and o.status = 'paid'`, req.params.id)
    if (!before) throw missing()
    await db.all('update order_lines set dispatch = $2, courier_name = coalesce($3, courier_name), tracking = coalesce($4, tracking) where id = $1', before.id, v.dispatch, v.courier, v.tracking)
    if (v.dispatch !== before.dispatch && v.dispatch !== 'waiting') {
      const user = await db.one('select * from users where id = $1', before.user_id)
      await notify(ctx, user, v.dispatch === 'dispatched'
        ? { title: `Your printed notes from order ${before.order_id} have been dispatched`, body: `Tracking reference: ${v.tracking}`, link: '/student/notes', email: { subject: 'Your Physics Notes have been dispatched', text: `Hello ${user.name},\n\nYour order ${before.order_id} has been dispatched. Tracking reference: ${v.tracking}. View order details for updates.` } }
        : { title: v.dispatch === 'delivered' ? `Order ${before.order_id} was delivered` : `There is a delay with order ${before.order_id}`, body: v.dispatch === 'exception' ? 'We are looking into the delivery and will update you here.' : null, link: '/student/notes' })
    }
    await log(req, `Dispatch: ${v.dispatch}`, before.order_id, v.tracking)
    res.json({ ok: true })
  })
  r.post('/check-in', allow('dispatch', 'academics'), async (req, res) => {
    const code = String(req.body?.ticket ?? '').trim().toUpperCase()
    const l = await db.one(`select l.*, u.name as student, b.name as batch from order_lines l join orders o on o.id = l.order_id join users u on u.id = o.user_id left join batches b on b.id = l.batch_id where l.ticket = $1 and l.access = 'ready' and o.status = 'paid'`, code)
    if (!l) throw new Oops(404, 'This ticket is not valid.')
    if (!l.checked_in_at) await db.all('update order_lines set checked_in_at = now() where id = $1', l.id)
    await log(req, 'Checked in a student', code)
    res.json({ student: l.student, batch: l.batch, before: l.checked_in_at })
  })

  // ---------- Students ----------
  r.get('/students', allow('students', 'orders'), async (req, res) =>
    res.json(await db.all(`select u.id, u.name, u.email, u.mobile, u.academic_status as status, u.disabled, u.created_at, (select count(*)::int from orders o where o.user_id = u.id and o.status = 'paid') as paid
      from users u where role = 'student' and verified_at is not null and lower(name || ' ' || email || ' ' || coalesce(mobile, '') || ' ' || id) like $1 order by created_at desc limit 100`, like(req.query.q))))
  r.get('/students/:id', allow('students', 'orders'), async (req, res) => {
    const u = await db.one(`select id, name, email, mobile, academic_status as status, minor, marketing, disabled, consent_version, consent_at, created_at from users where id = $1 and role = 'student'`, req.params.id)
    if (!u) throw missing()
    const [orders, owned, enquiries, attempts] = await Promise.all([
      orderViews(db, 'o.user_id = $1', u.id), ownedLines(db, u.id),
      can(req.user, 'enquiries') ? db.all('select id, category, message, status, created_at from enquiries where user_id = $1 or email = $2 order by created_at desc', u.id, u.email) : [],
      can(req.user, 'students') ? db.all('select a.id, t.title, a.submitted_at, a.score, a.max_score from attempts a join tests t on t.id = a.test_id where a.user_id = $1 order by a.started_at desc', u.id) : [],
    ])
    res.json({ ...u, orders, owned: owned.map((l) => ({ id: l.id, name: l.name, label: l.label, access: l.access, batch: l.batch_name, expires: l.expires_at })), enquiries, attempts })
  })
  r.post('/students/:id/disabled', allow('students'), async (req, res) => {
    const off = req.body?.disabled === true
    const u = await db.one(`update users set disabled = $2 where id = $1 and role = 'student' returning id`, req.params.id, off)
    if (!u) throw missing()
    if (off) await db.all('delete from sessions where user_id = $1', u.id)
    await log(req, off ? 'Closed an account' : 'Reopened an account', u.id)
    res.json({ ok: true })
  })

  // ---------- Questions ----------
  r.get('/questions', allow('questions'), async (req, res) => {
    const open = req.query.view !== 'answered'
    res.json(await db.all(`select q.*, u.name as student, s.name as assignee, c.status as published from questions q join users u on u.id = q.user_id left join users s on s.id = q.assigned_to left join content c on c.question_id = q.id
      where (q.status in ('Received', 'Under review')) = $1 order by ${open ? 'q.priority desc, q.created_at' : 'q.answered_at desc nulls last'} limit 200`, open))
  })
  r.get('/questions/:id/file', allow('questions'), async (req, res) => sendFile(db, res, (await db.one('select file_id from questions where id = $1', req.params.id))?.file_id))
  r.post('/questions/:id', allow('questions'), async (req, res) => {
    const v = parse(z.object({ action: z.enum(['take', 'answer', 'close']), answer: z.string().trim().max(10000).default('') }).refine((x) => x.action === 'take' || x.answer, { path: ['answer'], message: 'Write a reply for the student.' }), req.body)
    const q = await db.one('select q.*, u.name as student, u.email from questions q join users u on u.id = q.user_id where q.id = $1', req.params.id)
    if (!q) throw missing()
    if (v.action === 'take') await db.all(`update questions set status = 'Under review', assigned_to = $2 where id = $1 and status in ('Received', 'Under review')`, q.id, req.user.id)
    else {
      await db.all(`update questions set status = 'Answered', answer = $2, answered_by = $3, answered_at = now() where id = $1`, q.id, v.answer, req.user.id)
      await notify(ctx, { id: q.user_id, email: q.email }, {
        title: `Your question ${q.id} has a reply`, link: '/student/my-questions',
        email: { subject: 'An answer to your Physics question is available', text: `Hello ${q.student},\n\nSign in and open My Questions to read the response.` },
      })
    }
    await log(req, { take: 'Took a question', answer: 'Answered a question', close: 'Closed a question' }[v.action], q.id)
    res.json({ ok: true })
  })
  // Starts a public answer. The student's words are not copied: staff write an anonymous version that then needs review.
  r.post('/questions/:id/publish', allow('questions'), async (req, res) => {
    const q = await db.one('select * from questions where id = $1', req.params.id)
    if (!q) throw missing()
    if (!q.publish_consent) throw new Oops(409, 'The student did not agree to publication.')
    if (q.status !== 'Answered') throw new Oops(409, 'Answer the question first.')
    const old = await db.one('select id from content where question_id = $1', q.id)
    if (old) return res.json(old)
    const id = ref('CNT', 10)
    const chapter = chapters.find((c) => c.name === q.chapter)
    await db.all(`insert into content (id, type, slug, data, question_id, author_id) values ($1, 'answer', $2, $3::jsonb, $4, $5)`, id, `answer-${q.id.toLowerCase()}`, json({ title: '', summary: '', text: q.answer, chapter: chapter?.slug ?? null }), q.id, req.user.id)
    res.json({ id })
  })
  r.get('/challenges', allow('questions'), async (req, res) =>
    res.json(await db.all('select e.*, u.name as student from challenge_entries e join users u on u.id = e.user_id order by e.feedback is not null, e.created_at desc limit 200')))
  r.post('/challenges', allow('questions'), async (req, res) => {
    const v = parse(z.object({ user: z.string(), slug: z.string(), feedback: field.text('Write your feedback.', 5000) }), req.body)
    const e = await db.one('update challenge_entries set feedback = $3 where user_id = $1 and slug = $2 returning slug', v.user, v.slug, v.feedback)
    if (!e) throw missing()
    await notify(ctx, { id: v.user }, { title: 'Feedback on your challenge answer', link: `/physics-universe/challenges/${e.slug}` })
    res.json({ ok: true })
  })

  // ---------- Enquiries ----------
  r.get('/enquiries', allow('enquiries'), async (req, res) => {
    const done = req.query.view === 'resolved'
    const list = await db.all(`select e.*, s.name as assignee, (select count(*)::int from enquiries x where x.id <> e.id and (x.email = e.email or x.mobile = e.mobile)) as earlier from enquiries e left join users s on s.id = e.assigned_to
      where (e.status = 'Resolved') = $1 order by e.created_at ${done ? 'desc' : ''} limit 200`, done)
    const messages = list.length ? await db.all('select m.*, u.name as author from enquiry_messages m left join users u on u.id = m.author_id where m.enquiry_id = any($1) order by m.created_at', list.map((e) => e.id)) : []
    res.json(list.map((e) => ({ ...e, messages: messages.filter((m) => m.enquiry_id === e.id) })))
  })
  r.post('/enquiries/:id', allow('enquiries'), async (req, res) => {
    const v = parse(z.object({ status: z.enum(['New', 'In progress', 'Resolved']).optional(), take: z.boolean().optional(), kind: z.enum(['reply', 'internal']).optional(), text: z.string().trim().max(5000).optional() })
      .refine((x) => !x.kind || x.text, { path: ['text'], message: 'Write something first.' }), req.body)
    const e = await db.one('select * from enquiries where id = $1', req.params.id)
    if (!e) throw missing()
    if (v.kind) {
      await db.all('insert into enquiry_messages (id, enquiry_id, author_id, kind, text) values ($1, $2, $3, $4, $5)', ref('MSG', 10), e.id, req.user.id, v.kind, v.text)
      if (v.kind === 'reply') {
        await ctx.mail.send(e.email, `Reply to your PhyQNorth enquiry ${e.id}`, `Hello ${e.name},\n\n${v.text}`)
        if (e.user_id) await notify(ctx, { id: e.user_id }, { title: `Reply to your request ${e.id}`, link: '/student/support' })
      }
    }
    const status = v.status ?? (e.status === 'New' && (v.kind || v.take) ? 'In progress' : e.status)
    await db.all('update enquiries set status = $2, assigned_to = case when $3 then $4 else assigned_to end where id = $1', e.id, status, !!(v.take || v.kind), req.user.id)
    await log(req, `Enquiry: ${v.kind ?? status}`, e.id)
    res.json({ ok: true })
  })

  // ---------- Prices and readiness ----------
  r.get('/catalogue', async (req, res) => {
    const { offerings } = await getCatalogue(db, config)
    const batches = await batchList(db, null)
    res.json({ offerings, batches })
  })
  r.post('/catalogue/:id', allow('settings'), async (req, res) => {
    const o = offeringData.find((x) => x.id === req.params.id)
    if (!o) throw missing()
    const v = parse(z.object({ ready: z.boolean(), access_days: blank(whole('Enter a number of days, or leave it empty.')), pending: z.array(z.string().trim().max(120)).max(12), prices: z.record(z.string(), whole('Enter a price in whole rupees.')) }), req.body)
    const before = (await getCatalogue(db, config)).offerings.find((x) => x.id === o.id)
    await db.all(`insert into offering_settings (offering_id, ready, access_days, pending) values ($1, $2, $3, $4::jsonb)
      on conflict (offering_id) do update set ready = excluded.ready, access_days = excluded.access_days, pending = excluded.pending`, o.id, v.ready, v.access_days, json(v.pending.filter(Boolean)))
    for (const x of o.variants) {
      const price = v.prices[x.sku]
      const old = before.variants.find((y) => y.sku === x.sku).price
      if (!price || price === old) continue
      await db.all('insert into prices (sku, price) values ($1, $2) on conflict (sku) do update set price = excluded.price', x.sku, price)
      await log(req, 'Changed a price', x.sku, `${old} to ${price}`)
    }
    if (before.ready !== v.ready) await log(req, v.ready ? 'Opened enrolment' : 'Closed enrolment', o.id)
    // Students who already paid get in as soon as the offering is ready.
    const opened = v.ready ? await grant(ctx, `l.access = 'pending' and l.offering_id = $1`, o.id) : 0
    res.json({ opened })
  })

  // ---------- Batches, classes, materials and tests ----------
  for (const [name, schema] of Object.entries(tables)) {
    const order = { batches: 'created_at desc', classes: 'starts_at desc', materials: 'offering_id, position, created_at', tests: 'created_at desc' }[name]
    r.get(`/${name}`, allow('academics'), async (req, res) => res.json(await (name === 'batches' ? batchList(db, null) : db.all(
      { classes: 'select c.*, (select count(*)::int from attendance a where a.class_id = c.id) as attended from classes c', materials: 'select m.*, f.name as file_name from materials m left join files f on f.id = m.file_id', tests: `select t.*, (select count(*)::int from test_questions q where q.test_id = t.id) as count, (select count(*)::int from attempts a where a.test_id = t.id and a.submitted_at is not null) as taken from tests t` }[name] + ` order by ${order} limit 500`))))
    r.post(`/${name}`, allow('academics'), async (req, res) => {
      const v = parse(schema, req.body)
      if (v.file_id) v.file_id = await ownFile(db, req.user, v.file_id) ?? (await db.one('select file_id from materials where file_id = $1', v.file_id))?.file_id ?? null
      if (v.batch_id && !(await db.one('select id from batches where id = $1 and offering_id = $2', v.batch_id, v.offering_id))) throw new Oops(422, 'Choose a batch of the same offering.', { fields: { batch_id: 'Choose a batch of the same offering.' } })
      if (name === 'tests' && v.published && !(req.body.id && await db.one('select id from test_questions where test_id = $1 limit 1', req.body.id))) throw new Oops(422, 'Add questions before you publish the test.', { fields: { published: 'Add questions before you publish the test.' } })
      const keys = Object.keys(schema.shape)
      const values = keys.map((k) => v[k] ?? null)
      const id = req.body.id ?? ref(name.slice(0, 3).toUpperCase(), 10)
      const before = req.body.id && await db.one(`select * from ${name} where id = $1`, id)
      if (req.body.id && !before) throw missing()
      if (before) await db.all(`update ${name} set ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, id, ...values)
      else await db.all(`insert into ${name} (id, ${keys.join(', ')}) values ($1, ${keys.map((_, i) => `$${i + 2}`).join(', ')})`, id, ...values)
      await log(req, `${before ? 'Changed' : 'Added'} ${name}`, id, v.title ?? v.name)
      if (name === 'classes') await tellClass(before, { ...v, id })
      res.json({ id })
    })
    r.delete(`/${name}/:id`, allow('academics'), async (req, res) => {
      if (name === 'batches' && await db.one(`select l.id from order_lines l join orders o on o.id = l.order_id where l.batch_id = $1 and o.status in ('paid', 'pending') limit 1`, req.params.id)) throw new Oops(409, 'Students have paid for this batch. Close it instead of deleting it.')
      if (name === 'tests' && await db.one('select id from attempts where test_id = $1 limit 1', req.params.id)) throw new Oops(409, 'Students have taken this test. Unpublish it instead of deleting it.')
      const x = await db.one(`delete from ${name} where id = $1 returning id`, req.params.id)
      if (!x) throw missing()
      await log(req, `Deleted ${name}`, x.id)
      res.json({ ok: true })
    })
  }
  const when = (t) => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })
  /** Students hear about a new, moved or cancelled class. */
  async function tellClass(before, c) {
    if (new Date(c.starts_at) < new Date()) return
    const title = !before && !c.cancelled ? `New class: ${c.title}` : before && !before.cancelled && c.cancelled ? `Cancelled: ${c.title}` : before && !c.cancelled && +new Date(before.starts_at) !== +new Date(c.starts_at) ? `New time: ${c.title}` : null
    if (!title) return
    const urgent = before && ((s) => ({ email: { subject: s, text: `Hello,\n\n${s}. ${c.cancelled ? 'This class will not take place.' : `It is now on ${when(c.starts_at)}, India time.`} Check My Courses for the schedule.` } }))(title)
    for (const p of await audience(db, c)) await notify(ctx, p, { title, body: `${when(c.starts_at)}, India time`, link: '/student/courses', ...urgent })
  }
  r.get('/classes/:id/attendance', allow('academics'), async (req, res) => {
    const c = await db.one('select * from classes where id = $1', req.params.id)
    if (!c) throw missing()
    const joined = await db.all('select user_id, joined_at from attendance where class_id = $1', c.id)
    res.json((await audience(db, c)).map((p) => ({ name: p.name, joinedAt: joined.find((j) => j.user_id === p.id)?.joined_at ?? null })))
  })
  r.get('/materials/:id/open', allow('academics'), async (req, res) => sendFile(db, res, (await db.one('select file_id from materials where id = $1', req.params.id))?.file_id))

  const question = z.object({ chapter: blank(z.string().trim().max(120)), question: field.text('Write the question.', 5000), options: z.array(field.text('Fill in every option.', 1000)).min(2, 'Add at least two options.').max(6), answer: z.coerce.number().int().min(0), solution: blank(z.string().trim().max(5000)) })
    .refine((q) => q.answer < q.options.length, { path: ['answer'], message: 'Choose the correct option.' })
  r.get('/tests/:id/questions', allow('academics'), async (req, res) => res.json(await db.all('select * from test_questions where test_id = $1 order by position', req.params.id)))
  r.post('/tests/:id/questions', allow('academics'), async (req, res) => {
    const list = z.array(question).max(300).safeParse(req.body?.questions)
    if (!list.success) {
      const i = list.error.issues[0]
      throw new Oops(422, typeof i.path[0] === 'number' ? `Question ${i.path[0] + 1}: ${i.message}` : i.message)
    }
    await db.tx(async (t) => {
      if (!(await t.one('select id from tests where id = $1 for update', req.params.id))) throw missing()
      if (await t.one('select id from attempts where test_id = $1 limit 1', req.params.id)) throw new Oops(409, 'Students have already started this test, so its questions are fixed. Create a new test for changes.')
      await t.all('delete from test_questions where test_id = $1', req.params.id)
      for (const [i, q] of list.data.entries()) await t.all('insert into test_questions (id, test_id, position, chapter, question, options, answer, solution) values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)', ref('TQ', 10), req.params.id, i + 1, q.chapter, q.question, json(q.options), q.answer, q.solution)
      if (!list.data.length) await t.all('update tests set published = false where id = $1', req.params.id)
    })
    await log(req, 'Saved test questions', req.params.id, `${list.data.length} questions`)
    res.json({ ok: true })
  })
  r.get('/tests/:id/results', allow('academics'), async (req, res) => res.json(await db.all('select a.id, u.name as student, u.id as student_id, a.started_at, a.submitted_at, a.score, a.max_score, a.correct, a.wrong, a.skipped from attempts a join users u on u.id = a.user_id where a.test_id = $1 order by a.score desc nulls last', req.params.id)))
  r.post('/tests/:id/release', allow('academics'), async (req, res) => {
    const t = await db.one('select * from tests where id = $1', req.params.id)
    if (!t) throw missing()
    for (const a of await db.all('select id from attempts where test_id = $1 and submitted_at is null and due_at < now()', t.id)) await finish(db, a)
    if (!t.released_at) {
      await db.all('update tests set released_at = now() where id = $1', t.id)
      for (const u of await db.all('select distinct u.* from users u join attempts a on a.user_id = u.id where a.test_id = $1', t.id)) await notify(ctx, u, { title: `Results released: ${t.title}`, link: '/student/tests' })
      await log(req, 'Released results', t.id)
    }
    res.json({ ok: true })
  })
  // Gives a student whose test was interrupted another attempt, by removing the interrupted one.
  r.delete('/attempts/:id', allow('academics'), async (req, res) => {
    const a = await db.one('delete from attempts where id = $1 returning test_id, user_id', req.params.id)
    if (!a) throw missing()
    await log(req, 'Reset a test attempt', a.test_id, a.user_id)
    res.json({ ok: true })
  })

  r.post('/announcements', allow('academics'), async (req, res) => {
    const v = parse(z.object({ offering_id: common.offering_id, batch_id: blank(z.string()), title: field.text('Write a heading.', 140), body: field.text('Write the message.', 2000), email: z.boolean().default(false) }), req.body)
    const people = await audience(db, v)
    for (const p of people) await notify(ctx, p, { title: v.title, body: v.body, link: '/student', ...(v.email && { email: { subject: v.title, text: `Hello ${p.name},\n\n${v.body}` } }) })
    await log(req, 'Sent an announcement', v.offering_id, `${v.title} (${people.length} students)`)
    res.json({ sent: people.length })
  })

  // ---------- Library, FAQs and published answers ----------
  r.get('/content', allow('content'), async (req, res) => {
    const rows = await db.all('select c.id, c.type, c.slug, c.data, c.status, c.live is not null as live, c.reviewed_by, c.updated_at, c.question_id, u.name as author from content c left join users u on u.id = c.author_id order by c.updated_at desc')
    const original = contentTypes.flatMap((type) => builtIn(type).filter((x) => !rows.some((c) => c.type === type && c.slug === x.slug)).map((x) => ({ type, slug: x.slug, data: { title: x.title }, status: 'published', live: true, original: true })))
    res.json([...rows, ...original])
  })
  const contentData = z.object({ title: field.text('Write a title.'), summary: z.string().trim().max(500).default(''), text: z.string().trim().max(30000).default('') }).loose()
  r.post('/content', allow('content'), async (req, res) => {
    const v = parse(z.object({ id: z.string().optional(), type: z.enum(contentTypes, { error: 'Choose what this is.' }), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use small letters, numbers and hyphens.').max(120) }), req.body)
    const data = parse(contentData, req.body.data)
    if (json(data).length > 60000) throw new Oops(422, 'This is too long.')
    const clash = await db.one('select id from content where type = $1 and slug = $2 and id <> $3', v.type, v.slug, v.id ?? '')
    if (clash) throw new Oops(422, 'Check the highlighted fields and try again.', { fields: { slug: 'Another item already uses this address.' } })
    const id = v.id ?? ref('CNT', 10)
    // Any edit goes back to draft. What visitors already see stays until the new version is published.
    if (v.id) {
      if (!(await db.one(`update content set slug = case when live is null then $2 else slug end, data = $3::jsonb, status = 'draft', reviewed_by = null, updated_at = now() where id = $1 returning id`, id, v.slug, json(data)))) throw missing()
    } else await db.all('insert into content (id, type, slug, data, author_id) values ($1, $2, $3, $4::jsonb, $5)', id, v.type, v.slug, json(data), req.user.id)
    await log(req, 'Edited content', `${v.type}/${v.slug}`)
    res.json({ id })
  })
  r.post('/content/:id/step', allow('content'), async (req, res) => {
    const c = await db.one('select c.*, q.publish_consent from content c left join questions q on q.id = c.question_id where c.id = $1', req.params.id)
    if (!c) throw missing()
    const step = req.body?.step
    const rules = {
      submit: ['content', ['draft'], 'review'], approve: ['review', ['review'], 'approved'], return: ['review', ['review', 'approved'], 'draft'],
      publish: ['publish', ['approved'], 'published'], archive: ['publish', ['draft', 'review', 'approved', 'published'], 'archived'], restore: ['publish', ['archived'], 'draft'],
    }
    const rule = rules[step]
    if (!rule) throw missing()
    if (!can(req.user, rule[0])) throw new Oops(403, 'Your role cannot do this step.')
    if (!rule[1].includes(c.status)) throw new Oops(409, 'This item has moved on. Refresh the page.')
    if (step === 'publish' && c.question_id && !c.publish_consent) throw new Oops(409, 'The student did not agree to publication.')
    await db.all(`update content set status = $2, reviewed_by = case when $3 = 'approve' then $4 else reviewed_by end, updated_at = now(),
      live = case when $3 = 'publish' then data || jsonb_build_object('reviewedBy', reviewed_by) when $3 = 'archive' then null else live end where id = $1`, c.id, rule[2], step, req.user.name)
    await log(req, `Content: ${step}`, `${c.type}/${c.slug}`)
    res.json({ ok: true })
  })

  // ---------- Settings, staff and records ----------
  r.get('/settings', allow('settings'), async (req, res) => {
    const s = await getSettings(db)
    res.json({ contact: s.contact, social: s.social, questionLimit: s.questionLimit, courier: s.courier, courierExclude: s.courierExclude, responseTarget: s.responseTarget })
  })
  r.post('/settings', allow('settings'), async (req, res) => {
    const line = blank(z.string().trim().max(300))
    const v = parse(z.object({
      contact: z.object({ phone: line, whatsapp: line, email: line, hours: line, address: line }), social: z.object({ youtube: blank(link), instagram: blank(link), facebook: blank(link), linkedin: blank(link) }),
      questionLimit: whole('Enter a number.', 0), courier: blank(z.coerce.number({ error: 'Enter an amount in rupees.' }).min(0, 'Enter an amount in rupees.').max(10000).transform((n) => Math.round(n * 100))), courierExclude: z.string().max(5000).default(''), responseTarget: z.string().trim().max(120).default(''),
    }), req.body)
    for (const [k, x] of Object.entries(v)) await db.all('insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value', k, json(x))
    await log(req, 'Changed settings')
    res.json({ ok: true })
  })
  r.get('/staff', allow('staff'), async (req, res) => res.json({ roles: Object.keys(permissions).filter((x) => x !== 'student'), staff: await db.all(`select id, name, email, role, disabled, created_at from users where role <> 'student' order by created_at`) }))
  r.post('/staff', allow('staff'), async (req, res) => {
    const role = z.enum(Object.keys(permissions).filter((x) => x !== 'student'), { error: 'Choose a role.' })
    if (req.body?.id) {
      const v = parse(z.object({ id: z.string(), role, disabled: z.boolean() }), req.body)
      if (v.id === req.user.id) throw new Oops(409, 'You cannot change your own role. Ask another administrator.')
      if (!(await db.one(`update users set role = $2, disabled = $3 where id = $1 and role <> 'student' returning id`, v.id, v.role, v.disabled))) throw missing()
      if (v.disabled) await db.all('delete from sessions where user_id = $1', v.id)
      await log(req, 'Changed a staff account', v.id, v.disabled ? 'closed' : v.role)
      return res.json({ ok: true })
    }
    const v = parse(z.object({ name: field.text('Enter their full name.', 100), email: field.email, role, password: field.password }), req.body)
    if (await db.one('select id from users where email = $1', v.email)) throw new Oops(422, 'Check the highlighted fields and try again.', { fields: { email: 'This email already has an account.' } })
    const id = ref('STF')
    await db.all('insert into users (id, name, email, role, password_hash, verified_at) values ($1, $2, $3, $4, $5, now())', id, v.name, v.email, v.role, await hashPassword(v.password))
    await log(req, 'Added a staff account', id, v.role)
    res.json({ id })
  })
  r.get('/audit', allow('staff'), async (req, res) => res.json(await db.all('select a.*, u.name as staff from audit a left join users u on u.id = a.staff_id order by a.created_at desc limit 300')))
  r.get('/emails', allow('staff', 'enquiries'), async (req, res) => res.json(await db.all('select id, recipient, subject, status, error, created_at from emails order by created_at desc limit 200')))

  const reports = {
    orders: `select o.id as order_id, o.status, o.created_at, o.paid_at, o.invoice_no, u.id as student_id, u.name as student, u.email, u.mobile, l.sku, l.name as offering, l.label, l.base / 100.0 as base, l.gst / 100.0 as gst, l.total / 100.0 as line_total, o.courier / 100.0 as order_courier, o.total / 100.0 as order_total, l.access, l.dispatch, l.tracking from order_lines l join orders o on o.id = l.order_id join users u on u.id = o.user_id order by o.created_at desc`,
    payments: `select p.id as attempt, p.order_id, p.provider, p.provider_order, p.provider_payment, p.amount / 100.0 as amount, p.currency, p.status, p.created_at, p.settled_at from payments p order by p.created_at desc`,
    dispatch: `select l.order_id, l.name, l.label, l.dispatch, l.courier_name, l.tracking, u.name as student, u.mobile, o.details->>'address' as address, o.details->>'city' as city, o.details->>'region' as state, o.details->>'pin' as pin from order_lines l join orders o on o.id = l.order_id join users u on u.id = o.user_id where l.dispatch is not null order by o.paid_at`,
    enquiries: `select id, category, status, name, email, mobile, message, source, created_at from enquiries order by created_at desc`,
    students: `select id, name, email, mobile, academic_status, minor, marketing, consent_version, consent_at, created_at from users where role = 'student' and verified_at is not null order by created_at desc`,
  }
  r.get('/export/:name', allow('export'), async (req, res) => {
    const sql = Object.hasOwn(reports, req.params.name) && reports[req.params.name]
    if (!sql) throw missing()
    await log(req, 'Downloaded a report', req.params.name)
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="phyqnorth-${req.params.name}.csv"` }).send(csv(await db.all(sql)))
  })

  // ---------- Sample classes, tests and notes, to try the site before the real ones exist ----------
  r.post('/sample', allow('settings'), async (req, res) => {
    await addSample(db, config.url)
    await log(req, 'Added sample content')
    res.json({ ok: true })
  })
  r.delete('/sample', allow('settings'), async (req, res) => {
    await removeSample(db)
    await log(req, 'Removed sample content')
    res.json({ ok: true })
  })
  return r
}
