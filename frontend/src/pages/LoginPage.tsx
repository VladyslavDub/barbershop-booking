import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { getDemoStatus, type DemoRole } from '../api/auth'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthCard, Icon } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { TranslationKey } from '../i18n/translations'

const DEMO_ROLES: { role: DemoRole; label: TranslationKey; icon: 'user' | 'scissors' | 'star'; home: string }[] = [
  { role: 'client', label: 'demo.client', icon: 'user', home: '/book' },
  { role: 'master', label: 'demo.master', icon: 'scissors', home: '/master/schedule' },
  { role: 'admin', label: 'demo.owner', icon: 'star', home: '/admin/dashboard' },
]

export default function LoginPage() {
  const { login, demoLogin } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<TranslationKey | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [demoEnabled, setDemoEnabled] = useState(false)

  useEffect(() => {
    getDemoStatus()
      .then((s) => setDemoEnabled(s.enabled))
      .catch(() => setDemoEnabled(false))
  }, [])

  async function handleDemo(role: DemoRole, home: string) {
    setError(null)
    setSubmitting(true)
    try {
      await demoLogin(role)
      navigate(home)
    } catch {
      setError('demo.error')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError('auth.tooMany')
      } else {
        setError('login.invalid')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      footer={
        <>
          {t('login.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-brass-400 hover:text-brass-300">
            {t('nav.register')}
          </Link>
        </>
      }
    >
      {demoEnabled && (
        <div className="mb-6">
          <p className="label">{t('demo.title')}</p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ROLES.map((d) => (
              <button
                key={d.role}
                type="button"
                disabled={submitting}
                onClick={() => handleDemo(d.role, d.home)}
                className="choice flex flex-col items-center gap-1.5 px-2 py-3 text-center text-xs font-semibold disabled:opacity-50"
              >
                <Icon name={d.icon} className="h-5 w-5 text-brass-400" />
                {t(d.label)}
              </button>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-3 text-xs text-ink-400">
            <span className="h-px flex-1 bg-ink-700" />
            {t('demo.or')}
            <span className="h-px flex-1 bg-ink-700" />
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="label">{t('auth.email')}</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="password" className="label">{t('auth.password')}</label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </div>
        {error && <p role="alert" className="alert-error">{t(error)}</p>}
        <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
          {submitting ? t('login.submitting') : t('login.submit')}
        </button>
      </form>
    </AuthCard>
  )
}
