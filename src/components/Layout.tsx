import { useState, type ReactNode } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useApp } from '../app/AppContext'
import { ROLE_LABEL } from '../lib/catalog'
import type { Role } from '../lib/types'
import { Avatar } from './ui'

const NAV: Record<Role, [string, string][]> = {
  senior: [['/', 'Home'], ['/ask', 'Ask for help'], ['/helpers', 'Matches'], ['/schedule', 'Schedule'], ['/profile', 'Profile']],
  family: [['/', 'Home'], ['/ask', 'Ask for help'], ['/helpers', 'Matches'], ['/schedule', 'Schedule'], ['/profile', 'Profile']],
  helper: [['/', 'Home'], ['/requests', 'Open requests'], ['/schedule', 'My schedule'], ['/profile', 'Profile']],
  admin: [['/', 'Overview'], ['/screening', 'Screening'], ['/feedback', 'Feedback'], ['/profile', 'Profile']],
  org_admin: [['/', 'Overview'], ['/schedule', 'Visits'], ['/profile', 'Profile']],
}

export function Layout({ children }: { children: ReactNode }) {
  const { me, api, act } = useApp()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  return (
    <>
      <a className="skip" href="#main">Skip to main content</a>
      {api.mode === 'demo' && <DemoBar />}
      <header className={'topbar' + (open ? ' open' : '')}>
        <div className="wrap">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-mark" aria-hidden="true">g</span> Grandpal
          </Link>
          {me && (
            <>
              <button className="btn-secondary menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
                {open ? 'Close menu' : 'Menu'}
              </button>
              <nav className="nav" id="main-nav" aria-label="Main">
                {NAV[me.role].map(([to, label]) => (
                  <NavLink key={to} to={to} end onClick={() => setOpen(false)}>{label}</NavLink>
                ))}
              </nav>
              <div className="who">
                <Avatar p={me} />
                <div className="small"><b>{me.full_name}</b><br /><span className="muted">{ROLE_LABEL[me.role]}</span></div>
                <button className="btn-ghost" onClick={() => act(async () => { await api.signOut(); nav('/') })}>Sign out</button>
              </div>
            </>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1}><div className="wrap">{children}</div></main>
    </>
  )
}

function DemoBar() {
  const { api, me, act } = useApp()
  const nav = useNavigate()
  return (
    <div className="demo-bar">
      <div className="wrap">
        <span>Demo mode: sample people, saved only in this browser. Add Supabase keys to go live.</span>
        <span className="row">
          {me && <button onClick={() => act(async () => { await api.signOut(); nav('/') })}>Switch person</button>}
          <button onClick={() => act(() => api.resetDemo!(), 'Demo data reset')}>Reset demo data</button>
        </span>
      </div>
    </div>
  )
}
