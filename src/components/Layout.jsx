import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { footerNav, legalNav, mainNav, site } from '../data/site.js'
import { useStore } from '../lib/store.jsx'
import { useReveal } from '../lib/reveal.js'
import { Logo } from './ui.jsx'

function NavItem({ item }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  const active = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
  if (!item.children) return <li><Link className={active ? 'nav-link active' : 'nav-link'} to={item.to}>{item.label}</Link></li>
  return (
    <li ref={ref} className="has-menu"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
      onBlur={(e) => !ref.current.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); ref.current.querySelector('button').focus() } }}>
      <Link className={active ? 'nav-link active' : 'nav-link'} to={item.to}>{item.label}</Link>
      <button type="button" className="nav-toggle" aria-expanded={open} aria-label={`${item.label} menu`} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>
      <ul className="menu" hidden={!open}>
        {item.children.map((c) => (
          <li key={c.to}><NavLink end to={c.to}>{c.label}{c.note && <span className="menu-note">{c.note}</span>}</NavLink></li>
        ))}
      </ul>
    </li>
  )
}

function Header() {
  const { user, basket } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.body.classList.toggle('locked', open)
    const close = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => { window.removeEventListener('keydown', close); document.body.classList.remove('locked') }
  }, [open])
  const account = user ? ['My account', '/student'] : ['Student Login', '/login']
  return (
    <header className="site-head">
      <div className="utility">
        <ul className="wrap">
          {site.preview && <li className="utility-note">Development preview: accounts, forms and payments are simulated</li>}
          <li><Link to="/parent-corner">Parent Corner</Link></li>
          <li><Link to="/contact">Contact Us</Link></li>
          <li><Link to={account[1]}>{account[0]}</Link></li>
        </ul>
      </div>
      <div className="bar wrap">
        <Link to="/" className="logo-link" aria-label="PhyQNorth home"><Logo /></Link>
        <nav className="main-nav" aria-label="Main">
          <ul>{mainNav.map((i) => <NavItem key={i.to} item={i} />)}</ul>
        </nav>
        <Link to="/search" className="icon-btn" aria-label="Search Physics Universe">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.8" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m13 13 5 5" stroke="currentColor" strokeWidth="1.8" /></svg>
        </Link>
        <Link to="/enrol" className="btn btn-primary btn-enrol">Enrol Now{basket.length > 0 && <span className="count" aria-label={`, ${basket.length} selected`}>{basket.length}</span>}</Link>
        <button type="button" className="icon-btn burger" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
          <span className="sr">{open ? 'Close menu' : 'Open menu'}</span>
          <svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d={open ? 'M4 4l12 12M16 4 4 16' : 'M2 5h16M2 10h16M2 15h16'} stroke="currentColor" strokeWidth="1.8" /></svg>
        </button>
      </div>
      <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile" hidden={!open}>
        {mainNav.map((i) => i.children
          ? <details key={i.to}><summary>{i.label}</summary><ul>{i.children.map((c) => <li key={c.to}><Link to={c.to}>{c.label}</Link></li>)}</ul></details>
          : <Link key={i.to} to={i.to}>{i.label}</Link>)}
        <Link to="/parent-corner">Parent Corner</Link>
        <Link to="/contact">Contact Us</Link>
        <Link to="/faq">FAQs</Link>
        <Link to={account[1]}>{account[0]}</Link>
      </nav>
    </header>
  )
}

function Footer({ simple }) {
  const { contact, social } = site
  const contacts = [
    contact.phone && [contact.phone, `tel:${contact.phone}`],
    contact.whatsapp && ['WhatsApp', `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`],
    contact.email && [contact.email, `mailto:${contact.email}`],
  ].filter(Boolean)
  const channels = Object.entries({ YouTube: social.youtube, Instagram: social.instagram, Facebook: social.facebook, LinkedIn: social.linkedin }).filter(([, u]) => u)
  return (
    <footer className="site-foot">
      <div className="wrap">
        {!simple && (
          <div className="foot-top">
            <div className="foot-brand">
              <Logo light />
              <p>{site.tagline}<br />{site.strapline}</p>
              {[...contacts, ...channels].length > 0 && <ul>{[...contacts, ...channels].map(([l, u]) => <li key={l}><a href={u}>{l}</a></li>)}</ul>}
            </div>
            {footerNav.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <h2>{g.title}</h2>
                <ul>{g.links.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul>
              </nav>
            ))}
          </div>
        )}
        <div className="foot-legal">
          <ul>{(simple ? [...legalNav.slice(0, 4), ['Contact Us', '/contact']] : legalNav).map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul>
          <p>© {new Date().getFullYear()} PhyQNorth. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { pathname, hash } = useLocation()
  const main = useRef(null)
  const first = useRef(true)
  useReveal(main)
  // Account and checkout screens keep their frame; every other page fades in as a whole.
  const frame = pathname.startsWith('/student') ? 'student' : pathname
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (hash) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    main.current?.focus({ preventScroll: true })
  }, [pathname, hash])
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {site.preview && <p className="preview-line">Development preview: accounts, forms and payments are simulated</p>}
      <Header />
      <main id="main" ref={main} tabIndex={-1}>
        <Suspense fallback={<div className="loading wrap" aria-busy="true">Loading…</div>}><div className="page" key={frame}><Outlet /></div></Suspense>
      </main>
      <Footer simple={pathname.startsWith('/enrol')} />
    </>
  )
}
