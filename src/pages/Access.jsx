/* Signing up, signing in and choosing a new password. */
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, CircleHelp, GraduationCap, LayoutDashboard } from 'lucide-react'
import Seo from '../components/Seo.jsx'
import { Choices, Question } from '../components/Wizard.jsx'
import { Check, Field, Notice, Submit, rules, useAction, useForm } from '../components/ui.jsx'
import { DemoLogins } from '../demo/Demo.jsx'
import { api } from '../lib/api.js'
import { useStore } from '../lib/store.jsx'

/** Only same-site paths are accepted as a place to return to. */
const back = (state, fallback) => (typeof state?.from === 'string' && /^\/(?![/\\])/.test(state.from) ? state.from : fallback)
export const statuses = ['Class XI', 'Class XII', 'Preparing after Class XII', 'Other']

/** After signing in: finish what the visitor was doing, such as saving a resource, then go back to it. */
function useEnter() {
  const { refresh, setSaved } = useStore()
  const { state } = useLocation()
  const nav = useNavigate()
  return async (fallback = '/student') => {
    const me = await refresh()
    if (state?.save) await setSaved(state.save, true)
    nav(back(state, me.user?.role === 'student' ? fallback : '/admin'), { replace: true })
  }
}

export function CodeForm({ to, devCode, resend, onCode, children, action = 'Verify and continue' }) {
  const [shown, setShown] = useState(devCode)
  const [sent, setSent] = useState(false)
  const again = useAction()
  const f = useForm({ code: '' }, () => ({ code: rules.required('Enter the 6 digit code.') }))
  const ref = useRef(null)
  useEffect(() => ref.current?.querySelector('input')?.focus(), [])
  return (
    <form className="form" noValidate ref={ref} onSubmit={f.submit((v) => onCode(v.code))}>
      {shown
        ? <Notice title={__DEMO__ ? 'Your demo code' : 'Development only'}>{__DEMO__ ? 'The demo sends no email, so your code is shown here:' : 'No email account is connected yet, so your code is shown here:'} <b className="code">{shown}</b></Notice>
        : <p>We sent a 6 digit code to {to}. It works for 15 minutes.</p>}
      <Field label="6 digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...f.text('code')} />
      {children}
      <Submit f={f}>{action}</Submit>
      {resend && <p className="small">Nothing arrived? Check your spam folder, or <button type="button" className="link" disabled={again.busy} onClick={() => again.run(async () => { const r = await resend(); setShown(r.devCode); setSent(true) })}>send a new code</button>.{sent && <span role="status"> A new code is on its way.</span>}</p>}
      {again.problem}
    </form>
  )
}

const Verify = ({ verify, devCode, onBack, step, of, fallback }) => {
  const enter = useEnter()
  return (
    <Question id="code" step={step} of={of} title="Check your email" onBack={onBack}>
      <CodeForm to={verify} devCode={devCode} resend={() => api('/auth/resend', { email: verify })} onCode={async (code) => { await api('/auth/verify', { email: verify, code }); await enter(fallback) }} />
    </Question>
  )
}

const signUpSteps = ['status', 'name', 'contact', 'age', 'finish']
const stepOf = { status: 0, name: 1, email: 2, mobile: 2, minor: 3 }

export function Register() {
  const { user } = useStore()
  const { state } = useLocation()
  const [at, setAt] = useState(0)
  const [wait, setWait] = useState(null)
  const step = signUpSteps[at]
  const f = useForm({ status: '', name: '', email: '', mobile: '', minor: '', password: '', guardian: false, consent: false, marketing: false }, (v) => ({
    name: { name: rules.required('Enter your full name.') },
    contact: { email: rules.email, mobile: rules.mobile },
    finish: { password: rules.password, guardian: v.minor === 'yes' && rules.ticked('A parent or guardian needs to agree before you can register.'), consent: rules.ticked('Agree to the terms to create an account.') },
  })[step] ?? {})
  if (user && !wait) return <Navigate to={back(state, '/student')} replace />
  const of = signUpSteps.length + 1
  const shared = { step: at + 1, of, onBack: at > 0 ? () => setAt(at - 1) : undefined }
  const pick = (name) => (value) => { f.set(name, value); setAt(at + 1) }
  const next = f.submit(async () => {
    if (step !== 'finish') return setAt(at + 1)
    try {
      setWait(await api('/auth/register', f.values))
    } catch (e) {
      // Go back to the question the message is about.
      const field = Object.keys(e.fields ?? {}).find((k) => k in stepOf)
      if (field) setAt(stepOf[field])
      throw e
    }
  })
  return (
    <div className="wrap band wizard-page">
      <Seo title="Create your free student account" noindex />
      {wait ? <Verify {...wait} step={of} of={of} fallback="/student/welcome" onBack={() => setWait(null)} />
        : step === 'status' ? (
          <Question id={step} {...shared} title="What are you studying now?" hint="Signing up is free. You pay only if you later choose a course, batch, test series or notes.">
            <Choices label="Academic status" value={f.values.status} onPick={pick('status')} options={statuses.map((s) => ({ value: s, label: s }))} />
          </Question>
        ) : step === 'age' ? (
          <Question id={step} {...shared} title="Are you 18 or older?" hint="Students under 18 need a parent or guardian to agree.">
            <Choices label="Age" value={f.values.minor} onPick={pick('minor')} options={[{ value: 'yes', label: 'No, I am under 18' }, { value: 'no', label: 'Yes, I am 18 or older' }]} />
          </Question>
        ) : (
          <Question id={step} {...shared} title={{ name: 'What is your name?', contact: 'How can we reach you?', finish: 'Choose a password' }[step]} hint={{ contact: 'We send a code to your email to confirm it is yours.' }[step]}>
            <form className="form" noValidate onSubmit={next}>
              {step === 'name' && <Field label="Student’s full name" autoComplete="name" autoFocus {...f.text('name')} />}
              {step === 'contact' && <>
                <Field label="Email" type="email" autoComplete="email" autoFocus {...f.text('email')} />
                <Field label="Mobile number" type="tel" autoComplete="tel" {...f.text('mobile')} />
              </>}
              {step === 'finish' && <>
                <Field label="Password" type="password" hint="At least 8 characters." autoComplete="new-password" autoFocus {...f.text('password')} />
                {f.values.minor === 'yes' && <Check label="My parent or guardian agrees to me creating this account." {...f.box('guardian')} />}
                <Check label={<>I agree to the <Link to="/terms-and-conditions" target="_blank">Terms & Conditions</Link> and <Link to="/privacy-policy" target="_blank">Privacy Policy</Link>.</>} {...f.box('consent')} />
                <Check label="Send me study tips and news about new batches. This is optional." {...f.box('marketing')} />
              </>}
              <Submit f={f}>{step === 'finish' ? 'Create free account' : 'Continue'}</Submit>
            </form>
          </Question>
        )}
      {!wait && <p className="after-form">Already have an account? <Link to="/login" state={state}>Sign in</Link>.</p>}
    </div>
  )
}

export function Login() {
  const { user } = useStore()
  const { state } = useLocation()
  const [wait, setWait] = useState(null)
  const enter = useEnter()
  const leaving = useRef(false)
  const f = useForm({ id: '', password: '' }, () => ({ id: rules.required('Enter your registered email or mobile number.'), password: rules.required('Enter your password.') }))
  const signIn = async (v) => {
    leaving.current = true
    const r = await api('/auth/login', v)
    if (r.verify) setWait(r)
    else await enter()
  }
  if (user && !wait && !leaving.current) return <Navigate to={back(state, user.role === 'student' ? '/student' : '/admin')} replace />
  return (
    <div className="wrap band wizard-page">
      <Seo title="Student Login" noindex />
      {wait ? <Verify {...wait} step={1} of={1} onBack={() => setWait(null)} /> : (
        <Question id="login" step={1} of={1} title="Welcome back" hint="Sign in to access your academic offerings, saved resources and questions.">
          <form className="form" noValidate onSubmit={f.submit(signIn)}>
            <Field label="Registered email or mobile number" autoComplete="username" {...f.text('id')} />
            <Field label="Password" type="password" autoComplete="current-password" {...f.text('password')} />
            <Submit f={f}>Sign in</Submit>
          </form>
          <p><Link to="/forgot-password" state={state}>Forgot your password?</Link></p>
          {__DEMO__ && <DemoLogins onPick={signIn} />}
        </Question>
      )}
      <p className="after-form">New student? <Link to="/register" state={state}>Create a free account</Link>. <Link to="/contact?type=technical">Get help signing in</Link>.</p>
    </div>
  )
}

export function Forgot() {
  const { state } = useLocation()
  const [wait, setWait] = useState(null)
  const enter = useEnter()
  const f = useForm({ id: '' }, () => ({ id: rules.required('Enter your registered email or mobile number.') }))
  const p = useForm({ password: '' }, () => ({ password: rules.password }))
  return (
    <div className="wrap band wizard-page">
      <Seo title="Choose a new password" noindex />
      {wait ? (
        <Question id="reset" step={2} of={2} title="Choose a new password" onBack={() => setWait(null)}>
          <CodeForm to="the email address of that account, if it exists" devCode={wait.devCode} action="Save and sign in" resend={() => api('/auth/forgot', { id: f.values.id })}
            onCode={async (code) => {
              const bad = rules.password(p.values.password)
              p.setErrors({ password: bad })
              if (bad) return
              await api('/auth/reset', { id: f.values.id, code, password: p.values.password })
              await enter()
            }}>
            <Field label="New password" type="password" hint="At least 8 characters." autoComplete="new-password" {...p.text('password')} />
          </CodeForm>
        </Question>
      ) : (
        <Question id="forgot" step={1} of={2} title="Reset your password" hint="Tell us which account it is and we will send a code to its email address.">
          <form className="form" noValidate onSubmit={f.submit(async (v) => setWait(await api('/auth/forgot', v)))}>
            <Field label="Registered email or mobile number" autoComplete="username" {...f.text('id')} />
            <Submit f={f}>Send code</Submit>
          </form>
          <p><Link to="/login" state={state}>Back to sign in</Link></p>
        </Question>
      )}
    </div>
  )
}

/** The first thing a new student sees. Nothing here has to be paid for. */
export function Welcome() {
  const { user } = useStore()
  const nav = useNavigate()
  return (
    <>
      <Seo title="Welcome" noindex />
      <Question id="welcome" step={1} of={1} title={`Welcome, ${user.name.split(' ')[0]}`} hint="Your free account is ready. What would you like to do first?">
        <Choices label="First step" onPick={(to) => nav(to)} options={[
          { value: '/physics-universe', label: 'Study for free', text: 'Glossary, concepts, faster calculations and a daily question', icon: BookOpen },
          { value: '/ask-agarwal-sir/submit', label: 'Ask a Physics question', text: 'Free, with a limit on open questions', icon: CircleHelp },
          { value: '/enrol', label: 'Choose a course or batch', text: 'See the options and pay only for what you pick', icon: GraduationCap },
          { value: '/student', label: 'Go to my dashboard', icon: LayoutDashboard },
        ]} />
      </Question>
    </>
  )
}
