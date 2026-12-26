import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Empty, Field, Loaded, Submit, date, dateTime, rules, useAction, useForm } from '../../components/ui.jsx'
import { getOffering } from '../../data/catalogue.js'
import { getResource } from '../../data/resources.js'
import { api, useApi } from '../../lib/api.js'
import { Head, Tabs } from './parts.jsx'

export function Questions() {
  const [params] = useSearchParams()
  const view = params.get('view') ?? 'open'
  const list = useApi(`/admin/questions?view=${view}`)
  return (
    <>
      <Head title="Questions">Paid students come first, then the oldest question.</Head>
      <Tabs items={[['open', 'To answer'], ['answered', 'Answered']]} />
      <Loaded from={list}>{(items) => items.length ? items.map((q) => <QuestionCard key={q.id} q={q} reload={list.reload} />) : <Empty>No questions here.</Empty>}</Loaded>
    </>
  )
}

function QuestionCard({ q, reload }) {
  const nav = useNavigate()
  const act = useAction()
  const f = useForm({ answer: q.answer ?? '' }, () => ({ answer: rules.required('Write a reply for the student.') }))
  const open = q.status === 'Received' || q.status === 'Under review'
  return (
    <details className="order">
      <summary><span><b>{q.question.slice(0, 90)}{q.question.length > 90 && '…'}</b> {q.student}, {q.chapter}, {date(q.created_at)}</span><span className={`tag ${q.priority ? 'tag-pending' : ''}`}>{q.priority ? 'Paid student' : q.status}</span></summary>
      <div className="stack">
        <p className="pre">{q.question}</p>
        <div className="answer"><b>What they tried</b><p className="pre">{q.attempt}</p></div>
        {q.file_id && <a href={`/api/admin/questions/${q.id}/file`} target="_blank" rel="noreferrer">Open attachment</a>}
        <p className="small">{q.id}. {q.status}{q.assignee && `, with ${q.assignee}`}. {q.publish_consent ? 'The student agreed to anonymous publication.' : 'The student did not agree to publication.'}</p>
        {open && !q.assignee && <Button kind="secondary" disabled={act.busy} onClick={() => act.run(async () => { await api(`/admin/questions/${q.id}`, { action: 'take' }); await reload() })}>I will answer this</Button>}
        <form className="form" noValidate onSubmit={f.submit(async (v) => { await api(`/admin/questions/${q.id}`, { action: 'answer', ...v }); await reload() })}>
          <Field as="textarea" rows="6" label="Answer" hint="The student gets this in My Questions. If the question cannot be answered, explain why." {...f.text('answer')} />
          <Submit f={f}>{open ? 'Send answer' : 'Send corrected answer'}</Submit>
        </form>
        {!open && q.publish_consent && <Button kind="secondary" disabled={act.busy} onClick={() => act.run(async () => nav(`/admin/content/${(await api(`/admin/questions/${q.id}/publish`, {})).id}`))}>{q.published ? 'Open the public version' : 'Prepare a public version'}</Button>}
        {act.problem}
      </div>
    </details>
  )
}

export function Challenges() {
  const list = useApi('/admin/challenges')
  return (
    <>
      <Head title="Challenges">Reasoning that students submitted.</Head>
      <Loaded from={list}>{(items) => items.length ? items.map((e) => <Entry key={e.user_id + e.slug} e={e} reload={list.reload} />) : <Empty>No answers yet.</Empty>}</Loaded>
    </>
  )
}
function Entry({ e, reload }) {
  const f = useForm({ feedback: e.feedback ?? '' }, () => ({ feedback: rules.required('Write your feedback.') }))
  return (
    <details className="order">
      <summary><span><b>{getResource(e.slug)?.title ?? e.slug}</b> {e.student}, {date(e.created_at)}</span><span className={`tag ${e.feedback ? 'tag-ready' : ''}`}>{e.feedback ? 'Feedback sent' : 'New'}</span></summary>
      <div className="stack">
        <p className="pre">{e.text}</p>
        <form className="form" noValidate onSubmit={f.submit(async (v) => { await api('/admin/challenges', { user: e.user_id, slug: e.slug, ...v }); await reload() })}><Field as="textarea" rows="4" label="Feedback" {...f.text('feedback')} /><Submit f={f}>Send feedback</Submit></form>
      </div>
    </details>
  )
}

const category = { programme: 'Programme information', guidance: 'Guidance', parent: 'Parent enquiry', payment: 'Payment or order', technical: 'Technical problem', general: 'General', support: 'Student support' }
export function Enquiries() {
  const [params] = useSearchParams()
  const view = params.get('view') ?? 'open'
  const list = useApi(`/admin/enquiries?view=${view}`)
  return (
    <>
      <Head title="Enquiries">Messages from the contact form and student support.</Head>
      <Tabs items={[['open', 'Open'], ['resolved', 'Resolved']]} />
      <Loaded from={list}>{(items) => items.length ? items.map((e) => <Enquiry key={e.id} e={e} reload={list.reload} />) : <Empty>No enquiries here.</Empty>}</Loaded>
    </>
  )
}
function Enquiry({ e, reload }) {
  const act = useAction()
  const f = useForm({ kind: 'reply', text: '' }, () => ({ text: rules.required('Write something first.') }))
  const set = (body) => act.run(async () => { await api(`/admin/enquiries/${e.id}`, body); await reload() })
  return (
    <details className="order">
      <summary><span><b>{e.name}</b> {category[e.category]}, {date(e.created_at)}</span><span className="tag">{e.status}</span></summary>
      <div className="stack">
        <p className="pre">{e.message}</p>
        <p className="small">{e.id}. <a href={`mailto:${e.email}`}>{e.email}</a>, {e.mobile}. From {e.source ?? 'the website'}.{e.assignee && ` With ${e.assignee}.`}{e.earlier > 0 && ` ${e.earlier} other enquiries from this person.`}{e.user_id && <> <Link to={`/admin/students/${e.user_id}`}>Student account</Link></>}</p>
        <p className="small">{[e.data.status, e.data.offering && getOffering(e.data.offering)?.name, e.data.issue].filter(Boolean).join('. ')}{e.data.orderRef && <> <Link to={`/admin/orders/${e.data.orderRef}`}>Order {e.data.orderRef}</Link></>}</p>
        {e.messages.map((m) => <div key={m.id} className="answer"><b>{{ reply: 'Reply', student: 'Student', internal: 'Private note' }[m.kind]}{m.author && `, ${m.author}`}, {dateTime(m.created_at)}</b><p className="pre">{m.text}</p></div>)}
        <form className="form" noValidate onSubmit={f.submit(async (v) => { await api(`/admin/enquiries/${e.id}`, v); f.setValues({ kind: 'reply', text: '' }); await reload() })}>
          <Field as="select" label="Type" {...f.text('kind')}><option value="reply">Reply by email</option><option value="internal">Private note for staff</option></Field>
          <Field as="textarea" rows="4" label="Message" {...f.text('text')} />
          <Submit f={f}>Send</Submit>
        </form>
        <div className="actions">
          {!e.assignee && <Button kind="secondary" disabled={act.busy} onClick={() => set({ take: true })}>I will handle this</Button>}
          {e.status !== 'Resolved' ? <Button kind="secondary" disabled={act.busy} onClick={() => set({ status: 'Resolved' })}>Mark as resolved</Button> : <Button kind="secondary" disabled={act.busy} onClick={() => set({ status: 'In progress' })}>Open again</Button>}
        </div>
        {act.problem}
      </div>
    </details>
  )
}
