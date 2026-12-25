import Seo from '../components/Seo.jsx'
import { Button, Compare, Faq, More, OfferingCards, TypeCards } from '../components/ui.jsx'
import { Mcq } from '../components/Question.jsx'
import Story from '../components/Story.jsx'
import { byType, questionOfTheDay, types } from '../data/resources.js'
import { site } from '../data/site.js'

const schema = [
  { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: 'PhyQNorth', url: site.url, description: 'A specialised Physics education initiative focused on NEET preparation and Class XI and XII foundations.', founder: { '@type': 'Person', name: 'J. K. Agarwal' } },
  { '@context': 'https://schema.org', '@type': 'WebSite', name: 'PhyQNorth', url: site.url },
]

/** Circular motion: the ball goes around once, with its velocity along the path and its acceleration towards the centre. */
const Ring = () => (
  <svg className="ring" viewBox="-400 -400 800 800" aria-hidden="true">
    <circle r="340" className="ring-path" pathLength="1" />
    <g className="ring-ball">
      <g className="vec vec-v"><line y1="-340" x2="62" y2="-340" /><polygon points="76,-340 60,-347 60,-333" /></g>
      <g className="vec vec-f"><line y1="-340" y2="-296" /><polygon points="0,-282 -7,-298 7,-298" /></g>
      <circle cy="-340" r="15" className="key-point" />
    </g>
  </svg>
)

// The mass is unchanged, so the ratio of kinetic energies needs no substitution.
const kinetic = [
  [String.raw`Assume a mass, say $m = 2\ \text{kg}$`, String.raw`$K_1 = \frac{1}{2} \times 2 \times 4^2 = 16\ \text{J}$`, String.raw`$K_2 = \frac{1}{2} \times 2 \times 6^2 = 36\ \text{J}$`, String.raw`$\frac{36}{16} = 2.25$ times`],
  [String.raw`The mass is unchanged, so $K \propto v^2$`, String.raw`$\left(\frac{6}{4}\right)^2 = 2.25$ times`],
]

export default function Home() {
  return (
    <>
      <Seo title="NEET Physics Preparation | PhyQNorth" schema={schema}
        description="Understand Physics, practise efficient numerical methods and explore NEET Physics courses, tests and Class XI and XII notes with PhyQNorth." />

      <section className="hero">
        <Ring />
        <div className="hero-text">
          <h1><span>Master Physics.</span> <span>Crack NEET.</span></h1>
          <p className="lede">Connect the concept to the question, choose a sensible method and reach the answer without unnecessary calculation.</p>
          <div className="actions">
            <Button kind="gold" to="/offerings/neet-physics">NEET 2027 Course</Button>
            <Button kind="secondary" to="/physics-universe">Start Learning Free</Button>
          </div>
        </div>
      </section>

      <section className="soft">
        <div className="wide split reveal">
          <div className="stack">
            <h2>When Physics takes too much time</h2>
            <p>You may recognise a formula yet struggle to decide which values to use. Or you may solve a question correctly but spend too long on arithmetic. Both problems can be addressed through deliberate practice.</p>
            <More to="/physics-universe/faster-calculations">See more faster calculations</More>
          </div>
          <div className="stack">
            <h3>A ball speeds up from 4 m/s to 6 m/s. How many times larger is its kinetic energy?</h3>
            <Compare solutions={kinetic} heading="h4" />
          </div>
        </div>
      </section>

      <section className="plain">
        <div className="wide split reveal">
          <div className="stack">
            <h2>Meet Agarwal Sir</h2>
            <p>J. K. Agarwal brings an engineering background and a longstanding interest in Physics education to PhyQNorth. His academic notes form part of the foundation of our approach.</p>
            <More to="/about/agarwal-sir">View profile</More>
          </div>
          {site.founderPhoto && <img className="portrait" src={site.founderPhoto} alt="J. K. Agarwal, founder of PhyQNorth" />}
          <dl className="facts">
            <div><dt>Engineering</dt><dd>B.Tech and M.Tech, IIT Roorkee</dd></div>
            <div><dt>Management</dt><dd>PGPMAX, Indian School of Business, Hyderabad</dd></div>
            <div><dt>Author</dt><dd>Physics notes for Class XI and XII</dd></div>
          </dl>
        </div>
      </section>

      <section className="soft">
        <div className="wide reveal">
          <h2>Understand Better. Solve Faster.</h2>
          <p className="lede">A car goes around a bend. If its speed doubles, what happens to its acceleration?</p>
          <Story wide />
          <More to="/about/philosophy">Our academic philosophy</More>
        </div>
      </section>

      <section className="plain">
        <div className="wide">
          <h2>Choose what you need</h2>
          <p className="lede">Already preparing for NEET? Add focused Physics support alongside your existing preparation.</p>
          <OfferingCards />
        </div>
      </section>

      <section className="soft">
        <div className="wide">
          <h2>Explore Physics Universe</h2>
          <p className="lede">Look up a term, work through a concept, try a calculation technique or attempt a question. Start with the free resources.</p>
          <TypeCards items={types.filter((t) => byType(t.id).length)} />
        </div>
      </section>

      <section className="plain">
        <div className="wide split reveal">
          <div className="stack">
            <h2>Try today’s question</h2>
            <p>Attempt it first, then read the reasoning.</p>
          </div>
          <Mcq item={questionOfTheDay()} heading="h3" />
        </div>
      </section>

      <section className="soft">
        <div className="wide halves reveal">
          <div className="stack">
            <h2>Ask Agarwal Sir</h2>
            <p>Browse published explanations or register to submit a specific Physics doubt.</p>
            <Button to="/ask-agarwal-sir">Ask a question</Button>
          </div>
          <div className="stack">
            <h2>For parents</h2>
            <p>Understand our academic approach, compare offerings and ask about suitability before making a purchase.</p>
            <Button kind="secondary" to="/parent-corner">Visit Parent Corner</Button>
          </div>
        </div>
      </section>

      <section className="plain">
        <div className="wide split reveal">
          <div className="stack">
            <h2>Questions students ask</h2>
            <More to="/faq">All FAQs</More>
          </div>
          <Faq items={[
            ['Is PhyQNorth only for NEET?', 'NEET Physics is our main focus. Fundamental Physics and notes also support Class XI and XII learning.'],
            ['Can I explore before paying?', 'Yes. Public resources and offering information are available without registration.'],
            ['Do I need to buy everything?', 'No. Choose the resources that suit your preparation.'],
          ]} />
        </div>
      </section>

      <section className="navy">
        <div className="wide closing reveal">
          <h2>Prepare for NEET Physics with a clearer plan</h2>
          <div className="actions">
            <Button kind="gold" to="/enrol">Enrol Now</Button>
            <More to="/contact">Contact Us</More>
          </div>
        </div>
      </section>
    </>
  )
}
