/* The demo database: PostgreSQL inside the browser, shared by all open tabs. */
import { PGlite } from '@electric-sql/pglite'
import { worker } from '@electric-sql/pglite/worker'

// Saving happens in the background. A temporary file can disappear between two saves, and the next save covers it.
self.addEventListener('unhandledrejection', (e) => { if (e.reason?.name === 'ErrnoError') e.preventDefault() })

worker({
  async init() {
    try {
      return await PGlite.create('idb://phyqnorth-demo', { relaxedDurability: true })
    } catch {
      return PGlite.create() // storage is blocked: the demo lasts until the page is closed
    }
  },
})
