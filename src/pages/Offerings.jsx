import { useState } from 'react'
import Seo from '../components/Seo.jsx'
import { Button, Faq, More, Notice, OfferingCards, PageHead, Rows, crumbSchema } from '../components/ui.jsx'
import { getOffering, priceRange, rupees, withGst } from '../data/catalogue.js'
import { canBuy } from '../lib/store.jsx'

const sep = 'Is this included with another offering?'
const sepAnswer = 'No, unless explicitly stated in the purchase summary.'

export function OfferingsIndex() {
  return (
    <>
      <Seo title="NEET Physics Courses, Tests and Notes | PhyQNorth" description="Compare five Physics offerings for NEET and Class XI and XII, including live courses, test series and digital or printed notes." schema={crumbSchema([['Academic Offerings', '/offerings']])} />
      <PageHead title="Academic Offerings" lede="Weak basics? Start with Fundamental Physics. Need examination practice? Take the Test Series. Want guided preparation? Explore the flagship course." />
      <section className="wide band">
        <h2 className="sr">All offerings</h2>
        <OfferingCards />
      </section>
      <div className="wide band stack">
        <p>Each offering is priced separately, and buying one does not automatically include the others. Courier charges for printed notes are extra where applicable.</p>
        <Button kind="secondary" to="/contact?type=guidance">Ask for guidance</Button>
      </div>
    </>
  )
}

export function OfferingPage({ id }) {
  const o = getOffering(id)
  const [sku, setSku] = useState(o.variants[0].sku)
  const v = o.variants.find((x) => x.sku === sku)
  const trail = [['Academic Offerings', '/offerings'], ...(o.notes ? [['Physics Notes', '/offerings/physics-notes']] : []), [o.name]]
  const ask = `/contact?type=programme&offering=${o.id}`
  return (
    <>
      <Seo title={o.flagship ? 'NEET Physics Course 2027, Live Online' : o.name} description={o.description} schema={crumbSchema(trail)} />
      <PageHead trail={trail} title={o.name} lede={o.forWhom} />
      <div className="wrap band">
        <section className="buy" aria-label="Price and options">
          <p>{o.format}. {o.when}.</p>
          {o.variants.length > 1 && (
            <fieldset className="choice">
              <legend>Choose your class</legend>
              {o.variants.map((x) => (
                <label key={x.sku}><input type="radio" name="variant" checked={sku === x.sku} onChange={() => setSku(x.sku)} /><span>{x.label}</span><span className="num">{rupees(x.price)}</span></label>
              ))}
            </fieldset>
          )}
          <div>
            <p className="buy-price"><b>{rupees(v.price)}</b> plus 18% GST</p>
            <p className="small">{withGst(v.price)} including GST{o.printed && ', before courier charges'}</p>
          </div>
          {canBuy(o)
            ? <Button kind="gold" to={`/enrol?select=${sku}`}>Select and continue</Button>
            : <Notice>Enrolment has not opened yet. Send an enquiry and we will record your interest.</Notice>}
        </section>
      </div>
      <div className="wrap band stack">
        <h2>How it helps</h2>
        <p>{o.use}</p>
        <h2>Before you enrol</h2>
        <p>{o.beforePublic || o.before}</p>
        {!o.ready && (
          <Notice tone="warn" title="Still to be announced">
            <ul className="bullets">{o.pending.map((p) => <li key={p}>{p}</li>)}</ul>
            <More to={ask}>Ask about these details</More>
          </Notice>
        )}
      </div>
      <section className="wrap band">
        <h2>Questions students ask</h2>
        <Faq items={[[sep, sepAnswer], ...(o.id === 'neet-test-series' ? [['Is the Test Series split by class?', 'No. It is one NEET Test Series.']] : []), ...(o.printed ? [['Is delivery included?', 'Courier charges are additional where applicable and depend on delivery arrangements.']] : []), ['Does PhyQNorth guarantee a NEET rank?', 'No. Examination outcomes depend on many factors, including preparation and performance.']]} />
      </section>
    </>
  )
}

export function NotesHub() {
  const pair = ['digital-notes', 'printed-notes'].map(getOffering)
  return (
    <>
      <Seo title="Class XI and XII Physics Notes | PhyQNorth" description="Compare digital and printed Physics notes for Class XI and XII, with class options and transparent pricing." schema={crumbSchema([['Academic Offerings', '/offerings'], ['Physics Notes', '/offerings/physics-notes']])} />
      <PageHead trail={[['Academic Offerings', '/offerings']]} title="Physics Notes"
        lede="Explanations, formulas and worked examples from the academic material developed by Agarwal Sir. Choose Class XI, Class XII or both in either format." />
      <section className="wrap band">
        <h2 className="sr">Digital or printed</h2>
        <Rows items={pair.map((o) => ({ to: o.path, title: o.name, text: o.forWhom, end: priceRange(o) }))} />
      </section>
      <div className="wrap band"><p className="small">Prices exclude 18% GST. Courier charges for printed notes are additional where applicable. Check the edition and sample pages for each format before buying.</p></div>
    </>
  )
}
