import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { after, before, describe, test } from 'node:test'
import { createProvider } from '../server/payments.js'
import { loadConfig } from '../server/config.js'
import { startServer } from './setup.js'

const address = { address: '1 Test Road', city: 'Jaipur', region: 'Rajasthan', pin: '302001' }
const order = (skus, expected, more = {}) => ({ skus, expected, terms: true, ...more })
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(100)])

/** Places an order and gives it a test payment result. */
async function buy(c, skus, expected, more, result = 'paid') {
  const o = await c.post('/orders', order(skus, expected, more))
  assert.equal(o.status, 200, o.text)
  const p = await c.post(`/orders/${o.body.id}/pay`)
  assert.equal(p.status, 200, p.text)
  await c.post(`/orders/${o.body.id}/test-result`, { result, attempt: p.body.attempt })
  return o.body.id
}
const me = async (c) => (await c.get('/me')).body
const markReady = (admin, id, more = {}) => admin.post(`/admin/catalogue/${id}`, { ready: true, access_days: null, pending: [], prices: {}, ...more })

describe('accounts', () => {
  let s
  before(async () => { s = await startServer() })
  after(() => s.close())

  test('sign-up is free, needs a verified code and refuses duplicates', async () => {
    const c = s.client()
    const form = { name: 'Asha', email: 'Asha@Example.com', mobile: '+91 98765 43210', password: 'long enough', status: 'Class XI', minor: 'yes', consent: true }
    assert.ok((await c.post('/auth/register', form)).body.fields.guardian)
    const r = await c.post('/auth/register', { ...form, guardian: true })
    assert.equal((await me(c)).user, null)
    assert.equal((await c.post('/auth/verify', { email: form.email, code: '000000' })).status, 422)
    assert.equal((await c.post('/auth/verify', { email: form.email, code: r.body.devCode })).status, 200)
    const { user } = await me(c)
    assert.equal(user.email, 'asha@example.com')
    assert.equal(user.mobile, '9876543210')
    const again = await s.client().post('/auth/register', { ...form, guardian: true })
    assert.deepEqual(Object.keys(again.body.fields).sort(), ['email', 'mobile'])
  })

  test('a code stops working after five wrong tries', async () => {
    const c = s.client()
    const r = await c.post('/auth/register', { name: 'B', email: 'b@example.com', mobile: '9876500000', password: 'long enough', status: 'Class XI', minor: 'no', consent: true })
    for (let i = 0; i < 5; i++) await c.post('/auth/verify', { email: 'b@example.com', code: '000000' })
    assert.equal((await c.post('/auth/verify', { email: 'b@example.com', code: r.body.devCode })).status, 422)
  })

  test('sign in by email or mobile, sign out, and reset a password', async () => {
    const st = await s.student()
    const c = s.client()
    assert.equal((await c.post('/auth/login', { id: st.form.email, password: 'wrong' })).status, 401)
    assert.equal((await c.post('/auth/login', { id: 'nobody@example.com', password: 'wrong' })).status, 401)
    assert.equal((await c.post('/auth/login', { id: st.form.mobile, password: st.form.password })).status, 200)
    assert.equal((await me(c)).user.email, st.form.email)
    await c.post('/auth/logout')
    assert.equal((await c.get('/learning')).status, 401)

    const f = await c.post('/auth/forgot', { id: st.form.email })
    assert.deepEqual((await c.post('/auth/forgot', { id: 'nobody@example.com' })).body, {})
    assert.equal((await c.post('/auth/reset', { id: st.form.email, code: f.body.devCode, password: 'brand new one' })).status, 200)
    assert.equal((await me(st)).user, null, 'a reset signs out every other device')
    assert.equal((await s.client().post('/auth/login', { id: st.form.email, password: st.form.password })).status, 401)
    assert.equal((await s.client().post('/auth/login', { id: st.form.email, password: 'brand new one' })).status, 200)
  })

  test('a new email address takes effect only after its code', async () => {
    const st = await s.student()
    const r = await st.post('/auth/email', { email: 'moved@example.com', current: st.form.password })
    assert.equal((await me(st)).user.email, st.form.email)
    await st.post('/auth/email/confirm', { code: r.body.devCode })
    assert.equal((await me(st)).user.email, 'moved@example.com')
  })

  test('requests from other websites are refused', async () => {
    const st = await s.student()
    assert.equal((await st.post('/auth/logout', {}, { 'X-PhyQNorth': '' })).status, 403)
  })
})

describe('buying', () => {
  let s, admin
  before(async () => { s = await startServer(); admin = await s.admin() })
  after(() => s.close())

  test('the full basket matches the requirements document', async () => {
    const st = await s.student()
    const skus = ['NPC', 'FP112', 'NTS', 'POC', 'DN112', 'PN112']
    const id = (await st.post('/orders', order(skus, 3362292, { details: address }))).body.id
    const o = (await me(st)).orders.find((x) => x.id === id)
    assert.deepEqual([o.base, o.gst, o.total], [2849400, 512892, 3362292])
  })

  test('empty, mixed-class, unknown and stale-price baskets are refused', async () => {
    const st = await s.student()
    assert.equal((await st.post('/orders', order([], 0))).status, 422)
    assert.equal((await st.post('/orders', order(['FP11', 'FP12'], 306564))).status, 422)
    assert.equal((await st.post('/orders', order(['FREE'], 0))).status, 422)
    const stale = await st.post('/orders', order(['NTS'], 100))
    assert.deepEqual([stale.status, stale.body.code], [409, 'price-changed'])
    assert.equal((await st.post('/orders', { ...order(['NTS'], 235882), terms: false })).status, 422)
    assert.ok((await st.post('/orders', order(['PN11'], 471882))).body.fields.address)
  })

  test('the same basket reuses one order, and a paid order cannot be paid again', async () => {
    const st = await s.student()
    const a = await st.post('/orders', order(['NTS'], 235882))
    const b = await st.post('/orders', order(['NTS'], 235882))
    assert.equal(a.body.id, b.body.id)
    const id = await buy(st, ['NTS'], 235882)
    assert.equal((await st.post(`/orders/${id}/pay`)).status, 409)
    assert.match((await me(st)).orders[0].invoiceNo, /^PQN\/\d{4}-\d{2}\/\d{4}$/)
  })

  test('failed can be retried, pending cannot, and a late success still counts', async () => {
    const st = await s.student()
    const id = await buy(st, ['FP11'], 153282, {}, 'failed')
    assert.equal((await me(st)).owned.length, 0)
    const p = await st.post(`/orders/${id}/pay`)
    await st.post(`/orders/${id}/test-result`, { result: 'pending', attempt: p.body.attempt })
    assert.equal((await st.post(`/orders/${id}/pay`)).status, 409)
    assert.equal((await st.post('/orders', order(['FP11'], 153282))).body.code, 'pending')
    await st.post(`/orders/${id}/test-result`, { result: 'paid', attempt: p.body.attempt })
    await st.post(`/orders/${id}/test-result`, { result: 'failed', attempt: p.body.attempt })
    assert.equal((await me(st)).orders[0].status, 'paid')
  })

  test('paid access waits until the offering is ready, then opens by itself', async () => {
    const st = await s.student()
    await buy(st, ['DN11'], 117882)
    assert.equal((await me(st)).owned[0].access, 'pending')
    assert.ok((await markReady(admin, 'digital-notes', { access_days: 30 })).body.opened >= 1)
    const [line] = (await me(st)).owned
    assert.equal(line.access, 'ready')
    assert.ok(new Date(line.expiresAt) > new Date())
  })

  test('the last classroom seat is sold once', async () => {
    const b = await admin.post('/admin/batches', { offering_id: 'premium-offline-classes', name: 'One seat', venue: 'Room', capacity: 1, open: true })
    assert.equal(b.status, 200, b.text)
    await markReady(admin, 'premium-offline-classes')
    const [one, two] = [await s.student(), await s.student()]
    assert.ok((await one.post('/orders', order(['POC'], 1179882))).body.fields['batch-premium-offline-classes'])
    const more = { batches: { 'premium-offline-classes': b.body.id } }
    await buy(one, ['POC'], 1179882, more)
    assert.equal((await two.post('/orders', order(['POC'], 1179882, more))).status, 409)
    const [line] = (await me(one)).owned
    assert.match(line.ticket, /^TKT-/)
    assert.equal((await admin.post('/admin/check-in', { ticket: line.ticket })).body.student, 'Test Student')
    assert.ok((await admin.post('/admin/check-in', { ticket: line.ticket })).body.before)
    assert.equal((await admin.del(`/admin/batches/${b.body.id}`)).status, 409)
  })

  test('printed notes: courier, unserviceable PIN, dispatch and tracking', async () => {
    const blank = { phone: '', whatsapp: '', email: '', hours: '', address: '' }
    const social = { youtube: '', instagram: '', facebook: '', linkedin: '' }
    const saved = await admin.post('/admin/settings', { contact: blank, social, questionLimit: 3, courier: 100, courierExclude: '79, 744' })
    assert.equal(saved.status, 200, saved.text)
    const st = await s.student()
    assert.ok((await st.post('/orders', order(['PN12'], 481882, { details: { ...address, pin: '790001' } }))).body.fields.pin)
    const id = await buy(st, ['PN12'], 481882, { details: address })
    const [line] = (await me(st)).owned
    assert.equal(line.dispatch, 'waiting')
    assert.equal((await admin.post(`/admin/lines/${line.id}/dispatch`, { dispatch: 'dispatched' })).status, 422)
    await admin.post(`/admin/lines/${line.id}/dispatch`, { dispatch: 'dispatched', courier: 'Post', tracking: 'T1' })
    assert.equal((await me(st)).owned[0].tracking, 'T1')
    assert.equal((await admin.get('/admin/orders?view=dispatch')).body[0].id, id)
  })

  test('a refund closes access, and another purchase does not touch earlier ones', async () => {
    const st = await s.student()
    const first = await buy(st, ['DN12'], 117882)
    await buy(st, ['FP12'], 153282)
    assert.equal((await me(st)).owned.length, 2)
    await admin.post(`/admin/orders/${first}/refund`, { note: 'Refund R1' })
    assert.deepEqual((await me(st)).owned.map((l) => l.sku), ['FP12'])
    assert.equal((await admin.post(`/admin/orders/${first}/refund`, { note: 'again' })).status, 409)
  })

  test('staff can record a payment made outside the website', async () => {
    const st = await s.student()
    const r = await admin.post('/admin/orders', { student: st.form.email, sku: 'NTS', reference: 'Bank 1' })
    assert.equal(r.status, 200, r.text)
    assert.equal((await me(st)).owned[0].sku, 'NTS')
    const o = await admin.get(`/admin/orders/${r.body.id}`)
    assert.equal(o.body.payments[0].status, 'paid')
  })
})

describe('learning', () => {
  let s, admin, xi, both, none, ids
  before(async () => {
    s = await startServer(); admin = await s.admin()
    for (const id of ['digital-notes', 'neet-test-series', 'neet-physics-course']) await markReady(admin, id)
    ;[xi, both, none] = [await s.student(), await s.student(), await s.student()]
    await buy(xi, ['DN11'], 117882); await buy(both, ['DN112'], 235882)
    const up = await admin.post('/admin/uploads?name=notes.pdf&part=0&of=1', PDF)
    assert.equal(up.status, 200, up.text)
    const note = (level) => admin.post('/admin/materials', { offering_id: 'digital-notes', level, title: `Notes ${level}`, file_id: up.body.id, published: true })
    ids = { xi: (await note('xi')).body.id, xii: (await note('xii')).body.id }
  })
  after(() => s.close())

  test('notes open only for the class that was bought', async () => {
    assert.equal((await xi.get(`/materials/${ids.xi}/open`)).status, 200)
    assert.equal((await xi.get(`/materials/${ids.xii}/open`)).status, 403)
    assert.equal((await both.get(`/materials/${ids.xii}/open`)).status, 200)
    assert.equal((await none.get(`/materials/${ids.xi}/open`)).status, 403)
    assert.equal((await s.client().get(`/materials/${ids.xi}/open`)).status, 401)
    assert.equal((await xi.get('/learning')).body.materials.length, 1)
  })

  test('an expired purchase closes', async () => {
    const st = await s.student()
    await buy(st, ['DN11'], 117882)
    await s.db.all(`update order_lines set expires_at = now() - interval '1 day' where order_id in (select id from orders where user_id = $1)`, (await me(st)).user.id)
    assert.equal((await me(st)).owned[0].access, 'expired')
    assert.equal((await st.get(`/materials/${ids.xi}/open`)).status, 403)
  })

  test('joining links reach only the right batch, near the start time', async () => {
    const batch = async (name) => (await admin.post('/admin/batches', { offering_id: 'neet-physics-course', name, open: true })).body.id
    const [morning, evening] = [await batch('Morning'), await batch('Evening')]
    const st = await s.student()
    await buy(st, ['NPC'], 589882, { batches: { 'neet-physics-course': morning } })
    const lesson = async (batch_id, minutes) => (await admin.post('/admin/classes', { offering_id: 'neet-physics-course', batch_id, title: 'Class', starts_at: new Date(Date.now() + minutes * 60000).toISOString(), minutes: 60, join_url: 'https://meet.example.com/a' })).body.id
    const [soon, later, other] = [await lesson(morning, 10), await lesson(morning, 300), await lesson(evening, 10)]
    const learning = await st.get('/learning')
    assert.equal(learning.body.classes.length, 2)
    assert.ok(!learning.text.includes('meet.example.com'), 'the link itself is never listed')
    assert.equal((await st.post(`/classes/${soon}/join`)).body.url, 'https://meet.example.com/a')
    assert.equal((await st.post(`/classes/${later}/join`)).status, 409)
    assert.equal((await st.post(`/classes/${other}/join`)).status, 403)
    assert.ok((await admin.get(`/admin/classes/${soon}/attendance`)).body[0].joinedAt)
    assert.ok((await st.get('/notifications')).body.some((n) => n.title.startsWith('New class')))
  })

  test('a test paper: hidden answers, resume, marks, one attempt, manual release', async () => {
    const t = { offering_id: 'neet-test-series', title: 'Paper 1', minutes: 30, marks_right: 4, marks_wrong: 1, attempts_allowed: 1, auto_release: false, published: false }
    const id = (await admin.post('/admin/tests', t)).body.id
    assert.equal((await admin.post('/admin/tests', { ...t, id, published: true })).status, 422, 'no questions yet')
    const q = (answer) => ({ question: 'Pick one', options: ['A', 'B', 'C', 'D'], answer, solution: 'secret reason' })
    assert.equal((await admin.post(`/admin/tests/${id}/questions`, { questions: [q(0), q(1), q(2)] })).status, 200)
    await admin.post('/admin/tests', { ...t, id, published: true })
    assert.equal((await none.post(`/tests/${id}/start`)).status, 404)
    const st = await s.student()
    await buy(st, ['NTS'], 235882)
    const a = (await st.post(`/tests/${id}/start`)).body.id
    assert.equal((await st.post(`/tests/${id}/start`)).body.id, a, 'starting again continues the same paper')
    const paper = await st.get(`/attempts/${a}`)
    assert.ok(!paper.text.includes('secret reason') && !('answer' in paper.body.questions[0]))
    const [q1, q2, q3] = paper.body.questions
    await st.post(`/attempts/${a}/answer`, { question: q1.id, option: 0 })
    await st.post(`/attempts/${a}/answer`, { question: q2.id, option: 3 })
    await st.post(`/attempts/${a}/answer`, { question: q3.id, option: 2 })
    await st.post(`/attempts/${a}/answer`, { question: q3.id, option: null })
    assert.deepEqual((await st.get(`/attempts/${a}`)).body.answers, { [q1.id]: 0, [q2.id]: 3 })
    assert.equal((await none.get(`/attempts/${a}`)).status, 404)
    await st.post(`/attempts/${a}/submit`)
    assert.equal((await st.post(`/attempts/${a}/answer`, { question: q1.id, option: 1 })).status, 409)
    assert.equal((await st.post(`/tests/${id}/start`)).status, 409)
    assert.equal((await st.get(`/attempts/${a}`)).body.waiting, true)
    await admin.post(`/admin/tests/${id}/release`)
    assert.deepEqual((await st.get(`/attempts/${a}`)).body.result, { score: 3, max: 12, correct: 1, wrong: 1, skipped: 1 })
    assert.equal((await admin.post(`/admin/tests/${id}/questions`, { questions: [q(0)] })).status, 409)
  })

  test('a paper left open is handed in when its time ends', async () => {
    await admin.post('/admin/sample')
    const st = await s.student()
    await buy(st, ['NTS'], 235882)
    const t = (await st.get('/learning')).body.tests.find((x) => x.sample)
    const a = (await st.post(`/tests/${t.id}/start`)).body.id
    await s.db.all(`update attempts set due_at = now() - interval '1 minute' where id = $1`, a)
    assert.equal((await st.get(`/attempts/${a}`)).body.result.skipped, t.count)
    assert.equal((await admin.del('/admin/sample')).status, 200)
  })
})

describe('questions, enquiries and publishing', () => {
  let s, admin
  before(async () => { s = await startServer(); admin = await s.admin() })
  after(() => s.close())
  const q = { level: 'xi', chapter: 'Laws of Motion', question: 'Why does the block slide down?', attempt: 'I drew the forces.' }

  test('uploads are checked by content, and nobody can open or attach another student’s file', async () => {
    const [a, b] = [await s.student(), await s.student()]
    assert.equal((await a.post('/uploads?name=x.pdf&part=0&of=1', Buffer.from('<script>'))).status, 415)
    assert.equal((await a.post('/uploads?name=x.pdf&part=0&of=3', PDF)).status, 413)
    const f = (await a.post('/uploads?name=x.pdf&part=0&of=1', PDF)).body.id
    const mine = (await a.post('/questions', { ...q, file: f })).body.id
    assert.equal((await a.get(`/questions/${mine}/file`)).status, 200)
    assert.equal((await b.get(`/questions/${mine}/file`)).status, 404)
    await b.post('/questions', { ...q, file: f })
    assert.equal((await me(b)).questions[0].file, null)
  })

  test('free accounts have a limit; paid students have none and go first', async () => {
    const [free, paid] = [await s.student(), await s.student()]
    for (let i = 0; i < 3; i++) assert.equal((await free.post('/questions', q)).status, 200)
    assert.equal((await free.post('/questions', q)).status, 409)
    await buy(paid, ['NTS'], 235882)
    for (let i = 0; i < 4; i++) assert.equal((await paid.post('/questions', q)).status, 200)
    assert.equal((await admin.get('/admin/questions')).body[0].priority, true)
  })

  test('an answer is public only with consent, review and publication', async () => {
    const st = await s.student()
    const [no, yes] = [(await st.post('/questions', q)).body.id, (await st.post('/questions', { ...q, publish: true })).body.id]
    for (const id of [no, yes]) await admin.post(`/admin/questions/${id}`, { action: 'answer', answer: 'Because of gravity.' })
    assert.equal((await me(st)).questions[0].answer, 'Because of gravity.')
    assert.equal((await admin.post(`/admin/questions/${no}/publish`)).status, 409)
    const { id } = (await admin.post(`/admin/questions/${yes}/publish`)).body
    const live = async () => (await s.client().get('/site')).body.content.length
    await admin.post('/admin/content', { id, type: 'answer', slug: 'why-blocks-slide', data: { title: 'Why do blocks slide?', summary: 'Gravity.', text: 'Because of gravity.' } })
    assert.equal((await admin.post(`/admin/content/${id}/step`, { step: 'publish' })).status, 409, 'review cannot be skipped')
    await admin.post(`/admin/content/${id}/step`, { step: 'submit' })
    await admin.post(`/admin/content/${id}/step`, { step: 'approve' })
    assert.equal(await live(), 0)
    await admin.post(`/admin/content/${id}/step`, { step: 'publish' })
    assert.equal(await live(), 1)
  })

  test('staff roles limit what each person can do', async () => {
    const as = async (role) => {
      await admin.post('/admin/staff', { name: role, email: `${role}@example.com`, role, password: 'staff password' })
      const c = s.client()
      await c.post('/auth/login', { id: `${role}@example.com`, password: 'staff password' })
      return c
    }
    const [editor, finance, support] = [await as('editor'), await as('finance'), await as('support')]
    const { id } = (await editor.post('/admin/content', { type: 'faq', slug: 'a-question', data: { title: 'A?', text: 'B' } })).body
    await editor.post(`/admin/content/${id}/step`, { step: 'submit' })
    assert.equal((await editor.post(`/admin/content/${id}/step`, { step: 'approve' })).status, 403)
    assert.equal((await editor.get('/admin/orders')).status, 403)
    assert.equal((await finance.get('/admin/questions')).status, 403)
    assert.equal((await support.get('/admin/export/orders')).status, 403)
    assert.equal((await finance.get('/admin/export/orders')).status, 200)
    assert.equal((await support.post('/admin/staff', {})).status, 403)
    assert.equal((await (await s.student()).get('/admin/overview')).status, 403)
    assert.equal((await s.client().post('/admin/setup', { name: 'X', email: 'x@example.com', password: 'long enough' })).status, 409)
  })

  test('an enquiry is recorded, answered and followed up', async () => {
    const st = await s.student()
    assert.equal((await s.client().post('/enquiries', { name: 'A', email: 'a@example.com', mobile: '9876543211', category: 'parent', message: 'Hi', consent: false })).status, 422)
    assert.match((await s.client().post('/enquiries', { name: 'A', email: 'a@example.com', mobile: '9876543211', category: 'parent', message: 'Hi', consent: true })).body.id, /^ENQ-/)
    const { id } = (await st.post('/support', { issue: 'My account', message: 'Help' })).body
    await admin.post(`/admin/enquiries/${id}`, { kind: 'internal', text: 'private note' })
    await admin.post(`/admin/enquiries/${id}`, { kind: 'reply', text: 'Here you go' })
    const seen = await st.get('/support')
    assert.ok(seen.text.includes('Here you go') && !seen.text.includes('private note'))
    await admin.post(`/admin/enquiries/${id}`, { status: 'Resolved' })
    await st.post(`/support/${id}`, { text: 'Still stuck' })
    assert.equal((await st.get('/support')).body[0].status, 'In progress')
  })
})

describe('payment provider', () => {
  let s, answers = {}
  before(async () => {
    const config = loadConfig({ RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'k', RAZORPAY_WEBHOOK_SECRET: 'hook' }, [])
    const real = createProvider(config)
    let n = 0
    // The network calls are replaced; signature checks and settlement are the real ones.
    const provider = { ...real, start: async () => ({ reference: `order_${++n}`, checkout: {} }), check: async (a) => answers[a.provider_order] ?? [] }
    s = await startServer({ env: { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'k', RAZORPAY_WEBHOOK_SECRET: 'hook' }, extra: { provider } })
    const admin = await s.admin()
    await markReady(admin, 'neet-test-series')
  })
  after(() => s.close())
  const hook = (reference, id, secret = 'hook') => {
    const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { order_id: reference } } } })
    return fetch(`${s.base}/webhooks/payments`, { method: 'POST', body, headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': createHmac('sha256', secret).update(body).digest('hex'), 'x-razorpay-event-id': id } })
  }
  const start = async () => {
    const st = await s.student()
    const id = (await st.post('/orders', order(['NTS'], 235882))).body.id
    await st.post(`/orders/${id}/pay`)
    return { st, id, reference: (await s.db.one('select provider_order as r from payments where order_id = $1', id)).r }
  }
  const status = async (st) => (await me(st)).orders[0].status

  test('offerings that are not ready cannot be bought, and test results do not exist', async () => {
    const st = await s.student()
    assert.equal((await st.post('/orders', order(['NPC'], 589882))).status, 409)
    const x = await start()
    assert.equal((await x.st.post(`/orders/${x.id}/test-result`, { result: 'paid' })).status, 404)
  })

  test('forged, repeated and wrong-amount events never open access', async () => {
    const { st, reference } = await start()
    assert.equal((await hook(reference, 'e1', 'wrong')).status, 400)
    await hook(reference, 'e2')
    assert.equal(await status(st), 'created', 'an event alone is not proof')
    answers[reference] = [{ status: 'paid', id: 'pay_1', amount: 235882, currency: 'INR' }]
    await hook(reference, 'e3'); await hook(reference, 'e3'); await hook(reference, 'e4')
    assert.equal(await status(st), 'paid')
    assert.equal((await me(st)).owned.length, 1)
    answers[reference].push({ status: 'paid', id: 'pay_2', amount: 235882, currency: 'INR' })
    await hook(reference, 'e5')
    assert.equal((await s.db.one(`select status from payments where provider_payment = 'pay_2'`)).status, 'duplicate')

    const y = await start()
    answers[y.reference] = [{ status: 'paid', id: 'pay_3', amount: 100, currency: 'INR' }]
    await y.st.post(`/orders/${y.id}/check`)
    assert.equal(await status(y.st), 'partial')
    assert.equal((await me(y.st)).owned.length, 0)
  })

  test('live keys are refused outside production', () => {
    assert.throws(() => loadConfig({ RAZORPAY_KEY_ID: 'rzp_live_x', RAZORPAY_KEY_SECRET: 'k' }, []), /Live payment keys/)
    assert.equal(loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x', SITE_URL: 'https://x.in' }, []).payments, 'off')
  })
})
