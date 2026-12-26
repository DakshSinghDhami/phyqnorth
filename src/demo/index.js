/*
 * The demo: the real server code (../../server) and a real PostgreSQL, both running in the visitor's browser.
 * Nothing is sent anywhere, and each visitor has a private copy. Used only when the site is built without a
 * database (see vite.config.js).
 */
import { Buffer } from 'buffer/'
import { PGliteWorker } from '@electric-sql/pglite/worker'
import { createApi, createContext, upkeep } from '../../server/app.js'
import { grant } from '../../server/orders.js'
import { migrate, overPglite } from '../../server/sql.js'
import { SESSION } from './logins.js'
import { seed } from './seed.js'

globalThis.Buffer ??= Buffer

const found = import.meta.glob('../../server/migrations/*.sql', { query: '?raw', import: 'default', eager: true })
const migrations = Object.entries(found).map(([path, sql]) => [path.split('/').pop(), sql])
// Raise this when the first contents change: older copies in visitors' browsers are then made anew.
const VERSION = 2
const config = { production: false, url: window.location.origin, mail: {}, payments: 'test' }

/** Sends one request to the server code. `cookie` is the session of whoever asks. */
async function dispatch(ctx, api, path, { method = 'GET', headers = {}, body } = {}, cookie = '') {
  const url = new URL(path, window.location.origin)
  const sent = Object.fromEntries(Object.entries({ ...headers, cookie: cookie && `pqn_session=${cookie}` }).map(([k, v]) => [k.toLowerCase(), v]))
  const req = {
    method, headers: sent, params: {}, ip: 'browser', get: (name) => sent[name.toLowerCase()],
    path: url.pathname.replace(/^\/api/, '') || '/', query: Object.fromEntries(url.searchParams),
    body: typeof body === 'string' ? JSON.parse(body) : undefined,
    async *[Symbol.asyncIterator]() { if (body instanceof Blob) yield Buffer.from(await body.arrayBuffer()) },
  }
  const wanted = req.path
  const answer = await new Promise((resolve, reject) => {
    const out = { status: 200, headers: {}, cookie: null, chunks: [] }
    const res = {
      headersSent: false,
      status(code) { out.status = code; return res },
      set(name, value) { typeof name === 'string' ? res.setHeader(name, value) : Object.entries(name).forEach(([k, v]) => res.setHeader(k, v)); return res },
      setHeader(name, value) { if (name === 'Set-Cookie') out.cookie = value.match(/=([^;]*)/)[1]; else out.headers[name] = value },
      write(chunk) { res.headersSent = true; out.chunks.push(chunk) },
      end() { res.headersSent = true; resolve(out) },
      send(text) { res.write(text); res.end() },
      json(value) { res.setHeader('Content-Type', 'application/json'); res.send(JSON.stringify(value)) },
      redirect(to) { out.status = 302; res.setHeader('Location', to); res.end() },
      destroy: () => reject(new Error('The answer was interrupted.')),
    }
    api(req, res, (e) => reject(e ?? new Error('No answer.')))
  })
  // Staff open paid places by hand until an offering is ready. In the demo they open at once.
  const paid = wanted.match(/^\/orders\/([^/]+)\/test-result$/)
  if (paid && answer.status === 200) await grant(ctx, 'l.order_id = $1 and not l.printed', paid[1])
  return answer
}

async function open() {
  const pg = await PGliteWorker.create(new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }))
  const db = overPglite(pg)
  const ctx = createContext(db, config, { noLimits: true })
  const api = createApi(ctx)
  const send = (...request) => dispatch(ctx, api, ...request)
  const fresh = () => db.exec('drop schema public cascade; create schema public')
  // One tab prepares the demo while the others wait.
  const prepare = (again) => navigator.locks.request('pqn-demo', async () => {
    if (again) await fresh()
    await migrate(db, migrations)
    if ((await db.one(`select value from settings where key = 'demo'`))?.value === VERSION) return
    if (await db.one('select id from users limit 1')) { // an older copy, or a visit that was closed halfway
      await fresh()
      await migrate(db, migrations)
    }
    await seed(send)
    await db.all(`insert into settings (key, value) values ('demo', $1::jsonb)`, JSON.stringify(VERSION))
    await pg.syncToFs()
  })
  await prepare(false)
  await upkeep(ctx)
  return { send, prepare }
}

let opening
/** Starts the demo once. A failed start is tried again on the next call. */
export const start = () => (opening ??= open().catch((e) => { opening = undefined; throw e }))

const storage = { get: () => localStorage.getItem(SESSION) ?? '', set: (v) => (v ? localStorage.setItem(SESSION, v) : localStorage.removeItem(SESSION)) }

/** Takes the place of `fetch` for addresses under /api. */
export async function demoFetch(path, init) {
  const { send } = await start()
  const { status, headers, chunks, cookie } = await send(path, init, storage.get())
  if (cookie !== null) storage.set(cookie)
  return new Response(status === 302 ? null : new Blob(chunks), { status, headers })
}

export async function startAgain() {
  const { prepare } = await start()
  await prepare(true)
  storage.set('')
}

/** Files are normally opened straight from the server, so links to them need help here. */
document.addEventListener('click', async (e) => {
  const link = e.target.closest?.('a[href^="/api/"]')
  if (!link) return
  e.preventDefault()
  const tab = link.hasAttribute('download') ? null : window.open('', '_blank')
  const res = await demoFetch(link.getAttribute('href')).catch(() => null)
  const url = res?.status === 302 ? res.headers.get('Location') : res?.ok ? URL.createObjectURL(await res.blob()) : null
  if (tab) return url ? (tab.location = url) : tab.close()
  if (url) Object.assign(document.createElement('a'), { href: url, download: res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? '' }).click()
})
