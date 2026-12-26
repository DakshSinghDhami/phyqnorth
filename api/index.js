/* The same server as server/index.js, in the form Vercel runs. The pages themselves are static files. */
import { createApp, createContext } from '../server/app.js'
import { loadConfig } from '../server/config.js'
import { openDatabase } from '../server/db.js'

let starting
const start = async () => {
  const config = loadConfig({ ...process.env, NODE_ENV: 'production' }, [])
  return createApp(createContext(await openDatabase(config), config))
}

export default async function handler(req, res) {
  starting ??= start()
  let app
  try {
    app = await starting
  } catch (e) {
    starting = undefined // try again on the next request
    console.error('The server could not start:', e.message)
    res.statusCode = 503
    res.setHeader('Content-Type', 'application/json')
    return res.end(JSON.stringify({ error: 'Accounts and enrolment are not available right now. Please try again shortly.', code: 'not-ready' }))
  }
  return app(req, res)
}
