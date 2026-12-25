import { Link } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import { Button, Dial, Faq, More } from '../components/ui.jsx'
import { Orbit } from '../components/figures.jsx'
import Story from '../components/Story.jsx'
import { Mcq } from '../components/Question.jsx'
import { Rich, Tex } from '../lib/math.jsx'
import { offerings, priceRange, rupees, withGst } from '../data/catalogue.js'
import { answers, byType, questionOfTheDay, types } from '../data/resources.js'
import { site } from '../data/site.js'

const schema = [
  { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: 'PhyQNorth', url: site.url, description: 'A specialised Physics education initiative focused on NEET preparation and Class XI and XII foundations.', founder: { '@type': 'Person', name: 'J. K. Agarwal' } },
  { '@context': 'https://schema.org', '@type': 'WebSite', name: 'PhyQNorth', url: site.url },
]

export default function Home() {
  const answer = answers[0]
  return (
    <>
      <Seo title="NEET Physics Preparation | PhyQNorth" schema={schema}
        description="Understand Physics, practise efficient numerical methods and explore NEET Physics courses, tests and Class XI and XII notes with PhyQNorth." />

      <section className="hero">
        <div className="wrap">
          <div className="hero-copy">
            <h1><span className="line"><span>Master Physics.</span></span> <span className="line line-2"><span>Crack NEET.</span></span></h1>
            <p className="lede">A formula is useful only when you know where to apply it. PhyQNorth helps you connect the concept to the question, choose a sensible method and work towards a correct answer without unnecessary calculation.</p>
            <div className="actions">
              <Button kind="light" to="/academic-offerings/neet-physics-course">Explore NEET 2027 Course</Button>
              <Button kind="ghost" to="/physics-universe">Explore Physics Universe</Button>
            </div>
          </div>
          <Orbit hero />
        </div>
      </section>

      <section className="versus">
        <div className="wrap versus-head">
          <h2 className="reveal">When Physics takes too much time</h2>
          <p className="reveal">You may recognise a formula yet struggle to decide which values to use. Or you may solve a question correctly but spend too long on arithmetic. Both problems can be addressed through deliberate practice.</p>
          <p className="versus-q reveal">A ball speeds up from 4 m/s to 6 m/s. How many times larger is its kinetic energy?</p>
        </div>
        <div className="versus-side long">
          <h3>Substituting everything</h3>
          <ol>
            <li className="reveal">Assume a mass, say 2 kg</li>
            <li className="reveal"><Tex>{String.raw`K_1 = \tfrac{1}{2} \times 2 \times 4^2 = 16\ \text{J}`}</Tex></li>
            <li className="reveal"><Tex>{String.raw`K_2 = \tfrac{1}{2} \times 2 \times 6^2 = 36\ \text{J}`}</Tex></li>
            <li className="reveal"><Tex>{String.raw`\frac{36}{16} = 2.25`}</Tex></li>
          </ol>
        </div>
        <div className="versus-side short">
          <h3>Understanding the relationship</h3>
          <ol>
            <li className="reveal">The mass is unchanged, so <Tex>{'K \\propto v^2'}</Tex></li>
            <li className="reveal big-line"><Tex>{String.raw`\left(\frac{6}{4}\right)^2 = 2.25`}</Tex></li>
          </ol>
          <More to="/physics-universe/faster-calculations">See more faster calculations</More>
        </div>
      </section>

      <section className="tint screen">
        <div className="wrap founder">
          <div>
            <h2>Meet Agarwal Sir</h2>
            <p className="huge reveal">J. K. Agarwal brings an engineering background and a longstanding interest in Physics education to PhyQNorth. His academic notes form part of the foundation of our approach.</p>
            <More to="/about/agarwal-sir">Read about Agarwal Sir</More>
          </div>
          {site.founderPhoto && <img src={site.founderPhoto} alt="J. K. Agarwal, founder of PhyQNorth" />}
          <dl className="facts">
            <div><dt>Engineering</dt><dd>B.Tech and M.Tech, IIT Roorkee</dd></div>
            <div><dt>Management</dt><dd>PGPMAX, Indian School of Business, Hyderabad</dd></div>
            <div><dt>Author</dt><dd>Physics notes for Class XI and XII</dd></div>
          </dl>
        </div>
      </section>

      <section className="wrap story-wrap">
        <div className="split-head">
          <h2 className="reveal">Understand Better. Solve Faster.</h2>
          <div className="reveal">
            <p>Learn why a relationship works, practise it in different situations and compare valid methods. Speed should follow understanding, not replace it.</p>
            <p className="story-q">A car goes around a bend. If its speed doubles, what happens to its acceleration?</p>
          </div>
        </div>
        <Story />
        <More to="/about/academic-philosophy">Our academic philosophy</More>
      </section>

      <section className="flagship screen">
        <div className="wrap">
          <div className="reveal">
            <h2>NEET Physics Course 2027</h2>
            <p>Our flagship live online programme is planned for March and April 2027. Check the confirmed batch schedule before enrolling.</p>
            <div className="actions">
              <Button kind="light" to="/academic-offerings/neet-physics-course">View the course</Button>
              <Button kind="ghost" to="/contact?type=programme&offering=neet-physics-course">Ask about this course</Button>
            </div>
          </div>
          <p className="price-tag reveal"><b>{rupees(4999)}</b><span>plus 18% GST</span><span>{withGst(4999)} including GST</span></p>
        </div>
      </section>

      <section className="wrap screen">
        <div className="split-head">
          <h2>Choose what you need</h2>
          <p>Each offering is priced separately. Select one or more; purchasing one does not automatically include the others.</p>
        </div>
        <ul className="offer-rows">
          {offerings.filter((o) => !o.flagship).map((o) => (
            <li key={o.id}>
              <Link to={o.path}>
                <h3>{o.name}</h3>
                <p>{o.short}</p>
                <span className="row-price">{priceRange(o)}<small>+ GST</small></span>
              </Link>
            </li>
          ))}
        </ul>
        <More to="/academic-offerings">Compare all offerings</More>
      </section>

      <section className="tint screen">
        <div className="wrap universe">
          <div>
            <h2>Explore Physics Universe</h2>
            <p>Look up a term, work through a concept, try a calculation technique or attempt a question. Start with the free resources and return whenever you need a revision.</p>
            <ul className="type-list">
              {types.filter((t) => byType(t.id).length).map((t) => <li key={t.id}><Link to={`/physics-universe/${t.id}`}><span>{t.hint}</span>{t.label}</Link></li>)}
            </ul>
          </div>
          <div className="panel">
            <p className="panel-title">Question of the Day</p>
            <Mcq item={questionOfTheDay()} heading="h3" />
          </div>
        </div>
      </section>

      <section className="halves">
        <div className="half half-blue">
          <h2>Ask Agarwal Sir</h2>
          <p>Browse published explanations or register to submit a specific Physics doubt.</p>
          <blockquote className="qa">
            <p className="qa-q">{answer.title}</p>
            <p><Rich>{answer.body[0]}</Rich></p>
            <More to={`/ask-agarwal-sir/answers/${answer.slug}`}>Read the answer</More>
          </blockquote>
          <Button kind="light" to="/ask-agarwal-sir/submit">Submit a question</Button>
        </div>
        <div className="half">
          <h2>For parents</h2>
          <p>Understand our academic approach, compare offerings and ask about suitability before making a purchase.</p>
          <p>A student may need help understanding a concept, applying it to questions or managing time. These difficulties call for different kinds of practice.</p>
          <Button kind="secondary" to="/parent-corner">Visit Parent Corner</Button>
        </div>
      </section>

      <section className="wrap band pair">
        <h2>Questions students ask</h2>
        <div>
          <Faq items={[
            ['Is PhyQNorth only for NEET?', 'NEET Physics is our main focus. Fundamental Physics and notes also support Class XI and XII learning.'],
            ['Can I explore before paying?', 'Yes. Public resources and offering information are available without registration.'],
            ['Do I need to buy everything?', 'No. Choose the resources that suit your preparation.'],
          ]} />
          <More to="/faq">All FAQs</More>
        </div>
      </section>

      <section className="closing screen">
        <Dial />
        <div className="wrap">
          <h2 className="reveal">Prepare for NEET Physics with a clearer plan.</h2>
          <div className="actions">
            <Button kind="light" to="/enrol">Enrol Now</Button>
            <Button kind="ghost" to="/contact">Contact Us</Button>
          </div>
        </div>
      </section>
    </>
  )
}
