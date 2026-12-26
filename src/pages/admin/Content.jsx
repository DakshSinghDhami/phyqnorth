/* Library items, FAQs and public answers: draft, review, publish, archive. */
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button, Empty, Field, Check, Loaded, Notice, Submit, date, rules, useAction, useForm } from '../../components/ui.jsx'
import { chapters, getResource, types } from '../../data/resources.js'
import { api, useApi } from '../../lib/api.js'
import { Rich, Tex } from '../../lib/math.jsx'
import { useStore } from '../../lib/store.jsx'
import { Head, Tabs } from './parts.jsx'

const kinds = [...types.map((t) => [t.id, t.label]), ['answer', 'Ask Agarwal Sir answer'], ['faq', 'FAQ']]
const kindName = Object.fromEntries(kinds)
const label = { draft: 'Draft', review: 'Waiting for review', approved: 'Approved, not published', published: 'Published', archived: 'Archived' }

export function ContentList() {
  const list = useApi('/admin/content')
  const [params] = useSearchParams()
  const view = params.get('view') ?? 'work'
  return (
    <>
      <Head title="Library and FAQs">A writer drafts, a reviewer approves, a publisher makes it public.</Head>
      <Tabs items={[['work', 'In progress'], ...kinds]} />
      <Button to="/admin/content/new">Write something new</Button>
      <Loaded from={list}>{(all) => {
        const items = all.filter((c) => (view === 'work' ? ['draft', 'review', 'approved'].includes(c.status) : c.type === view))
        return items.length ? <ul className="records">{items.map((c) => (
          <li key={c.type + c.slug}>
            <div><h3>{c.original ? c.data.title : <Link to={`/admin/content/${c.id}`}>{c.data.title || 'Untitled'}</Link>}</h3><p>{kindName[c.type]}{c.original ? '. Supplied with the site.' : `. ${c.author ? `By ${c.author}. ` : ''}Updated ${date(c.updated_at)}.`}{!c.original && c.live && c.status !== 'published' && ' An earlier version is public.'}</p></div>
            <span className={`tag ${c.status === 'published' ? 'tag-ready' : ''}`}>{label[c.status]}</span>
            {c.original && c.type !== 'answer' && <div><Button kind="quiet" to={`/admin/content/new?copy=${c.slug}`}>Edit a copy that replaces it</Button></div>}
          </li>
        ))}</ul> : <Empty>Nothing here.</Empty>
      }}</Loaded>
    </>
  )
}

/** Turns an item supplied with the site into the editor's plain text. */
function toText(x) {
  return (x.body ?? []).map((b) => b.h ? `# ${b.h}` : b.note ? `! ${b.note}` : b.example ? [`> ${b.example}`, ...(b.steps ?? [])].join('\n') : b.list ? b.list.map((l) => `- ${l}`).join('\n') : b.p ?? '').filter(Boolean).join('\n\n')
}
const blank = { type: '', slug: '', title: '', summary: '', text: '', chapter: '', formula: '', unit: '', dims: '', question: '', options: '', answer: '1', solution: '', related: '', featured: false }
const fromData = (d) => ({ ...blank, ...d, chapter: d.chapter ?? '', options: (d.options ?? []).join('\n'), answer: String((d.answer ?? 0) + 1), related: (d.related ?? []).join(', ') })

export function ContentEditor() {
  const { id } = useParams()
  const list = useApi('/admin/content')
  const [params] = useSearchParams()
  const x = getResource(params.get('copy'))
  if (!id) return <Form item={x ? { ...fromData({ ...x, solution: (x.solution ?? []).join('\n'), text: toText(x) }), type: x.type, slug: x.slug } : blank} />
  return <Loaded from={list}>{(all) => {
    const c = all.find((y) => y.id === id)
    return c ? <Form key={c.id + c.updated_at + c.status} record={c} item={{ ...fromData(c.data), type: c.type, slug: c.slug }} reload={list.reload} /> : <Empty>This item was not found.</Empty>
  }}</Loaded>
}

const address = (t) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)
function Form({ record, item, reload }) {
  const { user, refreshSite } = useStore()
  const nav = useNavigate()
  const act = useAction()
  const [dirty, setDirty] = useState(false)
  const f = useForm(item, (v) => ({ type: rules.required('Choose what this is.'), title: rules.required('Write a title.'), ...(isQuestion(v.type) && { question: rules.required('Write the question.') }), ...(v.type === 'question-of-the-day' && { options: (o) => (o.split('\n').filter((l) => l.trim()).length >= 2 ? null : 'Write at least two options, one on each line.') }) }))
  const v = f.values
  const can = (n) => user.can.includes(n)
  const save = async (x) => {
    const options = x.options.split('\n').map((l) => l.trim()).filter(Boolean)
    const data = {
      title: x.title, summary: x.summary, text: x.text, chapter: x.chapter || null, related: x.related.split(',').map((s) => s.trim()).filter(Boolean),
      ...(x.type === 'glossary' && x.formula && { formula: x.formula, unit: x.unit, dims: x.dims }), ...(isQuestion(x.type) && { question: x.question, solution: x.solution }),
      ...(x.type === 'question-of-the-day' && { options, answer: Math.min(Math.max(Number(x.answer) || 1, 1), options.length) - 1 }), ...(x.type === 'answer' && { featured: x.featured }),
    }
    const r = await api('/admin/content', { id: record?.id, type: x.type, slug: x.slug || address(x.title), data })
    setDirty(false)
    if (record) await reload()
    else nav(`/admin/content/${r.id}`, { replace: true })
  }
  const step = (name) => act.run(async () => { await api(`/admin/content/${record.id}/step`, { step: name }); await Promise.all([reload(), refreshSite()]) })
  const s = record?.status
  return (
    <>
      <Head title={record ? 'Edit' : 'Write something new'}>{record && <>{label[s]}{record.reviewed_by && `. Approved by ${record.reviewed_by}`}{record.live && s !== 'published' && '. An earlier version is still public.'}</>}</Head>
      {record?.question_id && <Notice tone="warn" title="This answer comes from a student’s question">Write it in your own words. Leave out names, schools and anything else that could identify the student.</Notice>}
      <form className="form" noValidate onChange={() => setDirty(true)} onSubmit={f.submit(save)}>
        <Field as="select" label="What is it?" disabled={!!record || !!item.slug} {...f.text('type')}><option value="">Choose</option>{kinds.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Field>
        <Field label={v.type === 'faq' || v.type === 'answer' ? 'Question' : 'Title'} {...f.text('title')} />
        {v.type !== 'faq' && <Field label="Summary" hint="One or two sentences, shown in lists and in search results." {...f.text('summary')} />}
        {v.type === 'glossary' && <><Field label="Formula" optional hint="In TeX, for example \frac{v^2}{r}" {...f.text('formula')} />{v.formula && <Tex block>{v.formula}</Tex>}<div className="row"><Field label="SI unit" optional {...f.text('unit')} /><Field label="Dimensions" optional {...f.text('dims')} /></div></>}
        {isQuestion(v.type) && <Field as="textarea" rows="3" label="Question" {...f.text('question')} />}
        {v.type === 'question-of-the-day' && <><Field as="textarea" rows="4" label="Options" hint="One on each line." {...f.text('options')} /><Field label="Number of the correct option" inputMode="numeric" {...f.text('answer')} /></>}
        {isQuestion(v.type) && <Field as="textarea" rows="4" label="Solution" hint="One step on each line." {...f.text('solution')} />}
        {!isQuestion(v.type) && <><Field as="textarea" rows="12" label={v.type === 'faq' || v.type === 'answer' ? 'Answer' : 'Text'} hint="Leave a blank line between paragraphs. Formulas go between $ signs. Start a line with # for a heading, - for a list, ! for a condition and > for a worked example." {...f.text('text')} />
          {v.text.includes('$') && <details><summary>Preview the formulas</summary><p className="pre"><Rich>{v.text}</Rich></p></details>}</>}
        {v.type !== 'faq' && <>
          <Field as="select" label="Chapter" optional {...f.text('chapter')}><option value="">None</option>{chapters.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Field>
          <Field label="Related items" optional hint="Addresses separated by commas, for example kinetic-energy, normal-reaction." {...f.text('related')} />
        </>}
        {v.type === 'answer' && <Check label="Show among the featured questions" {...f.box('featured')} />}
        {v.type !== 'faq' && !record?.live && <Field label="Web address" optional hint={`Leave empty to use ${address(v.title) || 'the title'}.`} {...f.text('slug')} />}
        <Submit f={f}>Save draft</Submit>
      </form>
      {record && !dirty && (
        <div className="actions">
          {s === 'draft' && <Button kind="secondary" disabled={act.busy} onClick={() => step('submit')}>Send for review</Button>}
          {s === 'review' && can('review') && <Button kind="secondary" disabled={act.busy} onClick={() => step('approve')}>Approve</Button>}
          {(s === 'review' || s === 'approved') && can('review') && <Button kind="quiet" disabled={act.busy} onClick={() => step('return')}>Return to draft</Button>}
          {s === 'approved' && can('publish') && <Button kind="gold" disabled={act.busy} onClick={() => step('publish')}>Publish</Button>}
          {s !== 'archived' && can('publish') && <Button kind="quiet" disabled={act.busy} onClick={() => step('archive')}>Archive</Button>}
          {s === 'archived' && can('publish') && <Button kind="secondary" disabled={act.busy} onClick={() => step('restore')}>Bring back as a draft</Button>}
        </div>
      )}
      {act.problem}
      <Button kind="quiet" to="/admin/content">Back to the list</Button>
    </>
  )
}
const isQuestion = (t) => t === 'question-of-the-day' || t === 'challenges'
