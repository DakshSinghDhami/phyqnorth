/* Small pieces shared by the staff screens. */
import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Seo from '../../components/Seo.jsx'
import { Button, Field, useAction } from '../../components/ui.jsx'
import { offerings } from '../../data/catalogue.js'

export const Head = ({ title, children }) => <><Seo title={title} noindex /><header className="dash-head"><h1>{title}</h1>{children && <p className="lede">{children}</p>}</header></>

/** Links that switch between views of one list. The view is kept in the address. */
export function Tabs({ items }) {
  const { pathname, search } = useLocation()
  const now = new URLSearchParams(search).get('view') ?? items[0][0]
  return <nav className="tabs" aria-label="Views">{items.map(([id, label]) => <NavLink key={id} to={`${pathname}?view=${id}`} className={() => (now === id ? 'active' : '')} aria-current={now === id ? 'page' : undefined}>{label}</NavLink>)}</nav>
}

/** A button that asks once more before it does something that cannot be undone. */
export function Confirm({ label, question, kind = 'quiet', onYes }) {
  const [open, setOpen] = useState(false)
  const act = useAction()
  if (!open) return <Button kind={kind} onClick={() => setOpen(true)}>{label}</Button>
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span>{question}</span>
      <Button disabled={act.busy} onClick={() => act.run(async () => { await onYes(); setOpen(false) })}>Yes</Button>
      <Button kind="secondary" onClick={() => setOpen(false)}>No</Button>
      {act.problem}
    </span>
  )
}

export function SearchBox({ value, onSearch, label }) {
  const [text, setText] = useState(value)
  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); onSearch(text.trim()) }}>
      <input type="search" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-secondary">Search</button>
    </form>
  )
}

export const OfferingField = ({ f, name = 'offering_id' }) => <Field as="select" label="Offering" {...f.text(name)}><option value="">Choose</option>{offerings.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Field>
export const LevelField = ({ f }) => <Field as="select" label="Class" optional {...f.text('level')}><option value="">Everyone in the offering</option><option value="xi">Class XI</option><option value="xii">Class XII</option></Field>

/** Between the server's time and what a date and time field needs, in the time zone of this computer. */
export const toLocal = (t) => {
  if (!t) return ''
  const d = new Date(t)
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export const toServer = (v) => (v ? new Date(v).toISOString() : '')
