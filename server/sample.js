/* Clearly labelled sample records for trying the dashboard. Remove them from the admin area before launch. */
import { resources } from '../src/data/resources.js'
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
    const lesson = (offering, batchId, level, title, hours, url, venue) =>
      t.all(`insert into classes (id, offering_id, batch_id, level, title, description, starts_at, minutes, join_url, venue, sample) values ($1, $2, $3, $4, $5, 'Sample class, to show how the schedule looks.', date_trunc('hour', now()) + make_interval(hours => $6::int), 90, $7, $8, true)`, ref('CLA', 10), offering, batchId, level, title, hours, url, venue)
    const url = 'https://example.com/sample-class'
    for (const b of live) {
      await lesson('neet-physics-course', b, null, 'Sample class: circular motion', 1, url, null)
      await lesson('neet-physics-course', b, null, 'Sample class: ratios in energy questions', 49, url, null)
    }
    await lesson('fundamental-physics', null, 'xi', 'Sample class: free body diagrams', 25, url, null)
    await lesson('fundamental-physics', null, 'xii', 'Sample class: capacitance', 26, url, null)
    await lesson('premium-offline-classes', room, null, 'Sample classroom session', 72, null, 'Sample venue')

    const page = (x) => `${site}${x.path}`
    for (const [offering, level] of [['digital-notes', 'xi'], ['digital-notes', 'xii'], ['fundamental-physics', 'xi'], ['fundamental-physics', 'xii'], ['neet-physics-course', null]]) {
      const x = resources.find((r) => r.type === 'concepts' && (!level || r.level === level)) ?? resources[0]
      await t.all(`insert into materials (id, offering_id, level, title, description, url, published, sample) values ($1, $2, $3, $4, 'Sample item. The real notes replace it.', $5, true, true)`, ref('MAT', 10), offering, level, `Sample notes: ${x.title}`, page(x))
    }

    const test = ref('TES', 10)
    await t.all(`insert into tests (id, offering_id, title, instructions, minutes, published, sample) values ($1, 'neet-test-series', 'Sample test', 'This sample uses questions from Physics Universe.' || chr(10) || 'Each question has one correct answer.', 15, true, true)`, test)
    const questions = resources.filter((r) => r.type === 'question-of-the-day')
    for (const [i, q] of questions.entries()) {
      await t.all('insert into test_questions (id, test_id, position, chapter, question, options, answer, solution) values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)', ref('TQ', 10), test, i + 1, q.chapter, q.question, json(q.options), q.answer, q.solution.join('\n'))
    }
  })
}
