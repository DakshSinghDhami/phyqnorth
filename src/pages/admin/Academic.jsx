/* Batches, classes, notes and tests. One editor pattern: a list, and a form that opens above it. */
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Check, Empty, Field, Loaded, Notice, Submit, date, dateTime, rules, useForm } from '../../components/ui.jsx'
import { chapters } from '../../data/resources.js'
import { getOffering } from '../../data/catalogue.js'
import { api, useApi } from '../../lib/api.js'
import { Rich } from '../../lib/math.jsx'
import { useStore } from '../../lib/store.jsx'
import { Upload } from './Orders.jsx'
import { Confirm, Head, LevelField, OfferingField, toLocal, toServer } from './parts.jsx'

function Manager({ name, title, intro, one, blank, load = (x) => x, save = (x) => x, fields, row, extra }) {
  const list = useApi(`/admin/${name}`)
  const { refreshSite } = useStore()
  const [editing, setEditing] = useState(null)
  const done = async () => { setEditing(null); await Promise.all([list.reload(), refreshSite()]) }
  return (
    <>
      <Head title={title}>{intro}</Head>
      {editing ? <Editor key={editing.id ?? 'new'} {...{ name, one, fields, save, done }} item={editing} cancel={() => setEditing(null)} /> : <div className="actions"><Button onClick={() => setEditing(blank)}>Add {one}</Button>{extra}</div>}
      <Loaded from={list}>{(items) => items.length ? (
        <ul className="records">{items.map((x) => (
          <li key={x.id}>
            {row(x)}
            <div className="actions"><Button kind="quiet" onClick={() => { setEditing(load(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v ?? ''])))); window.scrollTo({ top: 0 }) }}>Edit</Button>{row(x, true)}<Confirm label="Delete" question="Delete this?" onYes={async () => { await api(`/admin/${name}/${x.id}`, undefined, 'DELETE'); await done() }} /></div>
          </li>
        ))}</ul>
      ) : <Empty>Nothing here yet.</Empty>}</Loaded>
    </>
  )
}
function Editor({ name, one, item, fields, save, done, cancel }) {
  const f = useForm(item)
  return (
    <form className="form panel" noValidate onSubmit={f.submit(async (v) => { await api(`/admin/${name}`, save(v)); await done() })}>
      <h2>{item.id ? `Edit ${one}` : `Add ${one}`}</h2>
      {fields(f)}
      <Submit f={f}>Save</Submit>
      <Button kind="quiet" onClick={cancel}>Cancel</Button>
    </form>
  )
}
const levelName = { xi: 'Class XI', xii: 'Class XII' }
const Sample = ({ x }) => x.sample ? ' Sample.' : ''

export const Batches = () => (
  <Manager name="batches" title="Batches" one="a batch" intro="Students choose one of these when they enrol. Close a batch to stop selling it."
    blank={{ offering_id: '', name: '', venue: '', timings: '', starts_on: '', ends_on: '', capacity: '', open: true }}
    fields={(f) => <>
      <OfferingField f={f} />
      <Field label="Batch name" hint="For example, Evening batch A." {...f.text('name')} />
      <div className="row"><Field label="First day" type="date" optional {...f.text('starts_on')} /><Field label="Last day" type="date" optional {...f.text('ends_on')} /></div>
      <Field label="Days and timings" optional hint="For example, Monday, Wednesday and Friday, 6 to 7:30 pm." {...f.text('timings')} />
      <div className="row"><Field label="Venue" optional {...f.text('venue')} /><Field label="Number of seats" optional inputMode="numeric" {...f.text('capacity')} /></div>
      <Check label="Open for enrolment" {...f.box('open')} />
    </>}
    row={(x, actions) => actions ? null : <><div><h3>{x.name}</h3><p>{getOffering(x.offering_id)?.name}. {[x.starts_on && `Starts ${date(x.starts_on)}`, x.timings, x.venue].filter(Boolean).join('. ')}<Sample x={x} /></p></div><span className={`tag ${x.open ? 'tag-ready' : ''}`}>{x.open ? 'Open' : 'Closed'}, {x.taken}{x.capacity ? ` of ${x.capacity}` : ''} taken</span></>} />
)

function BatchField({ f }) {
  const list = useApi('/admin/batches')
  const mine = (list.data ?? []).filter((b) => b.offering_id === f.values.offering_id)
  if (!mine.length) return null
  return <Field as="select" label="Batch" optional {...f.text('batch_id')}><option value="">All batches</option>{mine.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Field>
}

export function Classes() {
  const [tell, setTell] = useState(false)
  return (
    <>
      {tell && <Announce close={() => setTell(false)} />}
      <Manager name="classes" title="Classes" one="a class" intro="Students are told about new, moved and cancelled classes. The joining link opens for them 15 minutes before the start."
        extra={!tell && <Button kind="secondary" onClick={() => setTell(true)}>Message students</Button>}
        blank={{ offering_id: '', batch_id: '', level: '', title: '', description: '', starts_at: '', minutes: 90, join_url: '', venue: '', recording_url: '', cancelled: false }}
        load={(x) => ({ ...x, starts_at: toLocal(x.starts_at) })} save={(x) => ({ ...x, starts_at: toServer(x.starts_at) })}
        fields={(f) => <>
          <OfferingField f={f} /><div className="row"><BatchField f={f} /><LevelField f={f} /></div>
          <Field label="Topic" {...f.text('title')} />
          <div className="row"><Field label="Date and time" type="datetime-local" hint="In the time zone of this computer." {...f.text('starts_at')} /><Field label="Length in minutes" hint="Without breaks." inputMode="numeric" {...f.text('minutes')} /></div>
          <Field label="Zoom or Google Meet link" type="url" optional {...f.text('join_url')} />
          <Field label="Venue" optional hint="For classroom sessions." {...f.text('venue')} />
          <Field label="Recording link" type="url" optional hint="Only if recordings are included in the offering." {...f.text('recording_url')} />
          <Field as="textarea" rows="3" label="What to prepare" optional {...f.text('description')} />
          <Check label="Cancelled" {...f.box('cancelled')} />
        </>}
        row={(x, actions) => actions ? <Attendance id={x.id} /> : <><div><h3>{x.title}</h3><p>{getOffering(x.offering_id)?.name}{x.level && `, ${levelName[x.level]}`}. {dateTime(x.starts_at)}, {x.minutes} minutes.<Sample x={x} /></p></div><span className={`tag ${x.cancelled ? 'tag-failed' : ''}`}>{x.cancelled ? 'Cancelled' : `${x.attended} joined`}</span></>} />
    </>
  )
}
function Attendance({ id }) {
  const [open, setOpen] = useState(false)
  const list = useApi(open ? `/admin/classes/${id}/attendance` : null)
  return <><Button kind="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>Attendance</Button>{open && <div className="full"><Loaded from={list}>{(p) => p.length ? <ul className="bullets">{p.map((x, i) => <li key={i}>{x.name}: {x.joinedAt ? `joined ${dateTime(x.joinedAt)}` : 'not joined'}</li>)}</ul> : <p>No students are enrolled yet.</p>}</Loaded></div>}</>
}
function Announce({ close }) {
  const [sent, setSent] = useState(null)
  const f = useForm({ offering_id: '', batch_id: '', title: '', body: '', email: false }, () => ({ offering_id: rules.required('Choose an offering.'), title: rules.required('Write a heading.'), body: rules.required('Write the message.') }))
  if (sent !== null) return <Notice tone="good" title={`Sent to ${sent} ${sent === 1 ? 'student' : 'students'}`}><Button kind="secondary" onClick={close}>Close</Button></Notice>
  return (
    <form className="form panel" noValidate onSubmit={f.submit(async (v) => setSent((await api('/admin/announcements', v)).sent))}>
      <h2>Message students</h2><p>It appears in the notifications of everyone with open access to the offering.</p>
      <OfferingField f={f} /><BatchField f={f} /><Field label="Heading" {...f.text('title')} /><Field as="textarea" rows="4" label="Message" {...f.text('body')} />
      <Check label="Send it by email too" {...f.box('email')} /><Submit f={f}>Send message</Submit><Button kind="quiet" onClick={close}>Cancel</Button>
    </form>
  )
}

export const Materials = () => (
  <Manager name="materials" title="Notes and material" one="material" intro="Upload a PDF, or link to a file kept elsewhere. Only students who bought the offering and class can open it."
    blank={{ offering_id: 'digital-notes', level: '', chapter: '', title: '', description: '', url: '', file_id: '', published: true, position: 0 }}
    fields={(f) => <>
      <div className="row"><OfferingField f={f} /><LevelField f={f} /></div>
      <Field label="Title" {...f.text('title')} />
      <div className="row"><Field label="Chapter" optional {...f.text('chapter')} /><Field label="Position in the list" inputMode="numeric" {...f.text('position')} /></div>
      <div className="actions"><Upload label={f.values.file_id ? 'Replace file' : 'Upload file'} onDone={(id, file) => f.setValues((v) => ({ ...v, file_id: id, file_name: file.name, url: '' }))} />{f.values.file_id && <span>{f.values.file_name}</span>}</div>
      <Field label="Or a link" type="url" hint="Anyone who has a shared link can pass it on. An uploaded file stays behind the login." {...f.text('url')} />
      <Field as="textarea" rows="2" label="Description" optional {...f.text('description')} />
      <Check label="Visible to students" {...f.box('published')} />
    </>}
    row={(x, actions) => actions ? (x.file_id || x.url) && <a className="btn btn-quiet" href={x.url || `/api/admin/materials/${x.id}/open`} target="_blank" rel="noreferrer">Open</a> : <><div><h3>{x.title}</h3><p>{getOffering(x.offering_id)?.name}{x.level && `, ${levelName[x.level]}`}. {x.chapter}<Sample x={x} /></p></div><span className={`tag ${x.published ? 'tag-ready' : ''}`}>{x.published ? 'Visible' : 'Hidden'}</span></>} />
)

export const Tests = () => (
  <Manager name="tests" title="Tests" one="a test" intro="Create the test, add its questions, then publish it."
    blank={{ offering_id: 'neet-test-series', level: '', title: '', instructions: '', minutes: 60, marks_right: 4, marks_wrong: 1, attempts_allowed: 1, opens_at: '', closes_at: '', auto_release: true, published: false }}
    load={(x) => ({ ...x, opens_at: toLocal(x.opens_at), closes_at: toLocal(x.closes_at) })} save={(x) => ({ ...x, opens_at: toServer(x.opens_at), closes_at: toServer(x.closes_at) })}
    fields={(f) => <>
      <div className="row"><OfferingField f={f} /><LevelField f={f} /></div>
      <Field label="Test name" {...f.text('title')} />
      <div className="row"><Field label="Time allowed in minutes" inputMode="numeric" {...f.text('minutes')} /><Field label="Attempts allowed" inputMode="numeric" {...f.text('attempts_allowed')} /></div>
      <div className="row"><Field label="Marks for a correct answer" inputMode="decimal" {...f.text('marks_right')} /><Field label="Marks lost for a wrong answer" inputMode="decimal" {...f.text('marks_wrong')} /></div>
      <div className="row"><Field label="Opens" type="datetime-local" optional {...f.text('opens_at')} /><Field label="Closes" type="datetime-local" optional {...f.text('closes_at')} /></div>
      <Field as="textarea" rows="3" label="Instructions" optional {...f.text('instructions')} />
      <Check label="Show the result and solutions as soon as a student hands in" {...f.box('auto_release')} />
      <Check label="Published" {...f.box('published')} />
    </>}
    row={(x, actions) => actions ? <><Link className="btn btn-quiet" to={`/admin/tests/${x.id}`}>Questions</Link><Link className="btn btn-quiet" to={`/admin/tests/${x.id}/results`}>Results</Link></> : <><div><h3>{x.title}</h3><p>{getOffering(x.offering_id)?.name}. {x.count} questions, {x.minutes} minutes. {x.taken} handed in.<Sample x={x} /></p></div><span className={`tag ${x.published ? 'tag-ready' : ''}`}>{x.published ? 'Published' : 'Draft'}</span></>} />
)

export function TestEditor() {
  const { id } = useParams()
  const data = useApi(`/admin/tests/${id}/questions`)
  return <><Head title="Test questions">Write formulas between $ signs, for example $v^2 = u^2 + 2as$.</Head><Loaded from={data}>{(d) => <QuestionSet key={id} id={id} start={d} />}</Loaded></>
}

/**
 * Reads pasted questions. Blank line between questions; options start with A) to F); then lines
 * "Answer: B", and optionally "Solution: ..." and "Chapter: ...".
 */
export function readQuestions(text) {
  return text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((block, i) => {
    const q = { question: '', options: [], answer: -1, solution: '', chapter: '' }
    let into = 'question'
    for (const line of block.split('\n').map((x) => x.trim()).filter(Boolean)) {
      const option = line.match(/^\(?([A-Fa-f])[).]\s*(.+)$/)
      const named = line.match(/^(answer|solution|chapter)\s*:\s*(.*)$/i)
      if (named) {
        into = named[1].toLowerCase()
        if (into === 'answer') q.answer = 'ABCDEF'.indexOf(named[2].replace(/[^A-Fa-f]/g, '').charAt(0).toUpperCase() || '-')
        else q[into] = named[2]
      } else if (option && (into === 'question' || into === 'options')) { q.options.push(option[2]); into = 'options' }
      else if (into === 'options') q.options[q.options.length - 1] += ` ${line}`
      else if (into !== 'answer') q[into] += (q[into] ? '\n' : '') + line
    }
    q.question = q.question.replace(/^(Q\.?\s*)?\d+[.)]\s*/i, '')
    if (!q.question || q.options.length < 2 || q.answer < 0 || q.answer >= q.options.length) throw new Error(`Question ${i + 1} needs a question, at least two options and an "Answer:" line.`)
    return q
  })
}

const empty = () => ({ question: '', options: ['', '', '', ''], answer: 0, solution: '', chapter: '' })
function QuestionSet({ id, start }) {
  const [list, setList] = useState(() => start.map((q) => ({ question: q.question, options: q.options, answer: q.answer, solution: q.solution ?? '', chapter: q.chapter ?? '' })))
  const [paste, setPaste] = useState(null)
  const [pasteError, setPasteError] = useState(null)
  const [saved, setSaved] = useState(false)
  const f = useForm({})
  const change = (next) => { setSaved(false); setList(next) }
  const edit = (i, patch) => change(list.map((q, k) => (k === i ? { ...q, ...patch } : q)))
  return (
    <form className="form" noValidate onSubmit={f.submit(async () => { await api(`/admin/tests/${id}/questions`, { questions: list }); setSaved(true) })}>
      {list.map((q, i) => (
        <fieldset key={i} className="panel form">
          <legend className="sr">Question {i + 1}</legend>
          <Field as="textarea" rows="3" label={`Question ${i + 1}`} value={q.question} onChange={(e) => edit(i, { question: e.target.value })} />
          {q.question.includes('$') && <p className="small">Preview: <Rich>{q.question}</Rich></p>}
          {q.options.map((o, k) => (
            <div className="opt-edit" key={k}>
              <input type="radio" name={`right-${i}`} checked={q.answer === k} onChange={() => edit(i, { answer: k })} aria-label={`Option ${'ABCDEF'[k]} is correct`} />
              <input value={o} aria-label={`Option ${'ABCDEF'[k]}`} placeholder={`Option ${'ABCDEF'[k]}`} onChange={(e) => edit(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} />
            </div>
          ))}
          <p className="hint">Mark the correct option with the round button.</p>
          <Field as="textarea" rows="2" label="Solution" optional value={q.solution} onChange={(e) => edit(i, { solution: e.target.value })} />
          <Field as="select" label="Chapter" optional value={q.chapter} onChange={(e) => edit(i, { chapter: e.target.value })}><option value="">Choose</option>{q.chapter && !chapters.some((c) => c.slug === q.chapter) && <option>{q.chapter}</option>}{chapters.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Field>
          <Button kind="quiet" onClick={() => change(list.filter((_, k) => k !== i))}>Remove question {i + 1}</Button>
        </fieldset>
      ))}
      {paste !== null ? (
        <div className="panel form">
          <Field as="textarea" rows="12" label="Paste questions" error={pasteError} value={paste} onChange={(e) => setPaste(e.target.value)} hint="Leave a blank line between questions. Start options with A), B), C), D). Then add a line such as “Answer: B”, and if you like “Solution: …” and “Chapter: …”." />
          <Button onClick={() => { try { change([...list, ...readQuestions(paste)]); setPaste(null); setPasteError(null) } catch (e) { setPasteError(e.message) } }}>Add these questions</Button>
          <Button kind="quiet" onClick={() => setPaste(null)}>Cancel</Button>
        </div>
      ) : <div className="actions"><Button kind="secondary" onClick={() => change([...list, empty()])}>Add a question</Button><Button kind="secondary" onClick={() => setPaste('')}>Paste many questions</Button></div>}
      <Submit f={f}>Save all questions</Submit>
      <div role="status">{saved && <Notice tone="good"><p>{list.length} questions saved. <Link to="/admin/tests">Back to tests</Link> to publish.</p></Notice>}</div>
    </form>
  )
}

export function TestResults() {
  const { id } = useParams()
  const data = useApi(`/admin/tests/${id}/results`)
  const [released, setReleased] = useState(false)
  return (
    <>
      <Head title="Test results" />
      <Loaded from={data}>{(items) => items.length ? (
        <>
          <div className="actions"><Confirm kind="secondary" label="Release results" question="Show results and solutions to every student who took this test?" onYes={async () => { await api(`/admin/tests/${id}/release`, {}); setReleased(true); await data.reload() }} />{released && <span role="status">Results are visible to students.</span>}</div>
          <div className="table-scroll"><table className="cases"><thead><tr><th scope="col">Student</th><th scope="col">Score</th><th scope="col">Correct</th><th scope="col">Wrong</th><th scope="col">Left out</th><th scope="col">Handed in</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>{items.map((a) => <tr key={a.id}><th scope="row">{a.student}</th><td>{a.submitted_at ? `${a.score} of ${a.max_score}` : 'In progress'}</td><td>{a.correct}</td><td>{a.wrong}</td><td>{a.skipped}</td><td>{a.submitted_at && dateTime(a.submitted_at)}</td><td><Confirm label="Allow again" question="Delete this attempt so the student can start again?" onYes={async () => { await api(`/admin/attempts/${a.id}`, undefined, 'DELETE'); await data.reload() }} /></td></tr>)}</tbody></table></div>
        </>
      ) : <Empty>Nobody has taken this test yet.</Empty>}</Loaded>
      <Button kind="quiet" to="/admin/tests">Back to tests</Button>
    </>
  )
}
