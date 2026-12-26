/* Uploads. Files are kept in the database, so one backup holds everything and no public links exist. */
import { Oops, missing, ref } from './lib.js'

const PART = 3 * 1024 * 1024
const kinds = {
  'application/pdf': (b) => b.subarray(0, 5).toString('latin1') === '%PDF-',
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
}

/**
 * Takes one piece of a file: ?name, ?part (from 0), ?of (number of pieces) and, after the first, ?id.
 * The type is decided by the first bytes, not by what the browser claims.
 */
export async function savePart(db, req, maxMb) {
  const [part, of] = [Number(req.query.part), Number(req.query.of)]
  if (!Number.isInteger(part) || !Number.isInteger(of) || part < 0 || part >= of) throw new Oops(400, 'The upload was not understood.')
  if (of > Math.ceil((maxMb * 1024 * 1024) / PART)) throw new Oops(413, `Attach a file smaller than ${maxMb} MB.`)
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > PART) throw new Oops(413, 'The upload was not understood.')
    chunks.push(c)
  }
  const data = Buffer.concat(chunks)
  let id = String(req.query.id ?? '')
  if (part === 0) {
    const type = Object.keys(kinds).find((k) => kinds[k](data))
    if (!type) throw new Oops(415, 'Attach a JPG, PNG or PDF file.')
    const name = String(req.query.name || 'file').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(-120) || 'file'
    id = ref('FILE', 16)
    await db.all('insert into files (id, name, type, size, owner_id) values ($1, $2, $3, 0, $4)', id, name, type, req.user.id)
  }
  // Pieces arrive in order, from the person who started the upload.
  const file = await db.one('select f.*, (select count(*)::int from file_parts p where p.file_id = f.id) as parts from files f where id = $1 and owner_id = $2 and not complete', id, req.user.id)
  if (!file || file.parts !== part) throw new Oops(409, 'The upload was interrupted. Please try again.')
  if (file.size + size > maxMb * 1024 * 1024) throw new Oops(413, `Attach a file smaller than ${maxMb} MB.`)
  await db.all('insert into file_parts (file_id, part, data) values ($1, $2, $3)', id, part, data)
  await db.all('update files set size = size + $2, complete = $3 where id = $1', id, size, part === of - 1)
  return { id, name: file.name }
}

export async function sendFile(db, res, id) {
  const f = id && await db.one('select * from files where id = $1 and complete', id)
  if (!f) throw missing()
  res.set({ 'Content-Type': f.type, 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' })
  for (let part = 0; ; part++) {
    const p = await db.one('select data from file_parts where file_id = $1 and part = $2', id, part)
    if (!p) break
    res.write(Buffer.from(p.data))
  }
  res.end()
}
/** A finished upload that belongs to this person, or null. Stops one account attaching another's file. */
export const ownFile = async (db, user, id) => (id ? (await db.one('select id from files where id = $1 and owner_id = $2 and complete', id, user.id))?.id ?? null : null)
