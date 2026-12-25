import { useState } from 'react'
import { Rich } from '../lib/math.jsx'
import { Button } from './ui.jsx'

/** Multiple choice: pick, check, then read the reasoning. */
export function Mcq({ item, heading: H = 'h2' }) {
  const [pick, setPick] = useState(null)
  const [done, setDone] = useState(false)
  const right = pick === item.answer
  return (
    <div className="mcq">
      <H className="mcq-q"><Rich>{item.question}</Rich></H>
      <fieldset disabled={done}>
        <legend className="sr">Choose an answer</legend>
        {item.options.map((o, i) => (
          <label key={o} className={`opt ${done && i === item.answer ? 'is-right' : ''} ${done && i === pick && !right ? 'is-wrong' : ''}`}>
            <input type="radio" name={item.slug} checked={pick === i} onChange={() => setPick(i)} />
            <span className="opt-key">{'ABCD'[i]}</span><span className="opt-text"><Rich>{o}</Rich></span>
            {done && i === item.answer && <span className="opt-mark">Correct answer</span>}
            {done && i === pick && !right && <span className="opt-mark">Your answer</span>}
          </label>
        ))}
      </fieldset>
      {!done && <Button onClick={() => setDone(true)} disabled={pick === null}>Check answer</Button>}
      <div aria-live="polite">
        {done && (
          <div className="solution">
            <h3>{right ? 'Correct' : `Not this time. The answer is ${'ABCD'[item.answer]}`}</h3>
            {item.solution.map((s) => <p key={s}><Rich>{s}</Rich></p>)}
            <Button kind="quiet" onClick={() => { setDone(false); setPick(null) }}>Try again</Button>
          </div>
        )}
      </div>
    </div>
  )
}
