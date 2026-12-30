/* Shown on sign-in, sign-up, student dashboard, enrolment and admin routes until the portal launches. */
import Seo from '../components/Seo.jsx'
import { Button } from '../components/ui.jsx'

export default function ComingSoon({ title = 'Coming soon', body = 'Student accounts, sign ups, logins, and the dashboard are opening soon. In the meantime, explore all courses, notes, and Physics Universe resources.' }) {
  return (
    <>
      <Seo title={`${title} — PhyQNorth`} description={body} />
      <section className="band">
        <div className="wrap narrow" style={{ paddingBlock: '5rem' }}>
          <p className="eyebrow">PhyQNorth Portal</p>
          <h1>{title}</h1>
          <p style={{ maxWidth: '58ch' }}>{body}</p>
          <div className="actions" style={{ marginTop: '2rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Button to="/">Back to home</Button>
            <Button to="/offerings" kind="secondary">Explore offerings</Button>
            <Button to="/physics-universe" kind="secondary">Physics Universe</Button>
            <Button to="/contact" kind="secondary">Contact us</Button>
          </div>
        </div>
      </section>
    </>
  )
}
