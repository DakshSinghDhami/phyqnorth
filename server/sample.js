/* Clearly labelled sample records for trying the dashboard. Remove them from the admin area before launch. */
import { chapters, resources } from '../src/data/resources.js'
import { Oops, json, ref } from './lib.js'

export async function removeSample(db) {
  await db.tx(async (t) => {
    if (await t.one(`select l.id from order_lines l join batches b on b.id = l.batch_id where b.sample and l.access <> 'locked' limit 1`)) {
      // Keep the batch that an order points to, but stop selling it.
      await t.all('update batches set open = false where sample')
    } else await t.all('delete from batches where sample')
    for (const table of ['classes', 'materials', 'tests']) await t.all(`delete from ${table} where sample`)
  })
}

/** `site` is the address of this website, for the links to sample notes. */
export async function addSample(db, site) {
  await db.tx(async (t) => {
    if (await t.one('select id from tests where sample limit 1')) throw new Oops(409, 'The sample content is already there.')
    const batch = (offering, name, venue, capacity) => {
      const id = ref('BAT', 10)
      return t.all(`insert into batches (id, offering_id, name, venue, timings, starts_on, capacity, sample) values ($1, $2, $3, $4, 'Sample timings', current_date, $5, true)`, id, offering, name, venue, capacity).then(() => id)
    }
    const live = [await batch('neet-physics-course', 'Sample morning batch', null, 60), await batch('neet-physics-course', 'Sample evening batch', null, 60)]
    const room = await batch('premium-offline-classes', 'Sample classroom batch', 'Sample venue', 2)
    const page = (path) => `${site}${path}`
    const lesson = (offering, batchId, level, title, description, hours, { venue = null, recording = null } = {}) =>
      t.all(`insert into classes (id, offering_id, batch_id, level, title, description, starts_at, minutes, join_url, venue, recording_url, sample) values ($1, $2, $3, $4, $5, $6, date_trunc('hour', now()) + make_interval(hours => $7::int), 90, $8, $9, $10, true)`,
        ref('CLA', 10), offering, batchId, level, title, description, hours, venue ? null : 'https://example.com/sample-class', venue, recording)
    const plan = [
      ['Vectors and components', 'Resolve first, then add.', -145], ['Projectile motion', 'Time of flight, height and range.', -97], ['Relative velocity', 'Choosing the frame that makes the question short.', -49],
      ['Circular motion', 'Bring your notes on vectors.', 1], ['Newton’s second law', 'Free body diagrams before equations.', 49], ['Friction on an inclined plane', 'Limiting friction and the angle of repose.', 97], ['Work and kinetic energy', 'Using ratios instead of long arithmetic.', 145],
    ]
    for (const b of live) for (const [title, text, hours] of plan) await lesson('neet-physics-course', b, null, title, text, hours, hours < 0 ? { recording: page('/physics-universe/topics/projectile-motion') } : {})
    for (const [level, title, hours] of [['xi', 'Free body diagrams', 25], ['xi', 'Motion under gravity', 73], ['xii', 'Capacitance', 26], ['xii', 'Resistance and resistivity', 74]]) await lesson('fundamental-physics', null, level, title, null, hours)
    for (const [title, hours] of [['Problem solving: laws of motion', 72], ['Problem solving: energy', 120]]) await lesson('premium-offline-classes', room, null, title, null, hours, { venue: 'Sample venue' })

    const material = (offering, x, position) =>
      t.all(`insert into materials (id, offering_id, level, chapter, title, description, url, published, position, sample) values ($1, $2, $3, $4, $5, $6, $7, true, $8, true)`, ref('MAT', 10), offering, x.level ?? null, x.chapter ?? null, x.title, x.text ?? null, x.url, position)
    const notes = chapters.map((c) => ({ level: c.level, title: c.name, url: page(`/physics-universe/chapters/${c.slug}`) }))
    for (const [i, x] of notes.entries()) for (const offering of ['digital-notes', 'fundamental-physics']) await material(offering, x, i)
    const reading = resources.filter((r) => r.type === 'concepts' || r.type === 'faster-calculations').slice(0, 6)
    for (const [i, r] of reading.entries()) await material('neet-physics-course', { title: r.title, chapter: chapters.find((c) => c.slug === r.chapter)?.name, url: page(r.path) }, i)

    const questions = resources.filter((r) => r.type === 'question-of-the-day')
    const paper = async (title, minutes, list, opensIn = null) => {
      const test = ref('TES', 10)
      await t.all(`insert into tests (id, offering_id, title, instructions, minutes, opens_at, published, sample) values ($1, 'neet-test-series', $2, 'Each question has one correct answer.', $3, now() + make_interval(days => $4::int), true, true)`, test, title, minutes, opensIn)
      for (const [i, q] of list.entries()) {
        await t.all('insert into test_questions (id, test_id, position, chapter, question, options, answer, solution) values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)', ref('TQ', 10), test, i + 1, q.chapter, q.question, json(q.options), q.answer, q.solution.join('\n'))
      }
    }
    await paper('Mixed practice test', 15, questions)
    await paper('Motion: short test', 10, questions.filter((q) => q.chapter.startsWith('motion')))
    await paper('Laws of motion and oscillations', 10, questions.filter((q) => ['laws-of-motion', 'oscillations'].includes(q.chapter)), 3)
  })
}
