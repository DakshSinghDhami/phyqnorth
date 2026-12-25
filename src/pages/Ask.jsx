import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import Figure from '../components/figures.jsx'
import { Button, Check, Empty, Faq, Field, More, Notice, PageHead, rules, useForm } from '../components/ui.jsx'
import { Rich } from '../lib/math.jsx'
import { answers, chapters, getChapter, getResource } from '../data/resources.js'
import { offerings } from '../data/catalogue.js'
import { site } from '../data/site.js'
import { useStore } from '../lib/store.jsx'
import { NotFound } from './Institution.jsx'
import { ResourceList } from './Universe.jsx'

const A = ['Ask Agarwal Sir', '/ask-agarwal-sir']

function AnswerList({ items }) {
  return (
    <ul className="res-list">
      {items.map((x) => <li key={x.slug}><Link to={`/ask-agarwal-sir/answers/${x.slug}`}><h3>{x.title}</h3><p>{x.short}</p><span className="res-meta">{getChapter(x.chapter).name}{x.sample && ', editorial example'}</span></Link></li>)}
    </ul>
  )
}

export function AskHome() {
  return (
    <>
      <Seo title="Ask Agarwal Sir | Physics Doubts and Answers | PhyQNorth" description="Explore published Physics answers and register to submit a specific academic doubt." />
      <PageHead cover trail={[[A[0]]]} title="Stuck on a Physics question?" lede="Tell us where your reasoning stops. A clear question helps us understand whether you need help with a concept, a diagram or a calculation.">
        <div className="actions"><Button to="/ask-agarwal-sir/submit">Submit a Question</Button><Button kind="secondary" to="/ask-agarwal-sir/answers">Browse Answers</Button></div>
      </PageHead>
      <section className="wrap band pair">
        <div><h2>Browse before asking</h2><p>Search published answers and featured questions. You may find an explanation that addresses the same difficulty.</p><More to="/ask-agarwal-sir/featured">Featured Questions</More></div>
        <AnswerList items={answers} />
      </section>
      <section className="wrap band pair">
        <h2>What makes a question clear</h2>
        <div className="qa-compare">
          <div><h3>Hard to answer</h3><p>“I don’t understand lifts. Please explain.”</p></div>
          <div><h3>Easy to answer</h3><p>“A lift moves up but slows down. I wrote N = m(g + a) and the answer is m(g − a). Which direction should I use for a?”</p></div>
        </div>
      </section>
      <section className="wrap band pair">
        <h2>Questions students ask</h2>
        <Faq items={[['Can I ask without paying?', 'Yes, after free registration, subject to submission limits.'], ['Who sees my question?', 'Suitable answers may be published after moderation and appropriate consent. You choose this separately on the form.'], ['Do paid students get priority?', 'Yes. Paid students receive priority.']]} />
      </section>
    </>
  )
}

export function Answers({ featured }) {
  const [q, setQ] = useState('')
  const [chapter, setChapter] = useState('all')
  const all = featured ? answers.filter((a) => a.featured) : answers
  const items = all.filter((a) => (chapter === 'all' || a.chapter === chapter) && `${a.title} ${a.short}`.toLowerCase().includes(q.trim().toLowerCase()))
  const title = featured ? 'Featured Physics questions' : 'Physics questions and answers'
  return (
    <>
      <Seo title={title} description={featured ? 'Explore selected questions that illustrate useful reasoning or common misconceptions.' : 'Search published explanations by keyword, class or chapter.'} />
      <PageHead trail={[A, [featured ? 'Featured questions' : 'Answers']]} title={title} lede={featured ? 'Explore selected questions that illustrate useful reasoning or common misconceptions.' : 'Search published explanations by keyword or chapter.'} />
      <section className="wrap band">
        {!featured && (
          <div className="filters">
            <Field label="Keyword" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
            <Field as="select" label="Chapter" value={chapter} onChange={(e) => setChapter(e.target.value)}><option value="all">All chapters</option>{chapters.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Field>
          </div>
        )}
        {items.length ? <AnswerList items={items} /> : <Empty action={<Button to="/ask-agarwal-sir/submit">Submit a question</Button>}>No matching answers. Try another term or submit a question.</Empty>}
      </section>
    </>
  )
}

export function AnswerPage() {
  const x = answers.find((a) => a.slug === useParams().slug)
  if (!x) return <NotFound />
  return (
    <>
      <Seo title={x.title} description={x.short} />
      <PageHead trail={[A, ['Answers', '/ask-agarwal-sir/answers'], [x.title]]} title={x.title} lede={x.short}>
        {x.sample && <p className="small">This is an editorial example, not a question from a student.</p>}
      </PageHead>
      <article className="wrap band with-side with-fig">
        <div className="prose">{x.body.map((p) => <p key={p}><Rich>{p}</Rich></p>)}<h2>Related</h2><ResourceList items={x.related.map(getResource)} /></div>
        <aside><Figure id={x.figure} /></aside>
      </article>
    </>
  )
}

export function AskForm() {
  const { user, owned, questions, ask } = useStore()
  const [sent, setSent] = useState(null)
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState(null)
  const f = useForm({ level: '', chapter: '', question: '', attempt: '', publish: false }, () => ({
    level: rules.required('Choose your class.'),
    chapter: rules.required('Choose a chapter, or “Not sure”.'),
    question: (v) => (v.trim().length >= 15 ? null : 'Describe the question in a little more detail.'),
    attempt: rules.required('Show what you tried, even if it is only the first step.'),
  }))
  const paid = owned.length > 0
  const open = questions.filter((q) => q.status !== 'Answered').length
  const full = !paid && open >= site.questionLimits.registered

  const pickFile = (e) => {
    const x = e.target.files[0]
    setFileError(null)
    setFile(null)
    if (!x) return
    if (!site.attachment.types.includes(x.type)) { setFileError('Attach a JPG, PNG or PDF file.'); e.target.value = '' }
    else if (x.size > site.attachment.maxBytes) { setFileError('Attach a file smaller than 5 MB.'); e.target.value = '' }
    else setFile(x)
  }

  return (
    <>
      <Seo title="Submit a Physics question" noindex />
      <PageHead trail={[A, ['Submit a question']]} title="Submit a Physics question" lede="Choose your class and topic. Describe the question, show what you tried and explain where you got stuck." />
      <div className="wrap band narrow">
        {sent ? (
          <Notice tone="good" title="Your question has been received." role="status">
            <p>Reference: {sent}. Check My Questions for updates.</p>
            <div className="actions"><Button to="/student/my-questions">My Questions</Button><Button kind="secondary" to="/ask-agarwal-sir/answers">Browse Answers</Button></div>
          </Notice>
        ) : !user ? (
          <Notice title="Sign in to ask a question">
            <p>Registration is free. You will come straight back to this form.</p>
            <div className="actions"><Link className="btn btn-primary" to="/register" state={{ from: '/ask-agarwal-sir/submit' }}>Create account</Link><Link className="btn btn-secondary" to="/login" state={{ from: '/ask-agarwal-sir/submit' }}>Sign in</Link></div>
          </Notice>
        ) : full ? (
          <Notice title={`You have ${open} open questions`}><p>Free accounts can have {site.questionLimits.registered} open questions at a time. You can ask another when one is answered.</p><Button to="/student/my-questions">My Questions</Button></Notice>
        ) : (
          <form className="form" noValidate onSubmit={f.submit((v) => setSent(ask({ ...v, priority: paid, attachment: file && file.name })))}>
            <div className="row">
              <Field as="select" label="Class" {...f.text('level')}><option value="">Choose</option><option value="xi">Class XI</option><option value="xii">Class XII</option><option value="repeat">Preparing after Class XII</option></Field>
              <Field as="select" label="Chapter" {...f.text('chapter')}><option value="">Choose</option>{chapters.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}<option>Another chapter</option><option>Not sure</option></Field>
            </div>
            <Field as="textarea" rows="5" label="Your question" hint="Do not include personal information." {...f.text('question')} />
            <Field as="textarea" rows="4" label="What you tried, and where you got stuck" {...f.text('attempt')} />
            <Field type="file" label="Image or PDF" optional hint="JPG, PNG or PDF, up to 5 MB. Only attach material you have permission to share." accept=".jpg,.jpeg,.png,.pdf" onChange={pickFile} error={fileError} />
            <Check label="You may publish this question and its answer without my name. This is optional and does not affect your answer." {...f.box('publish')} />
            <button className="btn btn-primary">Submit question</button>
          </form>
        )}
      </div>
    </>
  )
}

const categories = [
  ['programme', 'Programme information'], ['guidance', 'Guidance on choosing an offering'], ['parent', 'Parent enquiry'],
  ['payment', 'Payment or order'], ['technical', 'Technical problem'], ['general', 'Something else'],
]

export function Contact() {
  const [params] = useSearchParams()
  const { user, enquire, order } = useStore()
  const [sent, setSent] = useState(null)
  const asked = params.get('type')
  const f = useForm(
    { name: user?.name || '', email: user?.email || '', mobile: user?.mobile || '', category: categories.some(([k]) => k === asked) ? asked : '', status: '', offering: params.get('offering') || '', orderRef: asked === 'payment' && order ? order.id : '', issue: '', message: '', consent: false },
    () => ({ name: rules.required('Enter your full name.'), email: rules.email, mobile: rules.mobile, category: rules.required('Choose the category that fits best.'), message: rules.required('Tell us how we can help.'), consent: rules.ticked('Tick this box so that we can contact you about the enquiry.') }),
  )
  const cat = f.values.category
  const academic = ['programme', 'guidance', 'parent'].includes(cat)
  const { contact } = site
  return (
    <>
      <Seo title="Contact PhyQNorth | Programme and Student Support" description="Contact PhyQNorth for programme information, parent guidance, payment, order and technical support." />
      <PageHead trail={[['Contact Us']]} title="How can we help?" lede="Choose the enquiry category that best describes your request. Include enough information for us to understand the issue." />
      <div className="wrap band with-side">
        {sent ? (
          <Notice tone="good" title="Your enquiry has been received." role="status"><p>Reference: {sent}. Your enquiry is recorded for review.</p><Button kind="secondary" to="/">Return Home</Button></Notice>
        ) : (
          <form className="form" noValidate onSubmit={f.submit((v) => setSent(enquire(v)))}>
            <Field as="select" label="Enquiry category" {...f.text('category')}><option value="">Choose</option>{categories.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Field>
            <Field label="Full name" autoComplete="name" {...f.text('name')} />
            <div className="row">
              <Field label="Email" type="email" autoComplete="email" {...f.text('email')} />
              <Field label="Mobile number" type="tel" autoComplete="tel" {...f.text('mobile')} />
            </div>
            {academic && (
              <div className="row">
                <Field as="select" label={cat === 'parent' ? 'Your child’s class' : 'Academic status'} optional {...f.text('status')}><option value="">Choose</option><option>Class XI</option><option>Class XII</option><option>Preparing after Class XII</option><option>Other</option></Field>
                <Field as="select" label="Offering of interest" optional {...f.text('offering')}><option value="">Not decided</option>{offerings.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Field>
              </div>
            )}
            {cat === 'payment' && <Field label="Order reference" optional hint="It starts with PQN." {...f.text('orderRef')} />}
            {cat === 'technical' && <Field as="select" label="Type of problem" optional {...f.text('issue')}><option value="">Choose</option><option>Signing in</option><option>Opening a resource</option><option>Joining a class</option><option>Something on the website</option></Field>}
            <Field as="textarea" rows="5" label="Message" hint="Do not share passwords, OTPs or card details." {...f.text('message')} />
            <Check label="I agree to be contacted about this enquiry." {...f.box('consent')} />
            <p className="small">Read our <Link to="/privacy-policy">Privacy Policy</Link> for information about how enquiry details are handled.</p>
            <button className="btn btn-primary">Submit Enquiry</button>
          </form>
        )}
        <aside>
          {(contact.phone || contact.email || contact.address) && <><h2>Reach us directly</h2>{Object.values(contact).filter(Boolean).map((c) => <p key={c}>{c}</p>)}</>}
          <h2>Physics doubts</h2><p>For a question about Physics itself, use Ask Agarwal Sir.</p><More to="/ask-agarwal-sir">Ask Agarwal Sir</More>
          <h2>Already a student?</h2><p>Sign in to raise a request about an order or your access.</p><More to="/student/support">Student Support</More>
        </aside>
      </div>
    </>
  )
}
