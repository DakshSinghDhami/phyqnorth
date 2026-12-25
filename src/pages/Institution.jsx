import Seo from '../components/Seo.jsx'
import Figure from '../components/figures.jsx'
import { Button, Faq, More, Notice, PageHead, crumbSchema } from '../components/ui.jsx'
import { Link } from 'react-router-dom'
import { Tex } from '../lib/math.jsx'
import { offerings, priceRange } from '../data/catalogue.js'
import { faqs } from '../data/faqs.js'
import { legal } from '../data/legal.js'
import { footerNav, legalNav, mainNav, site } from '../data/site.js'
import { chapters, resources, topics } from '../data/resources.js'

export function About() {
  return (
    <>
      <Seo title="About PhyQNorth | Physics Learning for NEET" description="Learn about PhyQNorth, its focus on Physics education and its approach to conceptual clarity and efficient problem solving." />
      <PageHead cover trail={[['About PhyQNorth']]} title="Physics deserves a method of its own"
        lede="Physics asks you to move between words, diagrams, equations and numbers. PhyQNorth is a specialised education initiative built around that process, with NEET Physics at the centre." />
      <div className="wrap band translate">
        <div><h2>Words</h2><p>A car goes around a bend at 10 m/s. The bend has a radius of 20 m. What is its acceleration?</p></div>
        <div><h2>Diagram</h2><svg viewBox="0 0 160 110" role="img" aria-label="A car on a circular bend with an arrow pointing to the centre"><path d="M20 100A62 62 0 0 1 144 100" className="path" /><line x1="82" y1="38" x2="82" y2="82" className="mini-vec" /><path d="m76 80 6 12 6-12z" className="mini-head" /><circle cx="82" cy="38" r="7" className="bob" /></svg></div>
        <div><h2>Equation</h2><p className="tex-big"><Tex>{String.raw`a = \frac{v^2}{r}`}</Tex></p></div>
        <div><h2>Number</h2><p className="tex-big">5 m/s²</p><p>towards the centre</p></div>
      </div>
      <div className="wrap band prose-grid">
        <section><h2>Our purpose</h2><p>We want students to understand the physical situation before reaching for a formula. A student who can explain why an equation applies is better placed to recognise the same principle in an unfamiliar question.</p></section>
        <section><h2>Our vision</h2><p>To develop a dependable academic resource for students learning Physics and preparing for competitive medical entrance examinations.</p></section>
        <section><h2>Our mission</h2><p>Make explanations clear, organise practice around concepts and teach efficient calculations with their conditions of validity. Offer students a choice of learning resources suited to their needs.</p></section>
        <section><h2>Our commitment</h2><p>We aim to communicate programme details and prices clearly, correct academic errors when identified and avoid promises of guaranteed examination outcomes.</p></section>
      </div>
      <div className="wrap actions end">
        <Button to="/about/agarwal-sir">Meet Agarwal Sir</Button>
        <Button kind="secondary" to="/about/academic-philosophy">Our Academic Philosophy</Button>
      </div>
    </>
  )
}

export function Founder() {
  return (
    <>
      <Seo title="J. K. Agarwal | Founder of PhyQNorth" description="Meet J. K. Agarwal, engineering graduate and postgraduate from IIT Roorkee, ISB PGPMAX alumnus and author of Physics study notes."
        schema={{ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: 'J. K. Agarwal', jobTitle: 'Founder and academic mentor' } }} />
      <PageHead cover trail={[['About PhyQNorth', '/about'], ['Meet Agarwal Sir']]} title="J. K. Agarwal" lede="Founder and academic mentor. Agarwal Sir combines an engineering education with experience in government and corporate organisations." />
      <div className="wrap band with-side">
        <div className="prose">
          <p>His interest in Physics led him to develop study notes for students preparing for school examinations and competitive entrance tests.</p>
          <h2>From engineering to Physics education</h2>
          <p>Engineering requires a disciplined approach to physical quantities, assumptions and calculations. That perspective informs the PhyQNorth approach: understand the situation, establish the relationship and simplify the calculation where possible.</p>
          <h2>Academic work</h2>
          <p>His Physics notes were developed for Class XI and XII learners and competitive examination aspirants. He has also offered guidance and counselling for students facing financial challenges.</p>
          <h2>A message to students</h2>
          <p className="big">Start with the question you find difficult. Identify what you know, what you need to find and which physical law connects them. With practice, this habit can make unfamiliar problems more manageable.</p>
          <div className="actions">
            <Button to="/ask-agarwal-sir">Ask Agarwal Sir</Button>
            <Button kind="secondary" to="/about/academic-philosophy">Explore the academic philosophy</Button>
          </div>
        </div>
        <aside>
          {site.founderPhoto && <img className="portrait" src={site.founderPhoto} alt="J. K. Agarwal" />}
          <h2>Education and background</h2>
          <dl className="facts">
            <div><dt>IIT Roorkee</dt><dd>B.Tech and M.Tech, with postgraduate study in civil engineering</dd></div>
            <div><dt>Indian School of Business, Hyderabad</dt><dd>PGPMAX</dd></div>
            <div><dt>Experience</dt><dd>More than three decades in professional roles</dd></div>
          </dl>
          <p className="small">References to institutions do not imply endorsement.</p>
        </aside>
      </div>
    </>
  )
}

export function Philosophy() {
  return (
    <>
      <Seo title="Understand Physics and Solve Faster | PhyQNorth" description="Explore a Physics learning method based on conceptual clarity, diagrams, efficient calculations and NEET application." />
      <PageHead cover trail={[['About PhyQNorth', '/about'], ['Academic Philosophy']]} title="Understand Better. Solve Faster." lede="A good solution begins before the arithmetic. Read the question, identify the system and decide which law applies." />
      <section className="wrap band beside">
        <div><h2>Make the concept visible</h2><p>Draw a free body diagram for forces, mark directions for vectors and label circuit nodes before writing equations.</p><p>Move the slider and watch the normal reaction shrink as the incline gets steeper, while the weight stays the same.</p></div>
        <Figure id="incline" />
      </section>
      <section className="wrap band beside">
        <div><h2>Simplify with care</h2><p>If a quantity doubles, ask whether the answer doubles, halves or changes by a square. Proportional reasoning can avoid repeated substitution when other variables remain constant.</p><p>For a fixed mass, kinetic energy is proportional to the square of speed. Doubling speed makes kinetic energy four times as large. No numerical substitution is necessary.</p></div>
        <Figure id="ratio" />
      </section>
      <section className="wrap band split-head">
        <h2>Check before moving on</h2>
        <p>Check units, signs and whether the answer is physically reasonable. Practise under time limits only after you understand the method.</p>
      </section>
      <div className="wrap actions end">
        <Button to="/physics-universe/faster-calculations">Try Faster Calculations</Button>
        <Button kind="secondary" to="/academic-offerings">Explore Academic Offerings</Button>
      </div>
    </>
  )
}

export function Parents() {
  const guide = [
    ['A concept is unclear', 'They cannot say why a formula applies.', 'Fundamental Physics is intended for building foundations.', 'fundamental-physics'],
    ['They need a guided plan', 'They know some chapters and want structured preparation.', 'The NEET Physics Course offers guided preparation.', 'neet-physics-course'],
    ['They run out of time', 'They can solve the question, but not quickly.', 'The Test Series is intended for practice.', 'neet-test-series'],
    ['They study well alone', 'They want something reliable to return to.', 'Notes provide a reference for independent study.', 'digital-notes'],
  ]
  return (
    <>
      <Seo title="Parent Corner | NEET Physics Guidance | PhyQNorth" description="Understand Physics learning options, fees and academic approach before choosing support for your child." />
      <PageHead cover trail={[['Parent Corner']]} title="Supporting your child’s Physics preparation" lede="A student may need help understanding a concept, applying it to questions or managing time. These difficulties call for different kinds of practice." />
      <section className="wrap band">
        <div className="split-head"><h2>Choose support thoughtfully</h2><p>Ask your child which part of a recent question was difficult before choosing a programme.</p></div>
        <ul className="offer-rows">
          {guide.map(([when, sign, what, id]) => {
            const o = offerings.find((x) => x.id === id)
            return <li key={id}><Link to={o.notes ? '/academic-offerings/physics-notes' : o.path}><h3>{when}</h3><p>{sign} {what}</p><span className="row-price">{priceRange(o)}<small>+ GST</small></span></Link></li>
          })}
        </ul>
      </section>
      <div className="wrap band prose-grid">
        <section><h2>Know what you are paying for</h2><p>Each offering has a separate price. Review the schedule, deliverables, GST, access terms and applicable delivery charges before purchasing.</p><More to="/academic-offerings">See all fees</More></section>
        <section><h2>Stay involved without adding pressure</h2><p>Discuss what your child learned from a test rather than focusing only on marks. Encourage a regular study routine and time to revisit mistakes.</p></section>
      </div>
      <section className="wrap band pair">
        <h2>Questions parents ask</h2>
        <Faq items={[
          ['Is there a separate parent account?', 'No separate parent dashboard is planned at launch.'],
          ['Can I ask about fees before enrolling?', 'Yes, use Contact Us.'],
          ['Can I pay for my child?', 'Yes. The enrolment form asks for the student and the payer separately.'],
          ['Do you guarantee a rank or a score?', 'No. Examination outcomes depend on many factors, including preparation and performance.'],
        ]} />
      </section>
      <div className="wrap actions end">
        <Button to="/contact?type=parent">Request Guidance</Button>
        <Button kind="secondary" to="/academic-offerings">Compare Academic Offerings</Button>
      </div>
    </>
  )
}

export function FaqPage() {
  return (
    <>
      <Seo title="PhyQNorth FAQs | Courses, Fees and Access" description="Find answers about Physics courses, notes, tests, registration, payments and support." schema={crumbSchema([['FAQs']])} />
      <PageHead trail={[['FAQs']]} title="Frequently asked questions" />
      {faqs.map((g) => (
        <section key={g.group} className="wrap band pair"><h2>{g.group}</h2><Faq items={g.items} /></section>
      ))}
      <div className="wrap actions end"><Button to="/contact">Contact Us</Button></div>
    </>
  )
}

export function Legal({ slug }) {
  const page = legal[slug]
  return (
    <>
      <Seo title={page.title} description={page.description} noindex={site.preview} />
      <PageHead trail={[[page.title]]} title={page.title} />
      <div className="wrap band prose">
        {site.preview && <Notice tone="warn" title="Draft for legal review">This text is an introduction supplied by the client, not a complete policy. It needs approval before launch.</Notice>}
        {page.paras.map((p) => <p key={p}>{p}</p>)}
        <More to="/contact">Contact Us</More>
      </div>
    </>
  )
}

export function Sitemap() {
  const groups = [
    ...mainNav.filter((i) => i.children).map((i) => [i.label, i.children.filter((c) => !['Compare all offerings', 'Browse everything'].includes(c.label)).map((c) => [c.label, c.to])]),
    ['Physics Notes', [['Digital Physics Notes', '/academic-offerings/physics-notes/digital'], ['Printed Physics Notes', '/academic-offerings/physics-notes/printed']]],
    ['Browse by class', [['Class XI', '/physics-universe/class-11'], ['Class XII', '/physics-universe/class-12'], ['NEET', '/physics-universe/neet']]],
    ['Chapters', chapters.map((c) => [c.name, `/physics-universe/chapters/${c.slug}`])],
    ['Topics', topics.map((t) => [t.name, `/physics-universe/topics/${t.slug}`])],
    ['Resources', resources.map((r) => [r.title, r.path])],
    [footerNav[3].title, footerNav[3].links.filter(([, to]) => !to.startsWith('/student')).concat([['Parent Corner', '/parent-corner'], ['Contact Us', '/contact']])],
    ['Policies', legalNav.slice(0, 5)],
  ]
  return (
    <>
      <Seo title="Sitemap" description="Find institutional pages, academic offerings, learning resources and student services." />
      <PageHead trail={[['Sitemap']]} title="Explore the website" lede="Find institutional pages, academic offerings, learning resources and student services." />
      <div className="wrap band sitemap">
        {groups.map(([title, links]) => <section key={title}><h2>{title}</h2><ul>{links.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul></section>)}
      </div>
    </>
  )
}

export function NotFound() {
  return (
    <>
      <Seo title="Page not found" noindex />
      <PageHead title="Page not found" lede="The page may have moved. Return Home or search Physics Universe." />
      <div className="wrap actions end"><Button to="/">Return Home</Button><Button kind="secondary" to="/search">Search Physics Universe</Button></div>
    </>
  )
}
