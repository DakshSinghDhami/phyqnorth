import express, { Router } from 'express'
import { adminRoutes } from './admin.js'
import { authRoutes, session } from './auth.js'
import { Oops, ref } from './lib.js'
import { createMail } from './mail.js'
import { checkOrder, sweep } from './orders.js'
import { createProvider } from './payments.js'
import { publicRoutes } from './public.js'
import { studentRoutes } from './student.js'
import { closeOverdue } from './tests.js'

/** Everything the routes need. Tests pass their own `extra` (a stand-in payment provider, for example). */
export function createContext(db, config, extra = {}) {
  return { db, config, ref, mail: createMail(db, config), provider: createProvider(config), ...extra }
}

export async function upkeep(ctx) {
  await sweep(ctx)
  await closeOverdue(ctx.db)
  await ctx.db.all('delete from sessions where expires_at < now()')
  await ctx.db.all('delete from limits where resets_at < now()')
  await ctx.db.all(`delete from files where not complete and created_at < now() - interval '1 day'`)
}

export function createApi(ctx) {
  const { db, config } = ctx
  const api = Router()

  // Webhooks come first: they need the untouched body and have no session.
  api.post('/webhooks/payments', express.text({ type: () => true, limit: '1mb' }), async (req, res) => {
    if (!ctx.provider) throw new Oops(404, 'No payment provider is connected.')
    const e = ctx.provider.webhook(req, typeof req.body === 'string' ? req.body : '')
    if (e.id && await db.one('select id from payment_events where id = $1', e.id)) return res.json({ ok: true, repeated: true })
    const attempt = e.reference && await db.one('select order_id from payments where provider_order = $1', e.reference)
    if (attempt) await checkOrder(ctx, attempt.order_id)
    // Remembered only after it was dealt with, so a failure here is sent again by the provider.
    if (e.id) await db.all('insert into payment_events (id, provider, kind) values ($1, $2, $3) on conflict do nothing', e.id, config.payments, e.kind)
    res.json({ ok: true })
  })
  api.get('/cron', async (req, res) => {
    if (!config.cronSecret || req.get('Authorization') !== `Bearer ${config.cronSecret}`) throw new Oops(404, 'Not found.')
    await upkeep(ctx)
    res.json({ ok: true })
  })

  // Requests that change something must come from this site's own pages. Other sites cannot set this header.
  api.use((req, res, next) => next(req.method !== 'GET' && req.method !== 'HEAD' && req.get('X-PhyQNorth') !== '1' ? new Oops(403, 'This request did not come from the website.') : undefined))
  api.use(express.json({ limit: '1mb' }))
  api.use((req, res, next) => { res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' }); next() })
  api.use(session(ctx))

  const auth = authRoutes(ctx)
  publicRoutes(api, ctx)
  api.use('/auth', auth.router)
  api.use('/admin', adminRoutes(ctx, auth))
  api.use(studentRoutes(ctx))
  api.use(() => { throw new Oops(404, 'Not found.') })

  api.use((e, req, res, next) => { // eslint-disable-line no-unused-vars
    if (res.headersSent) return res.destroy()
    if (e instanceof Oops) return res.status(e.status).json({ error: e.message, ...e.extra })
    if (e.type === 'entity.too.large') return res.status(413).json({ error: 'That is too large to send.' })
    if (e.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request was not understood.' })
    const id = ref('ERR', 6)
    console.error(id, req.method, req.path, e)
    res.status(500).json({ error: `Something went wrong on our side. Please try again. If it continues, contact support and mention ${id}.` })
  })
  return api
}

export function createApp(ctx) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', ctx.config.production ? 1 : false)
  app.use('/api', createApi(ctx))
  return app
}
