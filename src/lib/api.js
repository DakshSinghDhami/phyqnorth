import { useCallback, useEffect, useState } from 'react'

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || 'We cannot reach the server right now. Check your connection and try again.')
    Object.assign(this, { status, code: body?.code, fields: body?.fields, order: body?.order })
  }
}

// In the demo the server runs in the browser (see src/demo).
const send = __DEMO__ ? async (...request) => (await import('../demo/index.js')).demoFetch(...request) : (...request) => fetch(...request)

export async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
  let res
  try {
    res = await send(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: { 'X-PhyQNorth': '1', ...(body !== undefined && !(body instanceof Blob) && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body),
    })
  } catch (e) {
    if (__DEMO__) console.error(e)
    throw new ApiError(0)
  }
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null
  if (!res.ok || !data) throw new ApiError(res.status, data)
  return data
}

/** Loads a list or record when a screen opens. `reload` fetches it again and keeps the old data on screen meanwhile. */
export function useApi(path) {
  const [state, setState] = useState({ path, data: null, error: null })
  const load = useCallback(async () => {
    if (!path) return
    const next = await api(path).then((data) => ({ path, data, error: null }), (error) => ({ path, data: null, error }))
    // An answer for a screen that has since changed is dropped.
    setState((s) => (s.wanted === path ? { ...next, wanted: path } : s))
  }, [path])
  useEffect(() => {
    setState((s) => ({ ...s, wanted: path }))
    load()
  }, [path, load])
  const current = state.path === path
  return { data: current ? state.data : null, error: current ? state.error : null, reload: load }
}

/** Sends a file in pieces, because some hosts limit the size of one request. Returns its id. */
export async function upload(path, file) {
  const size = 3 * 1024 * 1024
  const of = Math.max(1, Math.ceil(file.size / size))
  let id = ''
  for (let part = 0; part < of; part++) {
    const q = new URLSearchParams({ name: file.name, part, of, ...(id && { id }) })
    id = (await api(`${path}?${q}`, file.slice(part * size, (part + 1) * size))).id
  }
  return id
}
