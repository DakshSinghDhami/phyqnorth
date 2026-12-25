import { useState } from 'react'
import { Link } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import Figure from '../components/figures.jsx'
import { Button, Faq, More, Notice, PageHead, crumbSchema } from '../components/ui.jsx'
import { getOffering, offerings, rupees, withGst } from '../data/catalogue.js'
import { canBuy } from '../lib/store.jsx'

const sep = 'Is this included with another offering?'
const sepAnswer = 'No, unless explicitly stated in the purchase summary.'

export function OfferingsIndex() {
  return (
    <>
      <Seo title="NEET Physics Courses, Tests and Notes | PhyQNorth" description="Compare five Physics offerings for NEET and Class XI and XII, including live courses, test series and digital or printed notes." schema={crumbSchema([['Academic Offerings', '/academic-offerings']])} />
      <PageHead cover trail={[['Academic Offerings']]} title="Choose the right support for your preparation"
        lede="If your basics are weak, start with Fundamental Physics. If you understand the chapters but need examination practice, consider the NEET Test Series. If you need guided preparation, explore the flagship course." />
      <section className="wrap band">
        <h2 className="sr">Compare offerings</h2>
        <div className="table-scroll">
          <table className="compare">
            <thead><tr><th scope="col">Offering</th><th scope="col">Choose it if</th><th scope="col">Format</th><th scope="col">Option</th><th scope="col" className="num">Fee</th><th scope="col" className="num">With 18% GST</th></tr></thead>
            {offerings.map((o) => (
              <tbody key={o.id}>
                {o.variants.map((v, i) => (
                  <tr key={v.sku}>
                    {i === 0 && <>
                      <th scope="rowgroup" rowSpan={o.variants.length}><Link to={o.path}>{o.name}</Link></th>
                      <td rowSpan={o.variants.length}>{o.pick}</td>
                      <td rowSpan={o.variants.length}>{o.format}</td>
                    </>}
                    <td>{v.label}</td>
                    <td className="num">{rupees(v.price)}</td>
                    <td className="num">{withGst(v.price)}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <p className="small">Courier charges for printed notes are additional where applicable.</p>
      </section>
      <section className="wrap band pair">
        <h2>Buy only what you need</h2>
        <div>
          <p>Each offering is priced separately. Select one or more offerings and review the applicable GST and delivery charges before payment. Purchasing one offering does not automatically include the others.</p>
          <Faq items={[['Do I need to buy everything?', 'No. Choose the resources that suit your preparation.']]} />
        </div>
      </section>
      <div className="wrap actions end"><Button to="/enrol">Select Academic Offerings</Button><Button kind="secondary" to="/contact?type=guidance">Ask for guidance</Button></div>
    </>
  )
}

export function OfferingPage({ id }) {
  const o = getOffering(id)
  const [sku, setSku] = useState(o.variants[0].sku)
  const v = o.variants.find((x) => x.sku === sku)
  const trail = [['Academic Offerings', '/academic-offerings'], ...(o.notes ? [['Physics Notes', '/academic-offerings/physics-notes']] : []), [o.name]]
  const ask = `/contact?type=programme&offering=${o.id}`
  return (
    <>
      <Seo title={o.flagship ? 'NEET Physics Course 2027, Live Online' : o.name} description={o.description} schema={crumbSchema(trail)} />
      <PageHead cover trail={trail} title={o.title} lede={o.forWhom} />
      <div className="wrap band with-side offering">
        <div className="prose">
          <h2>How to use this offering</h2>
          <p>{o.use}</p>
          <h2>Before you enrol</h2>
          <p>{o.beforePublic || o.before}</p>
          {!o.ready && (
            <div className="pending">
              <h3>Still to be announced</h3>
              <ul>{o.pending.map((p) => <li key={p}>{p}</li>)}</ul>
              <More to={ask}>Ask about these details</More>
            </div>
          )}
          <h2>The approach in one diagram</h2>
          <Figure id={o.figure} />
          <h2>Questions students ask</h2>
          <Faq items={[[sep, sepAnswer], ...(o.id === 'neet-test-series' ? [['Is the Test Series split by class?', 'No. It is one NEET Test Series.']] : []), ...(o.printed ? [['Is delivery included?', 'Courier charges are additional where applicable and depend on delivery arrangements.']] : []), ['Does PhyQNorth guarantee a NEET rank?', 'No. Examination outcomes depend on many factors, including preparation and performance.']]} />
        </div>
        <aside className="buy">
          <h2>{o.name}</h2>
          <p className="small">{o.format}. {o.when}.</p>
          {o.variants.length > 1 && (
            <fieldset className="choice">
              <legend>Choose your class</legend>
              {o.variants.map((x) => (
                <label key={x.sku}><input type="radio" name="variant" checked={sku === x.sku} onChange={() => setSku(x.sku)} /><span>{x.label}</span><span className="num">{rupees(x.price)}</span></label>
              ))}
            </fieldset>
          )}
          <p className="buy-price"><b>{rupees(v.price)}</b> plus 18% GST</p>
          <p className="small">{withGst(v.price)} including GST{o.printed && ', before courier charges'}</p>
          {canBuy(o)
            ? <Button to={`/enrol?select=${sku}`}>Select and continue</Button>
            : <Notice>Enrolment has not opened yet. Send an enquiry and we will record your interest.</Notice>}
          <Button kind="secondary" to={ask}>Ask about this offering</Button>
        </aside>
      </div>
    </>
  )
}

export function NotesHub() {
  const pair = ['digital-notes', 'printed-notes'].map(getOffering)
  return (
    <>
      <Seo title="Class XI and XII Physics Notes | PhyQNorth" description="Compare digital and printed Physics notes for Class XI and XII, with class options and transparent pricing." schema={crumbSchema([['Academic Offerings', '/academic-offerings'], ['Physics Notes', '/academic-offerings/physics-notes']])} />
      <PageHead cover trail={[['Academic Offerings', '/academic-offerings'], ['Physics Notes']]} title="A reference you can return to"
        lede="Physics notes are most useful when they help you reconstruct an idea rather than memorise a page. Explore explanations, formulas and worked examples from the academic material developed by Agarwal Sir." />
      <section className="wrap band">
        <div className="split-head"><h2>Digital or printed?</h2><p>Digital notes suit device based revision. Printed notes suit students who prefer paper. Choose Class XI, Class XII or both in either format.</p></div>
        <div className="two-up">
          {pair.map((o) => (
            <section key={o.id}>
              <h3>{o.name}</h3>
              <p>{o.forWhom}</p>
              <table className="mini-table"><tbody>{o.variants.map((v) => <tr key={v.sku}><th scope="row">{v.label}</th><td className="num">{rupees(v.price)}</td></tr>)}</tbody></table>
              <p className="small">Plus 18% GST{o.printed && ' and courier charges where applicable'}.</p>
              <Button to={o.path}>Explore {o.format} Notes</Button>
            </section>
          ))}
        </div>
      </section>
      <section className="wrap band pair"><h2>Questions students ask</h2><Faq items={[['Are the two formats identical?', 'Check the edition and sample pages for each format before buying.']]} /></section>
    </>
  )
}
