/* A server with an empty in-memory database, and a small client that keeps cookies. */
import { createServer } from 'node:http'
import { createApp, createContext } from '../server/app.js'
import { loadConfig } from '../server/config.js'
import { openDatabase } from '../server/db.js'

export async function startServer({ env = {}, extra } = {}) {
  const config = loadConfig({ ...env }, [])
  // Uses the embedded database, or the PostgreSQL server in TEST_DATABASE_URL, which is emptied first.
  const databaseUrl = process.env.TEST_DATABASE_URL
  if (databaseUrl) {
    if (!/test/.test(new URL(databaseUrl).pathname)) throw new Error('TEST_DATABASE_URL must name a database with "test" in its name, because it is emptied.')
    const { default: pg } = await import('pg')
    const c = new pg.Client(databaseUrl)
    await c.connect()
    await c.query('set client_min_messages to warning; drop schema public cascade; create schema public')
    await c.end()
  }
  const db = await openDatabase({ databaseUrl, dataDir: null })
  const ctx = createContext(db, config, { noLimits: true, ...extra })
  const http = createServer(createApp(ctx))
  await new Promise((r) => http.listen(0, r))
  const base = `http://localhost:${http.address().port}/api`
  const client = () => {
    let cookie = ''
    const send = async (method, path, body, headers = {}) => {
      const raw = body instanceof Uint8Array
      const res = await fetch(base + path, { method, redirect: 'manual', headers: { 'X-PhyQNorth': '1', cookie, ...(body && !raw && { 'Content-Type': 'application/json' }), ...headers }, body: body && (raw ? body : JSON.stringify(body)) })
      const set = res.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0]
      const text = await res.text()
      return { status: res.status, headers: res.headers, text, body: res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null }
    }
    return { get: (p) => send('GET', p), post: (p, b = {}, h) => send('POST', p, b, h), del: (p) => send('DELETE', p) }
  }
  let n = 0
  /** A new, verified, signed-in student. */
  const student = async (over = {}) => {
    n++
    const c = client()
    const form = { name: 'Test Student', email: `student${n}@example.com`, mobile: `98${String(10000000 + n)}`, password: 'correct horse', status: 'Class XII', minor: 'no', consent: true, ...over }
    const r = await c.post('/auth/register', form)
    await c.post('/auth/verify', { email: form.email, code: r.body.devCode })
    return Object.assign(c, { form })
  }
  const admin = async () => {
    const c = client()
    await c.post('/admin/setup', { name: 'Admin', email: 'admin@example.com', password: 'admin password' })
    return c
  }
  return { base, client, student, admin, db, ctx, close: async () => { http.close(); http.closeAllConnections(); await db.close() } }
}
