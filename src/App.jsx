import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { RequireStudent } from './components/ui.jsx'
import Home from './pages/Home.jsx'

// Everything except the homepage loads when it is first visited.
const pick = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })))
const inst = () => import('./pages/Institution.jsx')
const off = () => import('./pages/Offerings.jsx')
const uni = () => import('./pages/Universe.jsx')
const ask = () => import('./pages/Ask.jsx')
const acc = () => import('./pages/Account.jsx')
const enr = () => import('./pages/Enrol.jsx')

const [About, Founder, Philosophy, Parents, FaqPage, Legal, Sitemap, NotFound] = ['About', 'Founder', 'Philosophy', 'Parents', 'FaqPage', 'Legal', 'Sitemap', 'NotFound'].map((n) => pick(inst, n))
const [OfferingsIndex, OfferingPage, NotesHub] = ['OfferingsIndex', 'OfferingPage', 'NotesHub'].map((n) => pick(off, n))
const [UniverseHome, TypePage, LevelPage, ChapterPage, TopicPage, ResourcePage, SearchPage] = ['UniverseHome', 'TypePage', 'LevelPage', 'ChapterPage', 'TopicPage', 'ResourcePage', 'SearchPage'].map((n) => pick(uni, n))
const [AskHome, Answers, AnswerPage, AskForm, Contact] = ['AskHome', 'Answers', 'AnswerPage', 'AskForm', 'Contact'].map((n) => pick(ask, n))
const [Login, Register, StudentLayout, Dashboard, MyOfferings, Classes, MyQuestions, Saved, Orders, Profile, Support] = ['Login', 'Register', 'StudentLayout', 'Dashboard', 'MyOfferings', 'Classes', 'MyQuestions', 'Saved', 'Orders', 'Profile', 'Support'].map((n) => pick(acc, n))
const [Select, Identify, Details, Review, Payment, Confirmation, Pending, Failed] = ['Select', 'Identify', 'Details', 'Review', 'Payment', 'Confirmation', 'Pending', 'Failed'].map((n) => pick(enr, n))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />

        <Route path="about" element={<About />} />
        <Route path="about/agarwal-sir" element={<Founder />} />
        <Route path="about/academic-philosophy" element={<Philosophy />} />

        <Route path="academic-offerings">
          <Route index element={<OfferingsIndex />} />
          {['neet-physics-course', 'fundamental-physics', 'neet-test-series', 'premium-offline-classes'].map((id) => (
            <Route key={id} path={id} element={<OfferingPage key={id} id={id} />} />
          ))}
          <Route path="physics-notes" element={<NotesHub />} />
          <Route path="physics-notes/digital" element={<OfferingPage key="d" id="digital-notes" />} />
          <Route path="physics-notes/printed" element={<OfferingPage key="p" id="printed-notes" />} />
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

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="student" element={<RequireStudent><StudentLayout /></RequireStudent>}>
          <Route index element={<Dashboard />} />
          <Route path="my-offerings" element={<MyOfferings />} />
          <Route path="classes" element={<Classes />} />
          <Route path="my-questions" element={<MyQuestions />} />
          <Route path="saved-resources" element={<Saved />} />
          <Route path="orders" element={<Orders />} />
          <Route path="profile" element={<Profile />} />
          <Route path="support" element={<Support />} />
        </Route>

        <Route path="enrol">
          <Route index element={<Select />} />
          <Route path="identify" element={<Identify />} />
          <Route path="details" element={<Details />} />
          <Route path="review" element={<Review />} />
          <Route path="payment" element={<Payment />} />
          <Route path="confirmation" element={<Confirmation />} />
          <Route path="payment-pending" element={<Pending />} />
          <Route path="payment-failed" element={<Failed />} />
        </Route>

        {['privacy-policy', 'terms-and-conditions', 'refund-policy', 'shipping-policy', 'disclaimer'].map((s) => <Route key={s} path={s} element={<Legal key={s} slug={s} />} />)}
        <Route path="sitemap" element={<Sitemap />} />
        <Route path="home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
