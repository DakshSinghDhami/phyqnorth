/* The part of Express that the server code uses, so that the same routes can run in the browser demo. */

const parts = (path) => path.split('/').filter(Boolean)

/** The matched values, or null. `whole` is false for `use`, which matches the start of an address. */
function match(pattern, path, whole) {
  const [want, have] = [parts(pattern), parts(path)]
  if (have.length < want.length || (whole && have.length !== want.length)) return null
  const params = {}
  for (const [i, w] of want.entries()) {
    if (w.startsWith(':')) params[w.slice(1)] = decodeURIComponent(have[i])
    else if (w !== have[i]) return null
  }
  return { params, rest: `/${have.slice(want.length).join('/')}` }
}

export function Router() {
  const layers = []
  function router(req, res, done) {
    const { path, params } = req
    let i = 0
    const next = async (error) => {
      Object.assign(req, { path, params })
      const layer = layers[i++]
      if (!layer) return done(error)
      const m = (!layer.method || layer.method === req.method) && match(layer.pattern, path, !!layer.method)
      if (!m || (layer.run.length === 4) !== !!error) return next(error)
      if (!layer.method) req.path = m.rest
      req.params = { ...params, ...m.params }
      try {
        await (error ? layer.run(error, req, res, next) : layer.run(req, res, next))
      } catch (e) {
        await next(e)
      }
    }
    return next()
  }
  const add = (method) => (first, ...rest) => {
    const [pattern, runs] = typeof first === 'string' ? [first, rest] : ['/', [first, ...rest]]
    for (const run of runs) layers.push({ method, pattern, run })
    return router
  }
  return Object.assign(router, { use: add(null), get: add('GET'), post: add('POST'), delete: add('DELETE') })
}

// The demo hands over bodies that are already read.
const pass = (req, res, next) => next()
export default Object.assign(() => { throw new Error('The demo has no server.') }, { json: () => pass, text: () => pass })
