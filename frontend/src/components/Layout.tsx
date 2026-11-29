import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n/context'
import type { TranslationKey } from '../i18n/translations'
import { Icon, LanguageSwitcher } from './ui'

type NavItem = { to: string; label: TranslationKey }

const PUBLIC_LINKS: NavItem[] = [
  { to: '/', label: 'nav.services' },
  { to: '/masters', label: 'nav.masters' },
]

const ROLE_LINKS: Record<string, { title: TranslationKey; links: NavItem[] }> = {
  client: { title: 'nav.myAccount', links: [{ to: '/my-appointments', label: 'nav.myAppointments' }] },
  master: {
    title: 'nav.masterArea',
    links: [
      { to: '/master/schedule', label: 'nav.mySchedule' },
      { to: '/master/hours', label: 'nav.workingHours' },
    ],
  },
  admin: {
    title: 'nav.adminPanel',
    links: [
      { to: '/admin/dashboard', label: 'nav.dashboard' },
      { to: '/admin/services', label: 'nav.services' },
      { to: '/admin/masters', label: 'nav.masters' },
      { to: '/admin/clients', label: 'nav.clients' },
    ],
  },
}

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition ${
    isActive ? 'bg-brass-500/10 text-brass-300' : 'text-ink-400 hover:text-ink-100'
  }`
}

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brass-500 text-ink-950">
        <Icon name="scissors" className="h-5 w-5" />
      </span>
      <span className="font-display text-xl font-bold tracking-tight">
        Barber<span className="text-brass-500">shop</span>
      </span>
    </Link>
  )
}

export default function Layout() {
  const { user, loading, logout } = useAuth()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  // Close the mobile menu on navigation without an extra effect.
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setOpen(false)
  }

  const role = user ? ROLE_LINKS[user.role] : undefined

  const authBlock = !loading && (
    user ? (
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-xs text-ink-400">{user.email}</span>
        <button onClick={logout} className="btn btn-ghost btn-sm shrink-0">
          {t('nav.logout')}
        </button>
      </div>
    ) : (
      <div className="flex items-center gap-2">
        <Link to="/login" className="btn btn-ghost btn-sm">
          {t('nav.login')}
        </Link>
        <Link to="/register" className="btn btn-secondary btn-sm">
          {t('nav.register')}
        </Link>
      </div>
    )
  )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-700/70 bg-ink-900/85 backdrop-blur-lg">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Logo />

          <div className="ml-6 hidden items-center gap-1 md:flex">
            {PUBLIC_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end className={navClass}>
                {t(l.label)}
              </NavLink>
            ))}
          </div>

          <div className="ml-auto hidden min-w-0 items-center gap-3 md:flex">
            {authBlock}
            <LanguageSwitcher />
            <Link to="/book" className="btn btn-primary btn-sm shrink-0">
              {t('nav.bookNow')}
            </Link>
          </div>

          <div className="ml-auto flex items-center gap-1 md:hidden">
            <LanguageSwitcher />
            <button
              onClick={() => setOpen((v) => !v)}
              className="btn btn-ghost"
              aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
              aria-expanded={open}
            >
              <Icon name={open ? 'close' : 'menu'} />
            </button>
          </div>
        </nav>

        {open && (
          <div className="border-t border-ink-700/70 px-4 pt-3 pb-5 md:hidden">
            <div className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end className={navClass}>
                  {t(l.label)}
                </NavLink>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink-700/70 pt-4">
              {authBlock}
              <Link to="/book" className="btn btn-primary btn-sm shrink-0">
                {t('nav.bookNow')}
              </Link>
            </div>
          </div>
        )}

        {role && (
          <div className="border-t border-ink-700/70 bg-ink-850/60">
            <div className="mx-auto flex max-w-6xl items-center gap-3 overflow-x-auto px-4 py-2 sm:px-6">
              <span className="eyebrow shrink-0 pr-2">{t(role.title)}</span>
              {role.links.map((l) => (
                <NavLink key={l.to} to={l.to} className={navClass}>
                  {t(l.label)}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink-700/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-ink-400 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Barbershop · {t('footer.tagline')}</p>
          <p>Django REST Framework · React · TypeScript</p>
        </div>
      </footer>
    </div>
  )
}
