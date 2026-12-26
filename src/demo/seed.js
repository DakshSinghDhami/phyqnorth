/* The first contents of the demo, made with the same requests that the pages send. */
import { offerings } from '../data/catalogue.js'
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

  // One paid order, so the dashboard has classes, a test and notes to open.
  const site = await pupil('/site')
  const skus = ['neet-physics-course', 'neet-test-series', 'digital-notes'].map((id) => offerings.find((o) => o.id === id).variants[0].sku)
  const [batch] = site.offerings.find((o) => o.id === 'neet-physics-course').batches
  const prices = Object.assign({}, ...site.offerings.map((o) => o.prices))
  const expected = Math.round(skus.reduce((sum, s) => sum + prices[s], 0) * 118)
  const order = await pupil('/orders', { skus, expected, batches: { 'neet-physics-course': batch.id }, terms: true })
  await pupil(`/orders/${order.id}/pay`, {})
  await pupil(`/orders/${order.id}/test-result`, { result: 'paid', attempt: '' })

  // One question that waits for staff.
  await pupil('/questions', { level: 'xii', chapter: 'Not sure', question: 'Why is the normal reaction smaller than the weight on an inclined plane?', attempt: 'I drew the weight pointing down and the normal reaction at right angles to the plane.' })
}
