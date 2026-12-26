/* What the demo adds to the pages: a short preparation, a notice, and the ready-made logins. */
import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Notice, useAction } from '../components/ui.jsx'
import { useStore } from '../lib/store.jsx'
import { SESSION, logins } from './logins.js'

const usesAccount = (path) => /^\/(enrol|login|register|forgot-password|student|admin|ask-agarwal-sir\/submit)(\/|$)/.test(path)
const hasSession = () => { try { return !!localStorage.getItem(SESSION) } catch { return false } }
// It downloads a small database, so visitors who only read the public pages never load it.
const load = () => import('./index.js')

export function DemoFrame({ children }) {
  const { pathname } = useLocation()
  const { refresh, refreshSite } = useStore()
  const [state, setState] = useState('off')
  const again = useAction()
  const needed = usesAccount(pathname)
  const start = useCallback(async () => {
    setState('starting')
    try {
      await (await load()).start()
      await Promise.all([refresh(), refreshSite()])
      setState('ready')
    } catch (e) {
      console.error(e)
      setState('failed')
    }
  }, [refresh, refreshSite])
  useEffect(() => { if (state === 'off' && (needed || hasSession())) start() }, [state, needed, start])

  if (!needed) return children
  if (state === 'failed') return <div className="wrap band"><Notice tone="warn" title="The demo could not start"><p>It needs a current version of Chrome, Edge, Firefox or Safari.</p><Button kind="secondary" onClick={start}>Try again</Button></Notice></div>
  if (state !== 'ready') return <div className="loading wrap" role="status">Preparing the demo. The first time can take a few seconds.</div>
  return (
    <>
      <div className="demo-bar"><div className="wide">
        <p><b>Demo.</b> Nothing is sent or charged, and what you enter stays in this browser.</p>
        <button type="button" className="link" disabled={again.busy} onClick={() => again.run(async () => { await (await load()).startAgain(); localStorage.removeItem('pqn-basket'); window.location.assign('/login') })}>{again.busy ? 'Resetting…' : 'Reset demo'}</button>
        {again.problem}
      </div></div>
      {children}
    </>
  )
}

export function DemoLogins({ onPick }) {
  const act = useAction()
  return (
    <div className="demo-logins">
      <h2>Demo logins</h2>
      <ul className="records">
        {logins.map((l) => (
          <li key={l.role}>
            <div><h3>{l.label}</h3><p>{l.id}<br />Password: {l.password}</p></div>
            <Button kind="secondary" disabled={act.busy} onClick={() => act.run(() => onPick({ id: l.id, password: l.password }))}>Enter<span className="sr"> as {l.label.toLowerCase()}</span></Button>
          </li>
        ))}
      </ul>
      {act.problem}
    </div>
  )
}
