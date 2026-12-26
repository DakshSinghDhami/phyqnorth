/* The first contents of the demo, made with the same requests that the pages send. */
import { offerings } from '../data/catalogue.js'
import { resources } from '../data/resources.js'
import { statuses } from '../../server/auth.js'
import { logins } from './logins.js'

export async function seed(send) {
  const [student, staff] = logins
  const as = () => {
    let session = ''
    return async (path, body) => {
      const r = await send(`/api${path}`, { method: body ? 'POST' : 'GET', headers: { 'X-PhyQNorth': '1' }, body: body && JSON.stringify(body) }, session)
      if (r.cookie) session = r.cookie
      const data = JSON.parse(r.chunks.join(''))
      if (r.status !== 200) throw new Error(`The demo could not be prepared (${path}): ${data.error}`)
      return data
    }
  }
  const office = as()
  await office('/admin/setup', { name: 'Demo Staff', email: staff.id, password: staff.password })
  await office('/admin/sample', {})

  const pupil = as()
  const { devCode } = await pupil('/auth/register', { name: 'Demo Student', email: student.id, mobile: '9000000000', password: student.password, status: statuses[1], minor: 'no', consent: true })
  await pupil('/auth/verify', { email: student.id, code: devCode })

  // Paid orders, so the dashboard has classes, tests and notes to open.
  const site = await pupil('/site')
  const prices = Object.assign({}, ...site.offerings.map((o) => o.prices))
  const buy = async (ids) => {
    const skus = ids.map((id) => offerings.find((o) => o.id === id).variants.at(id === 'digital-notes' ? -1 : 0).sku)
    const batches = Object.fromEntries(ids.map((id) => [id, site.offerings.find((o) => o.id === id).batches[0]?.id]).filter(([, b]) => b))
    const order = await pupil('/orders', { skus, expected: skus.reduce((sum, s) => sum + prices[s], 0) * 118, batches, terms: true })
    await pupil(`/orders/${order.id}/pay`, {})
    await pupil(`/orders/${order.id}/test-result`, { result: 'paid', attempt: '' })
  }
  await buy(['premium-offline-classes'])
  await buy(['neet-physics-course', 'neet-test-series', 'digital-notes'])

  // One finished test, with two right answers and one wrong.
  const test = (await pupil('/learning')).tests.find((t) => t.count === 3)
  const { id } = await pupil(`/tests/${test.id}/start`, {})
  const paper = await pupil(`/attempts/${id}`)
  for (const [i, q] of paper.questions.entries()) {
    const right = resources.find((r) => r.question === q.question).answer
    await pupil(`/attempts/${id}/answer`, { question: q.id, option: i === 2 ? 1 - right : right })
  }
  await pupil(`/attempts/${id}/submit`, {})

  // One question with an answer and one that waits for staff.
  const first = await pupil('/questions', { level: 'xi', chapter: 'Oscillations', question: 'Why does a pendulum swing faster in a lift that accelerates upwards?', attempt: 'I know the period depends on length and g, but g has not changed.' })
  await office(`/admin/questions/${first.id}`, { action: 'answer', answer: 'Inside the lift the bob behaves as if gravity were g + a, because the lift is accelerating upwards.\nThe period is proportional to 1/√(g + a), so it becomes smaller and the pendulum swings faster.' })
  await pupil('/questions', { level: 'xi', chapter: 'Laws of Motion', question: 'Why is the normal reaction smaller than the weight on an inclined plane?', attempt: 'I drew the weight pointing down and the normal reaction at right angles to the plane.' })

  for (const type of ['blogs', 'faster-calculations', 'concepts', 'glossary']) await pupil('/saved', { slug: resources.find((r) => r.type === type).slug, on: true })
}
