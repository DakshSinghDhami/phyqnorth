/*
 * Runs the whole site on one address. `npm run dev` serves the pages through Vite with live reload;
 * `npm start` serves the built files. On Vercel, api/index.js is used instead of this file.
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import express from 'express'
import { createApp, createContext, upkeep } from './app.js'
import { loadConfig } from './config.js'
import { openDatabase } from './db.js'

const config = loadConfig({ ...process.env, ALLOW_COMING_SOON: 'yes', DATABASE_URL: process.env.DATABASE_URL || '' })
const comingSoonMode = config.production && !config.databaseUrl

let db = null
let ctx = null
let app
if (comingSoonMode) {
  app = express()
  app.use('/api/auth', (_req, res) => res.status(503).json({ error: 'Coming soon. Sign ups and logins are not open yet.' }))
  app.use('/api/student', (_req, res) => res.status(503).json({ error: 'Coming soon. The student dashboard is not open yet.' }))
  app.use('/api/admin', (_req, res) => res.status(503).json({ error: 'Coming soon. The admin portal is not open yet.' }))
  app.use('/api/enrol', (_req, res) => res.status(503).json({ error: 'Coming soon. Enrolment is not open yet.' }))
  app.use('/api/orders', (_req, res) => res.status(503).json({ error: 'Coming soon. Orders are not open yet.' }))
  app.use('/api/me', (_req, res) => res.json({ user: null }))
  app.use('/api/health', (_req, res) => res.json({ ok: true, mode: 'coming-soon' }))
  app.use('/api', (_req, res) => res.status(503).json({ error: 'Coming soon.' }))
} else {
  db = await openDatabase(config)
  ctx = createContext(db, config)
  app = createApp(ctx)
}
const http = createServer(app)

let vite
if (config.production) {
  if (!existsSync('dist/index.html')) throw new Error('Run "npm run build" first.')
  // The same headers and rules as on Vercel, so both behave alike.
  const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8'))
  app.use((req, res, next) => { for (const h of headers[0].headers) res.set(h.key, h.value); next() })
  app.use('/assets', express.static('dist/assets', { immutable: true, maxAge: '1y', fallthrough: false }))
  app.use(express.static('dist', { index: false }))
  const page = readFileSync('dist/index.html', 'utf8')
  app.use((req, res) => res.set('Cache-Control', 'no-cache').type('html').send(page))
} else {
  vite = await (await import('vite')).createServer({ server: { middlewareMode: true, hmr: { server: http } } })
  app.use(vite.middlewares)
}

http.listen(config.port, () => {
  console.log(`\n  PhyQNorth is running at ${config.url}`)
  console.log(`  Admin area   ${config.url}/admin`)
  console.log(`  Database     ${config.databaseUrl ? 'PostgreSQL (DATABASE_URL)' : `on this computer (${config.dataDir})`}`)
  console.log(`  Payments     ${{ test: 'test results only, no money moves', off: 'closed' }[config.payments] ?? config.payments}`)
  console.log(`  Email        ${comingSoonMode ? 'coming-soon mode (auth & sign ups disabled)' : ctx.mail.ready ? 'connected' : config.production ? 'not connected: nobody can sign up yet' : 'not connected, so codes are shown on screen'}\n`)
})
http.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${config.port} is already in use. Stop the other server first, or set PORT.` : e)
  process.exit(1)
})

const tidy = () => { if (ctx) upkeep(ctx).catch((e) => console.error('Upkeep failed:', e.message)) }
tidy()
const timer = setInterval(tidy, 5 * 60000)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    clearInterval(timer)
    http.close()
    await vite?.close()
    await db?.close()
    process.exit(0)
  })
}
