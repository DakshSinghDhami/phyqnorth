/* The staff area. Menus follow the person's role; the server checks every request again. */
import { NavLink, Navigate, Outlet, Route, Routes, useLocation, Link } from 'react-router-dom'
import Seo from '../../components/Seo.jsx'
import { Button, Field, Loaded, Notice, Submit, dateTime, rules, useAction, useForm } from '../../components/ui.jsx'
import { getOffering } from '../../data/catalogue.js'
import { api, useApi } from '../../lib/api.js'
import { useStore } from '../../lib/store.jsx'
import { Profile } from '../Account.jsx'
import { Batches, Classes, Materials, TestEditor, TestResults, Tests } from './Academic.jsx'
import { ContentEditor, ContentList } from './Content.jsx'
import { Challenges, Enquiries, Questions } from './Messages.jsx'
import { CheckIn, OrderDetail, OrderList } from './Orders.jsx'
import { Offerings, Records, Reports, Settings, Staff, Student, Students } from './People.jsx'
import { Head } from './parts.jsx'

const menu = [
  ['Overview', '', []],
  ['Orders', 'orders', ['orders']], ['Classroom check-in', 'check-in', ['dispatch', 'academics']], ['Students', 'students', ['students', 'orders']],
  ['Questions', 'questions', ['questions']], ['Challenges', 'challenges', ['questions']], ['Enquiries', 'enquiries', ['enquiries']],
  ['Batches', 'batches', ['academics']], ['Classes', 'classes', ['academics']], ['Notes and material', 'materials', ['academics']], ['Tests', 'tests', ['academics']],
  ['Library and FAQs', 'content', ['content']],
  ['Prices and enrolment', 'offerings', ['settings']], ['Site settings', 'settings', ['settings']], ['Staff', 'staff', ['staff']], ['Reports', 'reports', ['export']], ['Activity', 'records', ['staff']],
  ['My profile', 'profile', []],
]

export function Admin() {
  const { user, signOut } = useStore()
  const { pathname } = useLocation()
  if (!user) return pathname === '/admin/setup' ? <Setup /> : <SignIn />
  if (user.role === 'student') return <div className="wrap band"><Notice title="This area is for staff"><Button to="/student">Go to my dashboard</Button></Notice></div>
  const may = (needs) => !needs.length || needs.some((n) => user.can.includes(n))
  return (
    <Routes>
      <Route element={(
        <div className="wide dash admin">
          <aside>
            <p className="dash-name">{user.name}<span>{user.role[0].toUpperCase() + user.role.slice(1)}</span></p>
            <nav aria-label="Staff area"><ul>{menu.filter(([, , n]) => may(n)).map(([l, to]) => <li key={to}><NavLink end={!to} to={`/admin${to && `/${to}`}`}>{l}</NavLink></li>)}</ul></nav>
            <Button kind="quiet" onClick={signOut}>Sign out</Button>
          </aside>
          <div className="dash-main"><Outlet /></div>
        </div>
      )}>
        <Route index element={<Overview />} />
        <Route path="orders" element={<OrderList />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="check-in" element={<CheckIn />} />
        <Route path="students" element={<Students />} />
        <Route path="students/:id" element={<Student />} />
        <Route path="questions" element={<Questions />} />
        <Route path="challenges" element={<Challenges />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="batches" element={<Batches />} />
        <Route path="classes" element={<Classes />} />
        <Route path="materials" element={<Materials />} />
        <Route path="tests" element={<Tests />} />
        <Route path="tests/:id" element={<TestEditor />} />
        <Route path="tests/:id/results" element={<TestResults />} />
        <Route path="content" element={<ContentList />} />
        <Route path="content/new" element={<ContentEditor key="new" />} />
        <Route path="content/:id" element={<ContentEditor />} />
        <Route path="offerings" element={<Offerings />} />
        <Route path="settings" element={<Settings />} />
        <Route path="staff" element={<Staff />} />
        <Route path="reports" element={<Reports />} />
        <Route path="records" element={<Records />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  )
}

/** Before anyone has signed in: the first administrator is created here, once. */
function SignIn() {
  const state = useApi('/admin/setup')
  return <Loaded from={state}>{(d) => <Navigate to={d.needed ? '/admin/setup' : '/login'} state={{ from: '/admin' }} replace />}</Loaded>
}

function Setup() {
  const state = useApi('/admin/setup')
  const { refresh } = useStore()
  const f = useForm({ name: '', email: '', password: '', key: '' }, () => ({ name: rules.required('Enter your full name.'), email: rules.email, password: rules.password }))
  return (
    <div className="wrap band wizard-page">
      <Seo title="Create the first administrator" noindex />
      <Loaded from={state}>{(d) => !d.needed ? <Navigate to="/login" replace state={{ from: '/admin' }} /> : (
        <div className="wizard">
          <h1>Create the first administrator</h1>
          <p className="lede">This account manages everything. It can add other staff later.</p>
          <form className="form" noValidate onSubmit={f.submit(async (v) => { await api('/admin/setup', v); await refresh() })}>
            {d.key && <Field label="Setup key" hint="The SETUP_KEY from the server settings." autoComplete="off" {...f.text('key')} />}
            <Field label="Full name" autoComplete="name" {...f.text('name')} />
            <Field label="Email" type="email" autoComplete="email" {...f.text('email')} />
            <Field label="Password" type="password" hint="At least 8 characters." autoComplete="new-password" {...f.text('password')} />
            <Submit f={f}>Create administrator</Submit>
          </form>
        </div>
      )}</Loaded>
    </div>
  )
}

function Overview() {
  const { user, refreshSite } = useStore()
  const data = useApi('/admin/overview')
  const act = useAction()
  const sample = (method) => act.run(async () => { await api('/admin/sample', {}, method); await Promise.all([data.reload(), refreshSite()]) })
  return (
    <>
      <Head title="Overview" />
      <Loaded from={data}>{(d) => {
        const todo = [
          ['Questions to answer', d.questions, 'questions', 'questions'], ['Open enquiries', d.enquiries, 'enquiries', 'enquiries'],
          ['Payments to check', d.exceptions, 'orders?view=exceptions', 'orders'], ['Paid, waiting for access', d.provisioning, 'orders?view=provisioning', 'orders'],
          ['Printed notes to dispatch', d.dispatch, 'orders?view=dispatch', 'orders'], ['Library items in review', d.content, 'content', 'content'],
          ['Students', d.students, 'students', 'orders'], ['Paid orders', d.paid, 'orders?view=paid', 'orders'],
        ].filter(([, , , need]) => user.can.includes(need))
        return (
          <>
            {d.payments !== 'razorpay' && d.payments !== 'zoho' && <Notice tone="warn" title={d.payments === 'test' ? 'Payments are in test mode' : 'Online payment is closed'}>{d.payments === 'test' ? 'Anyone can complete a purchase without paying. Connect a payment provider before launch.' : 'Connect a payment provider to sell online. Offline payments can be recorded under Orders.'}</Notice>}
            {!d.mail && <Notice tone="warn" title="Email is not connected">Verification codes and updates are not being sent.</Notice>}
            {d.emails > 0 && <Notice tone="warn" title={`${d.emails} emails could not be sent this week`}><Link to="/admin/records">See the list</Link></Notice>}
            <ul className="counts">{todo.map(([l, n, to]) => <li key={l}><Link to={`/admin/${to}`}><b>{n}</b>{l}</Link></li>)}</ul>
            <section className="dash-sec"><h2>Next classes</h2>
              {d.upcoming.length ? <ul className="records">{d.upcoming.map((c) => <li key={c.id}><div><h3>{c.title}</h3><p>{getOffering(c.offering_id)?.name}</p></div><span>{dateTime(c.starts_at)}</span></li>)}</ul> : <p>No classes are scheduled.</p>}
            </section>
            {user.can.includes('settings') && (d.sample > 0 || d.development) && (
              <section className="dash-sec"><h2>Sample content</h2>
                <p>{d.sample > 0 ? 'Sample batches, classes, notes and a test are on the site, labelled as samples. Remove them before launch.' : 'Add sample batches, classes, notes and a test to see how the student dashboard works.'}</p>
                <div className="actions after-form">{d.sample > 0 ? <Button kind="secondary" disabled={act.busy} onClick={() => sample('DELETE')}>Remove sample content</Button> : <Button kind="secondary" disabled={act.busy} onClick={() => sample('POST')}>Add sample content</Button>}</div>
                {act.problem}
              </section>
            )}
          </>
        )
      }}</Loaded>
    </>
  )
}
