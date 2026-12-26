import { Component, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { footerNav, legalNav, mainNav, site } from '../data/site.js'
import { useStore } from '../lib/store.jsx'
import { useReveal } from '../lib/reveal.js'
import { ChevronDown, Menu, X } from 'lucide-react'
import { DemoFrame } from '../demo/Demo.jsx'
import { Logo } from './ui.jsx'

function NavItem({ item }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => setOpen(false), [pathname])
  const active = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
  const link = <Link to={item.to} className={active ? 'active' : undefined} aria-current={pathname === item.to ? 'page' : undefined}>{item.label}</Link>
  if (!item.children) return <li>{link}</li>
  return (
    <li ref={ref} className="has-menu"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
      onBlur={(e) => !ref.current.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); ref.current.querySelector('button').focus() } }}>
      {link}
      <button type="button" aria-expanded={open} aria-label={`${item.label} menu`} onClick={() => setOpen(!open)}><ChevronDown size={18} aria-hidden="true" /></button>
      <ul className="menu" hidden={!open}>{item.children.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul>
    </li>
  )
}

function Header() {
  const { user, basket, unread } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.body.classList.toggle('locked', open)
    const close = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => { window.removeEventListener('keydown', close); document.body.classList.remove('locked') }
  }, [open])
  const [accountLabel, account] = !user ? ['Student Login', '/login'] : user.role === 'student' ? [unread ? `My account (${unread} new)` : 'My account', '/student'] : ['Staff area', '/admin']
  const extra = [['Parent Corner', '/parent-corner'], ['Contact Us', '/contact'], ['FAQs', '/faq'], [accountLabel, account]]
  return (
    <header className="site-head">
      <div className="utility"><ul className="wide">{extra.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul></div>
      <div className="bar wide">
        <Link to="/" className="logo-link" aria-label="PhyQNorth home"><Logo /></Link>
        <nav className="main-nav" aria-label="Main"><ul>{mainNav.map((i) => <NavItem key={i.to} item={i} />)}</ul></nav>
        <Link to="/enrol" className="btn btn-gold">Enrol Now{basket.length > 0 && <span className="count" aria-label={`, ${basket.length} selected`}>{basket.length}</span>}</Link>
        <button type="button" className="burger" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
          <span className="sr">{open ? 'Close menu' : 'Open menu'}</span>
          {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
      </div>
      <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile" hidden={!open}>
        <ul>
          {[...mainNav.map((i) => [i.label, i.to]), ...extra].map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}
        </ul>
      </nav>
    </header>
  )
}

function Footer({ slim }) {
  useStore() // contact details can change while the page is open
  const { contact, social } = site
  const direct = [
    contact.phone && [contact.phone, `tel:${contact.phone}`],
    contact.whatsapp && ['WhatsApp', `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`],
    contact.email && [contact.email, `mailto:${contact.email}`],
    ...Object.entries({ YouTube: social.youtube, Instagram: social.instagram, Facebook: social.facebook, LinkedIn: social.linkedin }).filter(([, u]) => u),
  ].filter(Boolean)
  return (
    <footer className={slim ? 'site-foot slim' : 'site-foot'}>
      <div className="wide">
        {!slim && <div className="foot-main">
          {footerNav.map(([title, links]) => <nav key={title} aria-label={title}><h2>{title}</h2><ul>{links.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul></nav>)}
        </div>}
        {!slim && direct.length > 0 && <ul className="foot-direct">{direct.map(([l, u]) => <li key={l}><a href={u}>{l}</a></li>)}</ul>}
        <div className="foot-small">
          <ul>{legalNav.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul>
          <p>© {new Date().getFullYear()} PhyQNorth. All rights reserved.</p>
          {site.payments === 'test' && <p>Preview: payments are for testing and no money moves.</p>}
        </div>
      </div>
    </footer>
  )
}

/** If a page breaks, the menu stays usable and the visitor can carry on. */
class Guard extends Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidUpdate(before) { if (this.state.broken && before.at !== this.props.at) this.setState({ broken: false }) }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <div className="wrap band stack">
        <h1>This page could not be shown</h1>
        <p>Please load it again. If it keeps happening, <a href="/contact?type=technical">tell us</a>.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Load again</button>
      </div>
    )
  }
}

export default function Layout() {
  const { pathname, hash } = useLocation()
  const main = useRef(null)
  const first = useRef(true)
  useReveal(main)
  // Account screens keep their frame; every other page fades in as a whole.
  const frame = pathname.startsWith('/student') ? 'student' : pathname.startsWith('/admin') ? 'admin' : pathname
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (hash) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    main.current?.focus({ preventScroll: true })
  }, [pathname, hash])
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" ref={main} tabIndex={-1}>
        <Guard at={pathname}><Suspense fallback={<div className="loading wrap" aria-busy="true">Loading…</div>}><div className="page" key={frame}>{__DEMO__ ? <DemoFrame><Outlet /></DemoFrame> : <Outlet />}</div></Suspense></Guard>
      </main>
      <Footer slim={frame === 'student' || frame === 'admin'} />
    </>
  )
}
