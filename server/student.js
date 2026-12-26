/* The student's own pages. Every query is limited to the signed-in account. */
import { Router } from 'express'
import { z } from 'zod'
import { chapters } from '../src/data/resources.js'
import { covers, isPaid, ownedLines } from './access.js'
import { blank, field, publicUser, signedIn } from './auth.js'
import { getSettings } from './catalogue.js'
import { ownFile, savePart, sendFile } from './files.js'
import { Oops, missing, parse, ref } from './lib.js'
import { checkOrder, placeOrder, settle, startPayment } from './orders.js'
import { supportRequest } from './public.js'
import { listTests, testRoutes } from './tests.js'

const JOIN_EARLY = 15 // minutes before a class that the joining link opens

const lineView = (l) => ({
  id: l.id, sku: l.sku, offering: l.offering_id, name: l.name, label: l.label, printed: l.printed, access: l.access, expiresAt: l.expires_at, base: l.base, orderId: l.order_id, paidAt: l.paid_at,
  batch: l.batch_id && { id: l.batch_id, name: l.batch_name, venue: l.batch_venue, timings: l.batch_timings, startsOn: l.batch_starts },
  dispatch: l.dispatch, courierName: l.courier_name, tracking: l.tracking, ticket: l.access === 'ready' ? l.ticket : null, checkedInAt: l.checked_in_at,
})

export async function orderViews(db, where, ...params) {
  const orders = await db.all(`select * from orders o where ${where} order by created_at desc`, ...params)
  if (!orders.length) return []
  const lines = await db.all(`select l.*, b.name as batch_name from order_lines l left join batches b on b.id = l.batch_id where l.order_id in (select id from orders o where ${where}) order by l.id`, ...params)
  return orders.map((o) => ({
    id: o.id, status: o.status, base: o.base, gst: o.gst, courier: o.courier, courierPending: o.courier_pending, total: o.total, details: o.details, invoiceNo: o.invoice_no, invoiceFile: !!o.invoice_file,
    provider: o.provider, createdAt: o.created_at, paidAt: o.paid_at, refundedAt: o.refunded_at, printed: lines.some((l) => l.order_id === o.id && l.printed), lines: lines.filter((l) => l.order_id === o.id).map(lineView),
  }))
}

export const questionView = (q) => ({ id: q.id, level: q.level, chapter: q.chapter, question: q.question, attempt: q.attempt, file: q.file_id, status: q.status, answer: q.status === 'Answered' ? q.answer : null, answeredAt: q.answered_at, createdAt: q.created_at })

export function studentRoutes(ctx) {
  const { db, config } = ctx
  const r = Router()

  r.get('/me', async (req, res) => {
    if (!req.user) return res.json({ user: null })
    const id = req.user.id
    const [saved, orders, owned, questions, entries, unread] = await Promise.all([
      db.all('select slug from saved where user_id = $1 order by created_at desc', id), orderViews(db, 'o.user_id = $1', id), ownedLines(db, id),
      db.all('select * from questions where user_id = $1 order by created_at desc', id), db.all('select slug, text, feedback from challenge_entries where user_id = $1', id),
      db.one('select count(*)::int as n from notifications where user_id = $1 and read_at is null', id),
    ])
    res.json({ user: { ...publicUser(req.user), saved: saved.map((s) => s.slug) }, orders, owned: owned.map(lineView), questions: questions.map(questionView), attempts: entries, unread: unread.n })
  })

  r.use(signedIn)

  // ---------- Learning ----------
  r.get('/learning', async (req, res) => {
    const lines = await ownedLines(db, req.user.id)
    const [classes, materials, tests] = await Promise.all([
      db.all(`select c.*, a.joined_at from classes c left join attendance a on a.class_id = c.id and a.user_id = $1 where not c.cancelled or c.starts_at > now() - interval '1 day' order by c.starts_at`, req.user.id),
      db.all('select id, offering_id, level, chapter, title, description, url is not null as link, sample from materials where published order by position, created_at'),
      listTests(db, req.user, lines),
    ])
    res.json({
      classes: classes.filter((c) => covers(lines, c)).map((c) => ({
        id: c.id, offering: c.offering_id, title: c.title, description: c.description, startsAt: c.starts_at, minutes: c.minutes, venue: c.venue, cancelled: c.cancelled,
        online: !!c.join_url, recording: !!c.recording_url, attended: !!c.joined_at, sample: c.sample,
      })),
      materials: materials.filter((m) => covers(lines, m)).map((m) => ({ id: m.id, offering: m.offering_id, level: m.level, chapter: m.chapter, title: m.title, description: m.description, link: m.link, sample: m.sample })),
      tests, joinEarly: JOIN_EARLY,
    })
  })
  // The address of a class or a file is never on the page. It is handed out here, after the check.
  const need = async (req, table) => {
    const x = await db.one(`select * from ${table} where id = $1`, req.params.id)
    if (!x || !covers(await ownedLines(db, req.user.id), x)) throw new Oops(403, 'Access restricted. View the offering required to open this.')
    return x
  }
  r.post('/classes/:id/join', async (req, res) => {
    const c = await need(req, 'classes')
    const start = new Date(c.starts_at).getTime()
    if (c.cancelled || !c.join_url) throw new Oops(409, 'There is no joining link for this class.')
    if (Date.now() < start - JOIN_EARLY * 60000) throw new Oops(409, `The joining link opens ${JOIN_EARLY} minutes before the class.`)
    if (Date.now() > start + (c.minutes + 30) * 60000) throw new Oops(409, 'This class has ended.')
    await db.all('insert into attendance (class_id, user_id) values ($1, $2) on conflict do nothing', c.id, req.user.id)
    res.json({ url: c.join_url })
  })
  r.post('/classes/:id/recording', async (req, res) => {
    const c = await need(req, 'classes')
    if (!c.recording_url) throw missing()
    res.json({ url: c.recording_url })
  })
  r.get('/materials/:id/open', async (req, res) => {
    const m = await need(req, 'materials')
    if (!m.published) throw missing()
    if (m.url) return res.redirect(m.url)
    await sendFile(db, res, m.file_id)
  })
  testRoutes(r, ctx)

  // ---------- Saved resources and challenges ----------
  r.post('/saved', async (req, res) => {
    const { slug, on } = parse(z.object({ slug: field.text('Missing resource.', 150), on: z.boolean() }), req.body)
    if (on) await db.all('insert into saved (user_id, slug) values ($1, $2) on conflict do nothing', req.user.id, slug)
    else await db.all('delete from saved where user_id = $1 and slug = $2', req.user.id, slug)
    res.json({ ok: true })
  })
  r.post('/challenges', async (req, res) => {
    const { slug, text } = parse(z.object({ slug: field.text('Missing challenge.', 150), text: field.text('Write your reasoning first.', 5000) }), req.body)
    await db.all('insert into challenge_entries (user_id, slug, text) values ($1, $2, $3) on conflict do nothing', req.user.id, slug, text)
    res.json({ ok: true })
  })

  // ---------- Ask Agarwal Sir ----------
  r.post('/uploads', async (req, res) => res.json(await savePart(db, req, 5)))
  r.post('/questions', async (req, res) => {
    const v = parse(z.object({
      level: z.enum(['xi', 'xii', 'repeat'], { error: 'Choose your class.' }),
      chapter: z.string({ error: 'Choose a chapter, or “Not sure”.' }).refine((c) => ['Another chapter', 'Not sure', ...chapters.map((x) => x.name)].includes(c), 'Choose a chapter, or “Not sure”.'),
      question: z.string().trim().min(15, 'Describe the question in a little more detail.').max(5000, 'Keep this under 5,000 characters.'),
      attempt: field.text('Show what you tried, even if it is only the first step.', 5000), publish: z.boolean().default(false), file: blank(z.string()),
    }), req.body)
    const priority = isPaid(await ownedLines(db, req.user.id))
    const { questionLimit } = await getSettings(db)
    const id = await db.tx(async (t) => {
      await t.one('select id from users where id = $1 for update', req.user.id)
      const { n } = await t.one(`select count(*)::int as n from questions where user_id = $1 and status in ('Received', 'Under review')`, req.user.id)
      if (!priority && n >= questionLimit) throw new Oops(409, `Free accounts can have ${questionLimit} open questions at a time. You can ask another when one is answered.`)
      const q = ref('Q')
      await t.all('insert into questions (id, user_id, level, chapter, question, attempt, file_id, publish_consent, priority) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        q, req.user.id, v.level, v.chapter, v.question, v.attempt, await ownFile(t, req.user, v.file), v.publish, priority)
      return q
    })
    res.json({ id })
  })
  r.get('/questions/:id/file', async (req, res) => {
    const q = await db.one('select file_id from questions where id = $1 and user_id = $2', req.params.id, req.user.id)
    await sendFile(db, res, q?.file_id)
  })

  // ---------- Orders ----------
  const own = async (req) => {
    const o = await db.one('select * from orders where id = $1 and user_id = $2', req.params.id, req.user.id)
    if (!o) throw missing()
    return o
  }
  r.post('/orders', async (req, res) => {
    const v = parse(z.object({
      skus: z.array(z.string()).max(12), expected: z.number().int(), batches: z.record(z.string(), z.string()).default({}), terms: field.ticked('Read and accept the terms before you pay.'),
      details: z.object({}).loose().default({}),
    }), req.body)
    const printed = v.skus.some((s) => /^PN/.test(s))
    const payer = v.details.payer === 'other' ? parse(z.object({ payerName: field.text('Enter the payer’s full name.', 100), payerEmail: field.email, payerMobile: field.mobile }), v.details) : {}
    const address = printed ? parse(z.object({ address: field.text('Enter the delivery address.', 400), city: field.text('Enter the city or town.', 80), region: field.text('Enter the state.', 80), pin: z.string({ error: 'Enter a 6 digit PIN code.' }).trim().regex(/^[1-9]\d{5}$/, 'Enter a 6 digit PIN code.') }), v.details) : {}
    res.json({ id: await placeOrder(ctx, req.user, { ...v, details: { ...payer, ...address } }) })
  })
  r.post('/orders/:id/pay', async (req, res) => {
    const o = await own(req)
    res.json({ ...(await startPayment(ctx, o)), order: o.id, name: req.user.name, email: req.user.email, mobile: req.user.mobile })
  })
  r.post('/orders/:id/check', async (req, res) => {
    const o = await own(req)
    if (['created', 'pending', 'failed'].includes(o.status)) await checkOrder(ctx, o.id)
    res.json({ status: (await own(req)).status })
  })
  if (config.payments === 'test') {
    r.post('/orders/:id/test-result', async (req, res) => {
      await own(req)
      const { result, attempt } = parse(z.object({ result: z.enum(['paid', 'pending', 'failed']), attempt: blank(z.string()) }), req.body)
      const p = await db.one(`select * from payments where order_id = $1 and provider = 'test' and ($2::text is null or id = $2) order by created_at desc limit 1`, req.params.id, attempt)
      if (!p) throw missing()
      await settle(ctx, p.id, { status: result, id: `test-${p.id}`, amount: p.amount, currency: 'INR' })
      res.json({ status: (await own(req)).status })
    })
  }
  r.get('/orders/:id/invoice', async (req, res) => sendFile(db, res, (await own(req)).invoice_file))

  // ---------- Notifications and support ----------
  r.get('/notifications', async (req, res) => res.json(await db.all('select id, title, body, link, created_at as at, read_at is not null as read from notifications where user_id = $1 order by created_at desc limit 100', req.user.id)))
  r.post('/notifications/read', async (req, res) => {
    await db.all('update notifications set read_at = now() where user_id = $1 and read_at is null', req.user.id)
    res.json({ ok: true })
  })
  r.get('/support', async (req, res) => {
    const list = await db.all('select id, category, message, data, status, created_at as at from enquiries where user_id = $1 order by created_at desc', req.user.id)
    const messages = await db.all(`select m.enquiry_id, m.kind, m.text, m.created_at as at from enquiry_messages m join enquiries e on e.id = m.enquiry_id where e.user_id = $1 and m.kind <> 'internal' order by m.created_at`, req.user.id)
    res.json(list.map((e) => ({ ...e, messages: messages.filter((m) => m.enquiry_id === e.id) })))
  })
  r.post('/support', async (req, res) => {
    const v = parse(z.object({ issue: field.text('Choose what you need help with.', 60), message: field.text('Describe the problem.', 4000), orderRef: blank(z.string().max(40)) }), req.body)
    res.json({ id: await supportRequest(ctx, req.user, v) })
  })
  r.post('/support/:id', async (req, res) => {
    const { text } = parse(z.object({ text: field.text('Write a message.', 4000) }), req.body)
    const e = await db.one(`update enquiries set status = case when status = 'Resolved' then 'In progress' else status end where id = $1 and user_id = $2 returning id`, req.params.id, req.user.id)
    if (!e) throw missing()
    await db.all(`insert into enquiry_messages (id, enquiry_id, author_id, kind, text) values ($1, $2, $3, 'student', $4)`, ref('MSG', 10), e.id, req.user.id, text)
    res.json({ ok: true })
  })

  return r
}
