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
const access = () => import('./pages/Access.jsx')
const paper = () => import('./pages/TestPaper.jsx')
const enr = () => import('./pages/Enrol.jsx')

const [About, Founder, Philosophy, Parents, FaqPage, Legal, Sitemap, NotFound] = ['About', 'Founder', 'Philosophy', 'Parents', 'FaqPage', 'Legal', 'Sitemap', 'NotFound'].map((n) => pick(inst, n))
const [OfferingsIndex, OfferingPage, NotesHub] = ['OfferingsIndex', 'OfferingPage', 'NotesHub'].map((n) => pick(off, n))
const [UniverseHome, TypePage, LevelPage, ChapterPage, TopicPage, ResourcePage, SearchPage] = ['UniverseHome', 'TypePage', 'LevelPage', 'ChapterPage', 'TopicPage', 'ResourcePage', 'SearchPage'].map((n) => pick(uni, n))
const [AskHome, Answers, AnswerPage, AskForm, Contact] = ['AskHome', 'Answers', 'AnswerPage', 'AskForm', 'Contact'].map((n) => pick(ask, n))
const [Login, Register, Forgot, Welcome] = ['Login', 'Register', 'Forgot', 'Welcome'].map((n) => pick(access, n))
const [StudentLayout, Dashboard, Courses, Tests, Notes, Notifications, MyQuestions, Saved, Orders, OrderPage, Profile, Support] = ['StudentLayout', 'Dashboard', 'Courses', 'Tests', 'Notes', 'Notifications', 'MyQuestions', 'Saved', 'Orders', 'OrderPage', 'Profile', 'Support'].map((n) => pick(acc, n))
const [TestIntro, Attempt, Result] = ['TestIntro', 'Attempt', 'Result'].map((n) => pick(paper, n))
const Admin = pick(() => import('./pages/admin/Admin.jsx'), 'Admin')
const [Select, Identify, Details, Review, Payment, Confirmation, Pending, Failed] = ['Select', 'Identify', 'Details', 'Review', 'Payment', 'Confirmation', 'Pending', 'Failed'].map((n) => pick(enr, n))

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

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<Forgot />} />
        <Route path="student" element={<RequireStudent><StudentLayout /></RequireStudent>}>
          <Route index element={<Dashboard />} />
          <Route path="courses" element={<Courses />} />
          <Route path="welcome" element={<Welcome />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/:id" element={<TestIntro />} />
          <Route path="results/:id" element={<Result />} />
          <Route path="notes" element={<Notes />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="my-questions" element={<MyQuestions />} />
          <Route path="saved-resources" element={<Saved />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderPage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="support" element={<Support />} />
        </Route>

        <Route path="student/attempt/:id" element={<RequireStudent><Attempt /></RequireStudent>} />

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
        {Object.entries(moved).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
        <Route path="admin/*" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
