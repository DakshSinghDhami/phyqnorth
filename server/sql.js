/* The parts of the database interface that do not depend on where it runs. The browser demo uses them too. */
export const wrap = (run, exec) => ({
  /** Several statements at once, without values. */
  exec,
  /** All rows. */
  all: async (sql, ...params) => (await run(sql, params)).rows,
  /** First row, or undefined. */
  one: async (sql, ...params) => (await run(sql, params)).rows[0],
})

/** Sums arrive as numbers, and dates stay as 2027-03-01. */
const options = { parsers: { 1700: Number, 1082: (v) => v } }

export const overPglite = (db) => ({
  ...wrap((sql, params) => db.query(sql, params, options), (sql) => db.exec(sql)),
  tx: (work) => db.transaction((t) => work(wrap((sql, params) => t.query(sql, params, options), (sql) => t.exec(sql)))),
  close: () => db.close(),
})

/** Runs each [name, sql] that has not run before, in the order of the names. */
export const migrate = (db, files) => db.tx(async (t) => {
  // Two servers starting together take turns here.
  await t.all('select pg_advisory_xact_lock(7271)')
  await t.exec('create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())')
  const done = new Set((await t.all('select name from migrations')).map((m) => m.name))
  for (const [name, sql] of files.toSorted(([a], [b]) => (a < b ? -1 : 1))) {
    if (done.has(name)) continue
    await t.exec(sql)
    await t.all('insert into migrations (name) values ($1)', name)
  }
})
