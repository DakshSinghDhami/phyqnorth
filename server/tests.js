/* Test papers. The clock, the answers and the marks all live on the server. */
import { Oops, missing, ref } from './lib.js'
import { covers, ownedLines } from './access.js'

const GRACE = 20 // seconds allowed after the end for the last save to arrive

export function mark(test, questions, answers) {
  let correct = 0, wrong = 0
  for (const q of questions) {
    const a = answers[q.id]
    if (a == null) continue
    a === q.answer ? correct++ : wrong++
  }
  return { correct, wrong, skipped: questions.length - correct - wrong, score: correct * test.marks_right - wrong * test.marks_wrong, max: questions.length * test.marks_right }
}

export async function finish(db, attempt) {
  await db.tx(async (t) => {
    const a = await t.one('select * from attempts where id = $1 for update', attempt.id)
    if (a.submitted_at) return
    const test = await t.one('select * from tests where id = $1', a.test_id)
    const r = mark(test, await t.all('select id, answer from test_questions where test_id = $1', a.test_id), a.answers)
    await t.all('update attempts set submitted_at = least(now(), due_at), score = $2, max_score = $3, correct = $4, wrong = $5, skipped = $6 where id = $1', a.id, r.score, r.max, r.correct, r.wrong, r.skipped)
  })
}

/** Papers left open past their time are handed in with the answers saved so far. */
export async function closeOverdue(db, userId = null) {
  for (const a of await db.all(`select id from attempts where submitted_at is null and due_at < now() - make_interval(secs => ${GRACE}) and ($1::text is null or user_id = $1)`, userId)) await finish(db, a)
}

export const released = (t) => !!(t.released_at || t.auto_release)

export async function listTests(db, user, lines) {
  await closeOverdue(db, user.id)
  const [tests, attempts] = await Promise.all([
    db.all(`select t.*, (select count(*)::int from test_questions q where q.test_id = t.id) as count from tests t where t.published order by t.opens_at nulls first, t.created_at`),
    db.all('select * from attempts where user_id = $1 order by started_at', user.id),
  ])
  return tests.filter((t) => covers(lines, t)).map((t) => {
    const mine = attempts.filter((a) => a.test_id === t.id)
    const now = Date.now()
    const open = mine.find((a) => !a.submitted_at)
    const state = open ? 'resume' : t.opens_at && new Date(t.opens_at) > now ? 'upcoming' : mine.length >= t.attempts_allowed ? 'done' : t.closes_at && new Date(t.closes_at) < now ? 'closed' : 'open'
    return {
      id: t.id, title: t.title, instructions: t.instructions, minutes: t.minutes, count: t.count, right: t.marks_right, wrong: t.marks_wrong, opensAt: t.opens_at, closesAt: t.closes_at,
      attemptsAllowed: t.attempts_allowed, sample: t.sample, state,
      attempts: mine.filter((a) => a.submitted_at).map((a) => ({ id: a.id, at: a.submitted_at, released: released(t), ...(released(t) && { score: a.score, max: a.max_score }) })),
    }
  })
}

export function testRoutes(r, { db }) {
  const own = async (req) => {
    const a = await db.one('select a.*, t.title, t.minutes, t.instructions, t.marks_right, t.marks_wrong, t.auto_release, t.released_at, t.offering_id, t.level from attempts a join tests t on t.id = a.test_id where a.id = $1 and a.user_id = $2', req.params.id, req.user.id)
    if (!a) throw missing()
    return a
  }

  r.post('/tests/:id/start', async (req, res) => {
    const list = await listTests(db, req.user, await ownedLines(db, req.user.id))
    const t = list.find((x) => x.id === req.params.id)
    if (!t) throw missing()
    const open = () => db.one('select id from attempts where test_id = $1 and user_id = $2 and submitted_at is null', t.id, req.user.id)
    if (t.state === 'resume') return res.json(await open())
    if (t.state !== 'open') throw new Oops(409, { upcoming: 'This test has not opened yet.', done: 'You have used all your attempts for this test.', closed: 'This test has closed.' }[t.state])
    if (!t.count) throw new Oops(409, 'This test has no questions yet.')
    // The paper ends at the test's closing time if that comes first.
    await db.all(`insert into attempts (id, test_id, user_id, due_at) values ($1, $2, $3, least(now() + make_interval(mins => $4::int), coalesce($5::timestamptz, 'infinity')))
      on conflict (test_id, user_id) where submitted_at is null do nothing`, ref('ATT', 10), t.id, req.user.id, t.minutes, t.closesAt)
    res.json(await open())
  })

  r.get('/attempts/:id', async (req, res) => {
    await closeOverdue(db, req.user.id)
    const a = await own(req)
    const qs = await db.all('select * from test_questions where test_id = $1 order by position', a.test_id)
    const base = { id: a.id, title: a.title, instructions: a.instructions, right: a.marks_right, wrong: a.marks_wrong, answers: a.answers }
    if (!a.submitted_at) {
      // Seconds left, so a wrong clock on the student's device does not matter. No answer key is sent.
      return res.json({ ...base, left: Math.max(0, Math.floor((new Date(a.due_at) - Date.now()) / 1000)), questions: qs.map((q) => ({ id: q.id, question: q.question, options: q.options })) })
    }
    if (!released(a)) return res.json({ id: a.id, title: a.title, submitted: a.submitted_at, waiting: true })
    res.json({
      ...base, submitted: a.submitted_at, result: { score: a.score, max: a.max_score, correct: a.correct, wrong: a.wrong, skipped: a.skipped },
      questions: qs.map((q) => ({ id: q.id, chapter: q.chapter, question: q.question, options: q.options, answer: q.answer, solution: q.solution })),
    })
  })

  r.post('/attempts/:id/answer', async (req, res) => {
    const a = await own(req)
    const q = await db.one('select id, options from test_questions where id = $1 and test_id = $2', String(req.body?.question), a.test_id)
    const pick = req.body?.option
    if (!q || (pick !== null && !(Number.isInteger(pick) && pick >= 0 && pick < q.options.length))) throw new Oops(422, 'That answer is not valid.')
    const saved = await db.one(`update attempts set answers = ${pick === null ? 'answers - $2::text' : 'answers || jsonb_build_object($2::text, $3::int)'}
      where id = $1 and submitted_at is null and due_at > now() - make_interval(secs => ${GRACE}) returning id`, ...(pick === null ? [a.id, q.id] : [a.id, q.id, pick]))
    if (!saved) throw new Oops(409, 'Time is up. Your saved answers have been handed in.', { code: 'over' })
    res.json({ ok: true })
  })

  r.post('/attempts/:id/submit', async (req, res) => {
    await finish(db, await own(req))
    res.json({ ok: true })
  })
}
