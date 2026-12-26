/*
 * One small interface over two databases: a hosted PostgreSQL when DATABASE_URL is set, and an
 * embedded PostgreSQL (PGlite) stored in .data/ when it is not. The SQL is the same for both.
 */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { migrate, overPglite, wrap } from './sql.js'

/**
 * Hosted databases are always reached over an encrypted connection. Supabase signs its own certificate,
 * so there `sslmode=require` has to mean "encrypt" and not "check the certificate against public authorities".
 */
export function secured(address) {
  const url = new URL(address)
  if (['localhost', '127.0.0.1', '[::1]', ''].includes(url.hostname)) return address
  const mode = url.searchParams.get('sslmode')
  if (!mode || (mode === 'require' && /\.supabase\.(co|com)$/.test(url.hostname))) {
    url.searchParams.set('sslmode', 'require')
    url.searchParams.set('uselibpqcompat', 'true')
  }
  return url.href
}

async function hosted(url) {
  const { default: pg } = await import('pg')
  // Sums and counts arrive as text by default. Everything stored here fits in a JavaScript number.
  for (const type of [20, 1700]) pg.types.setTypeParser(type, Number)
  pg.types.setTypeParser(1082, (v) => v) // dates stay as 2027-03-01
  const pool = new pg.Pool({ connectionString: secured(url), max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 10000 })
  pool.on('error', (e) => console.error('Database connection lost:', e.message))
  return {
    ...wrap((sql, params) => pool.query(sql, params), (sql) => pool.query(sql)),
    async tx(work) {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const result = await work(wrap((sql, params) => client.query(sql, params), (sql) => client.query(sql)))
        await client.query('commit')
        return result
      } catch (e) {
        await client.query('rollback').catch(() => {})
        throw e
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}

async function embedded(dir) {
  const { PGlite } = await import('@electric-sql/pglite')
  if (dir) mkdirSync(dir, { recursive: true })
  const db = await PGlite.create(dir || undefined)
  return overPglite(db)
}

export async function openDatabase({ databaseUrl, dataDir }) {
  const db = databaseUrl ? await hosted(databaseUrl) : await embedded(dataDir)
  const dir = new URL('./migrations/', import.meta.url)
  await migrate(db, readdirSync(dir).map((name) => [name, readFileSync(new URL(name, dir), 'utf8')]))
  return db
}
