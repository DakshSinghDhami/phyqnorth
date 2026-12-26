import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import Figure from '../components/figures.jsx'
import { Mcq } from '../components/Question.jsx'
import { Button, Compare, Empty, Faq, Field, More, Notice, PageHead, Rows, SaveButton, TypeCards, crumbSchema, useAction } from '../components/ui.jsx'
import { Rich, Tex } from '../lib/math.jsx'
import { byType, chapters, getChapter, getResource, getTopic, getType, levels, questionOfTheDay, resources, searchResources, topics, types } from '../data/resources.js'
import { api } from '../lib/api.js'
import { useStore } from '../lib/store.jsx'
import { NotFound } from './Institution.jsx'

const U = ['Physics Universe', '/physics-universe']
const levelName = { xi: 'Class XI', xii: 'Class XII' }

export const ResourceList = ({ items }) => <Rows items={items.map((x) => ({ to: x.path, title: x.title, text: x.summary }))} />

const chapterRows = (list) => list.map((c) => ({ to: `/physics-universe/chapters/${c.slug}`, title: c.name }))

function SearchBox({ initial = '' }) {
  const [q, setQ] = useState(initial)
  const nav = useNavigate()
  return (
    <form role="search" className="search" onSubmit={(e) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q.trim())}`) }}>
      <label className="sr" htmlFor="q">Search Physics Universe</label>
      <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a concept, formula or chapter" />
      <button className="btn btn-primary">Search</button>
    </form>
  )
}

export function UniverseHome() {
  return (
    <>
      <Seo title="Physics Universe | Free Physics Learning Resources" description="Explore Physics definitions, concepts, calculations, practice questions and study guidance for Class XI, XII and NEET." schema={crumbSchema([U])} />
      <PageHead title="Physics Universe" lede="Look up a definition, read a worked example or try a question. Public resources are free to read, and a free account lets you save them and ask questions."><SearchBox /></PageHead>
      <section className="wrap band">
        <h2 className="sr">Kinds of resource</h2>
        <TypeCards items={types.filter((t) => byType(t.id).length)} />
      </section>
      <section className="wrap band">
        <h2>Browse by class</h2>
        <p className="chips">{Object.entries(levels).map(([k, l]) => <Link key={k} to={`/physics-universe/${k}`}>{l.name}</Link>)}</p>
      </section>
      <section className="wrap band">
        <Faq items={[
          ['Browse by chapter', <span className="chips" key="c">{chapters.map((c) => <Link key={c.slug} to={`/physics-universe/chapters/${c.slug}`}>{c.name}</Link>)}</span>],
          ['Browse by topic', <span className="chips" key="t">{topics.map((t) => <Link key={t.slug} to={`/physics-universe/topics/${t.slug}`}>{t.name}</Link>)}</span>],
        ]} />
      </section>
    </>
  )
}

/** One of the six resource types. The glossary is alphabetical; other lists keep the editor's order. */
export function TypePage() {
  const { type } = useParams()
  const t = getType(type)
  const [chapter, setChapter] = useState('all')
  if (!t) return <NotFound />
  const all = byType(type)
  const items = all.filter((x) => chapter === 'all' || x.chapter === chapter)
  if (type === 'glossary') items.sort((a, b) => a.title.localeCompare(b.title))
  const present = chapters.filter((c) => all.some((x) => x.chapter === c.slug))
  const today = type === 'question-of-the-day' && questionOfTheDay()
  return (
    <>
      <Seo title={`${t.label} for NEET Physics | PhyQNorth`} description={t.intro} schema={crumbSchema([U, [t.label, `/physics-universe/${type}`]])} />
      <PageHead trail={[U]} title={t.label} lede={t.intro} />
      {today && <section className="wrap band"><div className="panel"><Mcq key={today.slug} item={today} /></div></section>}
      <section className="wrap band">
        {today && <h2>All questions</h2>}
        {all.length > 5 && (
          <div className="filters">
            <Field as="select" label="Chapter" value={chapter} onChange={(e) => setChapter(e.target.value)}><option value="all">All chapters</option>{present.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Field>
          </div>
        )}
        {items.length ? <ResourceList items={items} /> : <Empty action={<Button kind="secondary" to="/physics-universe">Browse Physics Universe</Button>}>Nothing has been published here yet.</Empty>}
      </section>
    </>
  )
}

function Grouped({ items }) {
  return types.map((t) => {
    const some = items.filter((x) => x.type === t.id)
    return some.length > 0 && <section key={t.id} className="wrap band"><h2>{t.label}</h2><ResourceList items={some} /></section>
  })
}

export function LevelPage({ level }) {
  const l = levels[level]
  const own = chapters.filter((c) => level === 'neet' || c.level === l.id)
  return (
    <>
      <Seo title={l.seo} description={l.intro} />
      <PageHead trail={[U]} title={l.name} lede={l.intro}>
        {level === 'neet' && <p className="small">Official syllabus: <a href="https://neet.nta.nic.in/">neet.nta.nic.in</a> and <a href="https://www.nmc.org.in/">nmc.org.in</a></p>}
      </PageHead>
      <section className="wrap band">
        <h2>Chapters</h2>
        <Rows items={chapterRows(own)} />
      </section>
    </>
  )
}

export function ChapterPage() {
  const c = getChapter(useParams().chapter)
  if (!c) return <NotFound />
  const own = topics.filter((t) => t.chapter === c.slug)
  return (
    <>
      <Seo title={`${c.name} Physics | PhyQNorth`} description={`Learn ${c.name} through definitions, explanations and practice questions.`} />
      <PageHead trail={[U, c.level === 'xi' ? ['Class XI', '/physics-universe/class-11'] : ['Class XII', '/physics-universe/class-12'], [c.name]]} title={c.name} lede={c.intro}>
        <p className="chips">{own.map((t) => <Link key={t.slug} to={`/physics-universe/topics/${t.slug}`}>{t.name}</Link>)}</p>
      </PageHead>
      <Grouped items={resources.filter((x) => x.chapter === c.slug)} />
    </>
  )
}

export function TopicPage() {
  const t = getTopic(useParams().topic)
  if (!t) return <NotFound />
  const c = getChapter(t.chapter)
  return (
    <>
      <Seo title={`${t.name} Physics | PhyQNorth`} description={`Learn ${t.name} through definitions, explanations and practice questions.`} />
      <PageHead trail={[U, [c.name, `/physics-universe/chapters/${c.slug}`], [t.name]]} title={t.name} lede={t.intro} />
      <Grouped items={resources.filter((x) => x.topic === t.slug)} />
    </>
  )
}

function Block({ b }) {
  if (b.p) return <p><Rich>{b.p}</Rich></p>
  if (b.h) return <h2>{b.h}</h2>
  if (b.eq) return <Tex block>{b.eq}</Tex>
  if (b.compare) return <Compare solutions={b.compare} />
  if (b.note) return <p className="condition"><strong>Condition.</strong> <Rich>{b.note}</Rich></p>
  if (b.list) return <ul className="bullets">{b.list.map((i) => <li key={i}><Rich>{i}</Rich></li>)}</ul>
  if (b.cases) return <div className="table-scroll"><table className="cases"><thead><tr><th scope="col">Lift</th><th scope="col">Effective gravity</th><th scope="col">Time period</th></tr></thead><tbody>{b.cases.map(([n, g, T]) => <tr key={n}><th scope="row">{n}</th><td><Tex>{g}</Tex></td><td><Tex>{T}</Tex></td></tr>)}</tbody></table></div>
  if (b.example) return <section className="example"><h2>Worked example</h2><p>{b.example}</p><ol>{b.steps.map((s) => <li key={s}><Rich>{s}</Rich></li>)}</ol></section>
  return null
}

function Challenge({ item }) {
  const { user, attempts, refresh } = useStore()
  const [text, setText] = useState('')
  const [show, setShow] = useState(false)
  const send = useAction()
  const mine = attempts.find((a) => a.slug === item.slug)
  return (
    <>
      <p className="big">{item.question}</p>
      {mine ? <Notice tone="good" title="Your reasoning has been saved."><p>{mine.text}</p>{mine.feedback && <p><b>Feedback:</b> {mine.feedback}</p>}</Notice>
        : user ? (
          <form className="form" onSubmit={(e) => { e.preventDefault(); send.run(async () => { await api('/challenges', { slug: item.slug, text }); await refresh() }) }}>
            <Field as="textarea" rows="5" label="Your reasoning" hint="Write the steps, not only the final answer." value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-primary" disabled={!text.trim() || send.busy}>Submit reasoning</button>
            {send.problem}
          </form>
        ) : <p><Link to="/login" state={{ from: item.path }}>Sign in</Link> or <Link to="/register" state={{ from: item.path }}>create a free account</Link> to submit your reasoning.</p>}
      <Button kind="secondary" aria-expanded={show} onClick={() => setShow(!show)}>{show ? 'Hide solution' : 'Show solution'}</Button>
      {show && <div className="solution"><h2>Solution</h2><ol>{item.solution.map((s) => <li key={s}><Rich>{s}</Rich></li>)}</ol></div>}
    </>
  )
}

export function ResourcePage() {
  const { type, slug } = useParams()
  const x = getResource(slug)
  if (!x || x.type !== type) return <NotFound />
  const t = getType(type)
  const c = getChapter(x.chapter)
  const related = x.related.map(getResource).filter(Boolean)
  const trail = [U, [t.label, `/physics-universe/${type}`], [x.title, x.path]]
  return (
    <>
      <Seo title={x.title} description={x.summary} schema={[crumbSchema(trail), { '@context': 'https://schema.org', '@type': 'Article', headline: x.title, description: x.summary, publisher: { '@type': 'Organization', name: 'PhyQNorth' } }]} />
      <PageHead trail={[trail[0], trail[1], [x.title]]} title={x.title} lede={type === 'question-of-the-day' || type === 'challenges' ? undefined : x.summary}>
        <p className="small">{[levelName[x.level], x.reviewedBy ? `Reviewed by ${x.reviewedBy}` : 'Draft, academic review pending'].filter(Boolean).join('. ')}</p>
      </PageHead>
      <article className="wrap band" key={x.slug}>
        <div className="stack">
          {x.formula && (
            <div className="formula">
              <Tex block>{x.formula}</Tex>
              {x.formulaNote && <p>{x.formulaNote}</p>}
              <dl><div><dt>SI unit</dt><dd>{x.unit}</dd></div><div><dt>Dimensions</dt><dd>{x.dims}</dd></div></dl>
            </div>
          )}
          {type === 'question-of-the-day' && <Mcq item={x} />}
          {type === 'challenges' && <Challenge item={x} />}
          {x.figure && <Figure id={x.figure} />}
          {x.body?.map((b, i) => <Block key={i} b={b} />)}
          <SaveButton slug={x.slug} />
        </div>
      </article>
      {(related.length > 0 || c) && (
        <section className="wrap band">
          <h2>Keep going</h2>
          <Rows items={[...related.map((r) => ({ to: r.path, title: r.title, text: getType(r.type).one })), ...(c ? [{ to: `/physics-universe/chapters/${c.slug}`, title: c.name, text: 'Chapter' }] : [])]} />
        </section>
      )}
    </>
  )
}

export function SearchPage() {
  const [params] = useSearchParams()
  const q = (params.get('q') || '').trim()
  const found = searchResources(q)
  return (
    <>
      <Seo title="Search Physics Universe" noindex />
      <PageHead trail={[U]} title="Search"><SearchBox key={q} initial={q} /></PageHead>
      <section className="wrap band" aria-live="polite">
        {q && found.length > 0 && <><h2>{found.length} {found.length === 1 ? 'result' : 'results'} for “{q}”</h2><ResourceList items={found} /></>}
        {q && found.length === 0 && <Empty action={<Button kind="secondary" to="/physics-universe">Browse by chapter</Button>}>No results found for “{q}”. Try a shorter term or browse by chapter.</Empty>}
        {!q && <><h2>Browse by chapter</h2><Rows items={chapterRows(chapters)} /></>}
      </section>
    </>
  )
}
