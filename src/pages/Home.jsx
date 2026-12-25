import Seo from '../components/Seo.jsx'
import { Button, More, OfferingCards } from '../components/ui.jsx'
import { Mcq } from '../components/Question.jsx'
import { questionOfTheDay } from '../data/resources.js'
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

      <section className="wide home-list">
        <h2>Choose what you need</h2>
        <p className="lede">Already preparing for NEET? Add focused Physics support alongside your existing preparation.</p>
        <OfferingCards />
      </section>

      <section className="soft">
        <div className="wide split reveal">
          <div>
            <h2>Try today’s question</h2>
            <p className="lede">Attempt it first, then read the reasoning.</p>
            <More to="/physics-universe">More free Physics resources</More>
          </div>
          <Mcq item={questionOfTheDay()} heading="h3" />
        </div>
      </section>

      <section className="navy">
        <div className="wide split reveal">
          <h2>Understand Better. Solve Faster.</h2>
          <div className="stack">
            <p>J. K. Agarwal brings an IIT Roorkee engineering background and a longstanding interest in Physics education to PhyQNorth. Bring him the question you are stuck on.</p>
            <div className="actions">
              <Button kind="light" to="/ask-agarwal-sir">Ask Agarwal Sir</Button>
              <More to="/about/agarwal-sir">View profile</More>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
