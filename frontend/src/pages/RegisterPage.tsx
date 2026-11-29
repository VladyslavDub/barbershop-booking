import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthCard } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { TranslationKey } from '../i18n/translations'

type FieldErrors = Record<string, string[]>

export default function RegisterPage() {
  const { register } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    password: '',
  })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<TranslationKey | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSubmitting(true)
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.data) {
        setFieldErrors(err.data as FieldErrors)
      } else if (err instanceof ApiError && err.status === 429) {
        setError('auth.tooMany')
      } else {
        setError('register.generic')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function renderErrors(field: string) {
    return fieldErrors[field]?.map((msg) => (
      <p key={msg} className="field-error">
        {msg}
      </p>
    ))
  }

  function inputClass(field: string) {
    return `input ${fieldErrors[field] ? 'border-red-500/60' : ''}`
  }

  return (
    <AuthCard
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      footer={
        <>
          {t('register.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-brass-400 hover:text-brass-300">
            {t('nav.login')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="first_name" className="label">{t('auth.firstName')}</label>
            <input
              id="first_name"
              required
              autoComplete="given-name"
              value={form.first_name}
              onChange={update('first_name')}
              className={inputClass('first_name')}
            />
            {renderErrors('first_name')}
          </div>
          <div>
            <label htmlFor="last_name" className="label">{t('auth.lastName')}</label>
            <input
              id="last_name"
              autoComplete="family-name"
              value={form.last_name}
              onChange={update('last_name')}
              className={inputClass('last_name')}
            />
            {renderErrors('last_name')}
          </div>
        </div>
        <div>
          <label htmlFor="phone" className="label">{t('auth.phone')}</label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+380..."
            value={form.phone}
            onChange={update('phone')}
            className={inputClass('phone')}
          />
          {renderErrors('phone')}
        </div>
        <div>
          <label htmlFor="email" className="label">{t('auth.email')}</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={update('email')}
            className={inputClass('email')}
          />
          {renderErrors('email')}
        </div>
        <div>
          <label htmlFor="password" className="label">{t('auth.password')}</label>
          <input
            id="password"
            type="password"
            required
            autoComplete="new-password"
            value={form.password}
            onChange={update('password')}
            className={inputClass('password')}
          />
          {renderErrors('password')}
        </div>

        {error && <p role="alert" className="alert-error">{t(error)}</p>}

        <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
          {submitting ? t('register.submitting') : t('register.submit')}
        </button>
      </form>
    </AuthCard>
  )
}
