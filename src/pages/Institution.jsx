import Seo from '../components/Seo.jsx'
import Story from '../components/Story.jsx'
import { Button, Faq, More, Notice, PageHead, Rows, crumbSchema } from '../components/ui.jsx'
import { Link } from 'react-router-dom'
import { getOffering, offerings } from '../data/catalogue.js'
import { faqs } from '../data/faqs.js'
import { legal } from '../data/legal.js'
import { legalNav, site } from '../data/site.js'
import { chapters, levels, resources, topics, types } from '../data/resources.js'

export function About() {
  return (
    <>
      <Seo title="About PhyQNorth | Physics Learning for NEET" description="Learn about PhyQNorth, its focus on Physics education and its approach to conceptual clarity and efficient problem solving." />
      <PageHead title="Physics deserves a method of its own"
        lede="Physics asks you to move between words, diagrams, equations and numbers. PhyQNorth is a specialised education initiative built around that process, with NEET Physics at the centre." />
      <div className="wrap band stack">
        <h2>Our purpose</h2>
        <p>We want students to understand the physical situation before reaching for a formula. A student who can explain why an equation applies is better placed to recognise the same principle in an unfamiliar question.</p>
        <h2>Our vision</h2>
        <p>To develop a dependable academic resource for students learning Physics and preparing for competitive medical entrance examinations.</p>
        <h2>Our mission</h2>
        <p>Make explanations clear, organise practice around concepts and teach efficient calculations with their conditions of validity. Offer students a choice of learning resources suited to their needs.</p>
        <h2>Our commitment</h2>
        <p>We aim to communicate programme details and prices clearly, correct academic errors when identified and avoid promises of guaranteed examination outcomes.</p>
      </div>
      <div className="wrap band">
        <Rows items={[
          { to: '/about/agarwal-sir', title: 'Meet Agarwal Sir', text: 'Founder and academic mentor' },
          { to: '/about/philosophy', title: 'Our Academic Philosophy', text: 'Understand Better. Solve Faster.' },
        ]} />
      </div>
    </>
  )
}

export function Founder() {
  return (
    <>
      <Seo title="J. K. Agarwal | Founder of PhyQNorth" description="Meet J. K. Agarwal, engineering graduate and postgraduate from IIT Roorkee, ISB PGPMAX alumnus and author of Physics study notes."
        schema={{ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: 'J. K. Agarwal', jobTitle: 'Founder and academic mentor' } }} />
      <PageHead trail={[['About Us', '/about']]} title="Meet Agarwal Sir" lede="J. K. Agarwal is the founder and academic mentor of PhyQNorth. He combines an engineering education with experience in government and corporate organisations." />
      <div className="wrap band stack">
        {site.founderPhoto && <img className="portrait" src={site.founderPhoto} alt="J. K. Agarwal" />}
        <dl className="facts">
          <div><dt>IIT Roorkee</dt><dd>B.Tech and M.Tech, with postgraduate study in civil engineering</dd></div>
          <div><dt>ISB Hyderabad</dt><dd>PGPMAX, Indian School of Business</dd></div>
          <div><dt>Experience</dt><dd>More than three decades in professional roles</dd></div>
        </dl>
        <p className="small">References to institutions do not imply endorsement.</p>
        <h2>From engineering to Physics education</h2>
        <p>His interest in Physics led him to develop study notes for students preparing for school examinations and competitive entrance tests. Engineering requires a disciplined approach to physical quantities, assumptions and calculations. That perspective informs the PhyQNorth approach: understand the situation, establish the relationship and simplify the calculation where possible.</p>
        <h2>Academic work</h2>
        <p>His Physics notes were developed for Class XI and XII learners and competitive examination aspirants. He has also offered guidance and counselling for students facing financial challenges.</p>
        <h2>A message to students</h2>
        <p>Start with the question you find difficult. Identify what you know, what you need to find and which physical law connects them. With practice, this habit can make unfamiliar problems more manageable.</p>
        <Button to="/ask-agarwal-sir">Ask Agarwal Sir</Button>
      </div>
    </>
  )
}

export function Philosophy() {
  return (
    <>
      <Seo title="Understand Physics and Solve Faster | PhyQNorth" description="Explore a Physics learning method based on conceptual clarity, diagrams, efficient calculations and NEET application." />
      <PageHead trail={[['About Us', '/about']]} title="Understand Better. Solve Faster." lede="A good solution begins before the arithmetic. Speed should follow understanding, not replace it." />
      <section className="wrap band">
        <h2>A car goes around a bend. If its speed doubles, what happens to its acceleration?</h2>
        <Story />
      </section>
      <div className="wrap band stack">
        <h2>When Physics takes too much time</h2>
        <p>You may recognise a formula yet struggle to decide which values to use. Or you may solve a question correctly but spend too long on arithmetic. Both problems can be addressed through deliberate practice.</p>
        <p>Practise under time limits only after you understand the method.</p>
        <Button to="/physics-universe/faster-calculations">Try Faster Calculations</Button>
      </div>
    </>
  )
}

export function Parents() {
  const guide = [
    ['A concept is unclear', 'Fundamental Physics is intended for building foundations.', 'fundamental-physics'],
    ['They need a guided plan', 'The NEET Physics Course offers guided preparation.', 'neet-physics-course'],
    ['They run out of time', 'The Test Series is intended for practice.', 'neet-test-series'],
    ['They study well alone', 'Notes provide a reference for independent study.', 'digital-notes'],
  ]
  return (
    <>
      <Seo title="Parent Corner | NEET Physics Guidance | PhyQNorth" description="Understand Physics learning options, fees and academic approach before choosing support for your child." />
      <PageHead title="Supporting your child’s Physics preparation" lede="Ask your child which part of a recent question was difficult. Different difficulties call for different kinds of practice." />
      <section className="wrap band">
        <h2>What does your child need?</h2>
        <Rows items={guide.map(([title, text, id]) => { const o = getOffering(id); return { to: o.notes ? '/offerings/physics-notes' : o.path, title, text } })} />
      </section>
      <div className="wrap band stack">
        <h2>Know what you are paying for</h2>
        <p>Each offering has a separate price. Review the schedule, deliverables, GST, access terms and applicable delivery charges before purchasing.</p>
        <h2>Stay involved without adding pressure</h2>
        <p>Discuss what your child learned from a test rather than focusing only on marks. Encourage a regular study routine and time to revisit mistakes.</p>
      </div>
      <section className="wrap band">
        <h2>Questions parents ask</h2>
        <Faq items={[
          ['Is there a separate parent account?', 'No separate parent dashboard is planned at launch.'],
          ['Can I ask about fees before enrolling?', 'Yes, use Contact Us.'],
          ['Can I pay for my child?', 'Yes. The enrolment form asks for the student and the payer separately.'],
          ['Do you guarantee a rank or a score?', 'No. Examination outcomes depend on many factors, including preparation and performance.'],
        ]} />
      </section>
      <div className="wrap band"><Button to="/contact?type=parent">Request Guidance</Button></div>
    </>
  )
}

export function FaqPage() {
  return (
    <>
      <Seo title="PhyQNorth FAQs | Courses, Fees and Access" description="Find answers about Physics courses, notes, tests, registration, payments and support." schema={crumbSchema([['FAQs']])} />
      <PageHead title="Frequently asked questions" />
      {faqs.map((g) => (
        <section key={g.group} className="wrap band"><h2>{g.group}</h2><Faq items={g.items} /></section>
      ))}
      <div className="wrap band actions"><Button to="/contact">Contact Us</Button></div>
    </>
  )
}

export function Legal({ slug }) {
  const page = legal[slug]
  return (
    <>
      <Seo title={page.title} description={page.description} noindex={site.preview} />
      <PageHead title={page.title} />
      <div className="wrap band stack">
        {site.preview && <Notice tone="warn" title="Draft for legal review">This text is an introduction supplied by the client, not a complete policy. It needs approval before launch.</Notice>}
        {page.paras.map((p) => <p key={p}>{p}</p>)}
        <More to="/contact">Contact Us</More>
      </div>
    </>
  )
}

export function Sitemap() {
  const groups = [
    ['About Us', [['About PhyQNorth', '/about'], ['Meet Agarwal Sir', '/about/agarwal-sir'], ['Academic Philosophy', '/about/philosophy']]],
    ['Academic Offerings', [['All offerings', '/offerings'], ...offerings.filter((o) => !o.notes).map((o) => [o.name, o.path]), ['Physics Notes', '/offerings/physics-notes']]],
    ['Physics Universe', [['Physics Universe', '/physics-universe'], ...types.map((t) => [t.label, `/physics-universe/${t.id}`])]],
    ['Ask Agarwal Sir', [['Ask Agarwal Sir', '/ask-agarwal-sir'], ['Submit a question', '/ask-agarwal-sir/submit'], ['Browse answers', '/ask-agarwal-sir/answers'], ['Featured questions', '/ask-agarwal-sir/featured']]],
    ['Physics Notes', [['Digital Physics Notes', '/offerings/physics-notes/digital'], ['Printed Physics Notes', '/offerings/physics-notes/printed']]],
    ['Browse by class', Object.entries(levels).map(([k, l]) => [l.name, `/physics-universe/${k}`])],
    ['Chapters', chapters.map((c) => [c.name, `/physics-universe/chapters/${c.slug}`])],
    ['Topics', topics.map((t) => [t.name, `/physics-universe/topics/${t.slug}`])],
    ['Resources', resources.map((r) => [r.title, r.path])],
    ['Student Services', [['Student Login', '/login'], ['Enrol Now', '/enrol'], ['Student Support', '/student/support'], ['Parent Corner', '/parent-corner'], ['FAQs', '/faq'], ['Contact Us', '/contact']]],
    ['Policies', legalNav.slice(0, 5)],
  ]
  return (
    <>
      <Seo title="Sitemap" description="Find institutional pages, academic offerings, learning resources and student services." />
      <PageHead title="Explore the website" />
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
      <div className="wrap band actions"><Button to="/">Return Home</Button><Button kind="secondary" to="/search">Search Physics Universe</Button></div>
    </>
  )
}
