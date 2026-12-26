import { useEffect, useRef } from 'react'
import { Button } from './ui.jsx'

/** One small question on the screen at a time, with the progress so far and a way back. */
export function Question({ id, step, of, title, hint, onBack, children }) {
  const head = useRef(null)
  const first = useRef(true)
  // After the first question, move the reader to the new heading.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    head.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])
  return (
    <div className="wizard">
      {of > 1 && <div className="steps" role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={of} aria-valuenow={step}><span style={{ width: `${(step / of) * 100}%` }} /></div>}
      <div className="wizard-body" key={id}>
        <h1 ref={head} tabIndex={-1}>{title}</h1>
        {hint && <p className="lede">{hint}</p>}
        {children}
        {onBack && <Button kind="quiet" onClick={onBack}>Back</Button>}
      </div>
    </div>
  )
}

/** Large options. Choosing one moves on by itself, so there is no extra button to press. */
export const Choices = ({ options, value, onPick, label }) => (
  <div className="choices" role="group" aria-label={label}>
    {options.map((o) => (
      <button type="button" key={o.value} className="option" aria-pressed={value === o.value} disabled={o.disabled} onClick={() => onPick(o.value)}>
        {o.icon && <o.icon size={28} strokeWidth={1.75} aria-hidden="true" />}
        <span><b>{o.label}</b>{o.text && <small>{o.text}</small>}</span>
        {o.end && <span className="option-end">{o.end}</span>}
      </button>
    ))}
  </div>
)
