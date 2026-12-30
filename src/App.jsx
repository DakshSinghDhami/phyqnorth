import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import ComingSoon from './pages/ComingSoon.jsx'

// Everything except the homepage loads when it is first visited.
const pick = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })))
const inst = () => import('./pages/Institution.jsx')
const off = () => import('./pages/Offerings.jsx')
const uni = () => import('./pages/Universe.jsx')
const ask = () => import('./pages/Ask.jsx')

const [About, Founder, Philosophy, Parents, FaqPage, Legal, Sitemap, NotFound] = ['About', 'Founder', 'Philosophy', 'Parents', 'FaqPage', 'Legal', 'Sitemap', 'NotFound'].map((n) => pick(inst, n))
const [OfferingsIndex, OfferingPage, NotesHub] = ['OfferingsIndex', 'OfferingPage', 'NotesHub'].map((n) => pick(off, n))
const [UniverseHome, TypePage, LevelPage, ChapterPage, TopicPage, ResourcePage, SearchPage] = ['UniverseHome', 'TypePage', 'LevelPage', 'ChapterPage', 'TopicPage', 'ResourcePage', 'SearchPage'].map((n) => pick(uni, n))
const [AskHome, Answers, AnswerPage, AskForm, Contact] = ['AskHome', 'Answers', 'AnswerPage', 'AskForm', 'Contact'].map((n) => pick(ask, n))

// Addresses follow the approved sitemap. The longer ones used in the content document lead to the same pages.
const offeringPaths = {
  'neet-physics': 'neet-physics-course', fundamental: 'fundamental-physics', 'test-series': 'neet-test-series', 'offline-classes': 'premium-offline-classes',
  'physics-notes/digital': 'digital-notes', 'physics-notes/printed': 'printed-notes',
}
const moved = {
  'about/academic-philosophy': '/about/philosophy',
  'academic-offerings': '/offerings',
  'academic-offerings/neet-physics-course': '/offerings/neet-physics',
  'academic-offerings/fundamental-physics': '/offerings/fundamental',
  'academic-offerings/neet-test-series': '/offerings/test-series',
  'academic-offerings/premium-offline-classes': '/offerings/offline-classes',
  'academic-offerings/physics-notes': '/offerings/physics-notes',
  'academic-offerings/physics-notes/digital': '/offerings/physics-notes/digital',
  'academic-offerings/physics-notes/printed': '/offerings/physics-notes/printed',
  'student/my-offerings': '/student',
  'student/classes': '/student/courses',
  home: '/',
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />

        <Route path="about" element={<About />} />
        <Route path="about/agarwal-sir" element={<Founder />} />
        <Route path="about/philosophy" element={<Philosophy />} />

        <Route path="offerings">
          <Route index element={<OfferingsIndex />} />
          {Object.entries(offeringPaths).map(([path, id]) => <Route key={id} path={path} element={<OfferingPage key={id} id={id} />} />)}
          <Route path="physics-notes" element={<NotesHub />} />
        </Route>

        <Route path="physics-universe">
          <Route index element={<UniverseHome />} />
          {['class-11', 'class-12', 'neet'].map((l) => <Route key={l} path={l} element={<LevelPage key={l} level={l} />} />)}
          <Route path="chapters/:chapter" element={<ChapterPage />} />
          <Route path="topics/:topic" element={<TopicPage />} />
          <Route path=":type" element={<TypePage />} />
          <Route path=":type/:slug" element={<ResourcePage />} />
        </Route>
        <Route path="search" element={<SearchPage />} />

        <Route path="ask-agarwal-sir">
          <Route index element={<AskHome />} />
          <Route path="submit" element={<AskForm />} />
          <Route path="answers" element={<Answers key="all" />} />
          <Route path="featured" element={<Answers key="featured" featured />} />
          <Route path="answers/:slug" element={<AnswerPage />} />
        </Route>

        <Route path="parent-corner" element={<Parents />} />
        <Route path="contact" element={<Contact />} />
        <Route path="faq" element={<FaqPage />} />

        <Route path="login" element={<ComingSoon title="Sign in — Coming soon" body="Student and staff logins are temporarily closed while we prepare the portal. Explore our offerings and free Physics Universe resources in the meantime." />} />
        <Route path="register" element={<ComingSoon title="Sign up — Coming soon" body="New registrations are opening soon. You can browse all courses, notes, and Physics Universe resources right now or contact us with questions." />} />
        <Route path="forgot-password" element={<ComingSoon title="Password reset — Coming soon" body="Accounts and sign in are opening soon. Reach out through our contact page if you need help." />} />
        <Route path="student/*" element={<ComingSoon title="Student dashboard — Coming soon" body="The PhyQNorth student dashboard is launching soon. Browse offerings and Physics Universe resources while we get everything ready." />} />
        <Route path="enrol/*" element={<ComingSoon title="Enrolment — Coming soon" body="Online enrolment is opening soon. Contact us to register interest or ask about upcoming batches." />} />

        {['privacy-policy', 'terms-and-conditions', 'refund-policy', 'shipping-policy', 'disclaimer'].map((s) => <Route key={s} path={s} element={<Legal key={s} slug={s} />} />)}
        <Route path="sitemap" element={<Sitemap />} />
        {Object.entries(moved).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
        <Route path="admin/*" element={<ComingSoon title="Admin portal — Coming soon" body="The admin portal is temporarily closed while the backend is being prepared." />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
