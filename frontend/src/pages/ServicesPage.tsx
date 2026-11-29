import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getServices } from '../api/services'
import { EmptyState, ErrorAlert, Icon } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { Service } from '../types'

export default function ServicesPage() {
  const { t, formatPrice } = useI18n()
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getServices()
      .then(setServices)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = [
    ['3', t('home.statSteps')],
    ['24/7', t('home.statOnline')],
    ['0', t('home.statDouble')],
  ]

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink-700/70">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(201_162_77/0.18),transparent_60%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_22px,rgb(255_255_255/0.015)_22px_23px)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="eyebrow mb-4">{t('home.eyebrow')}</p>
          <h1 className="max-w-3xl font-display text-4xl leading-tight font-bold sm:text-6xl">
            {t('home.title1')}
            <br />
            <span className="text-brass-500">{t('home.title2')}</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-ink-400">{t('home.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/book" className="btn btn-primary btn-lg">
              {t('home.ctaBook')} <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <Link to="/masters" className="btn btn-secondary btn-lg">
              {t('home.ctaMasters')}
            </Link>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-ink-700/70 pt-6">
            {stats.map(([value, label]) => (
              <div key={label}>
                <dt className="font-display text-2xl font-bold text-ink-100">{value}</dt>
                <dd className="text-xs text-ink-400">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Services */}
      <section className="page">
        <div className="mb-8">
          <p className="eyebrow mb-2">{t('home.menu')}</p>
          <h2 className="font-display text-3xl font-bold">{t('home.servicesTitle')}</h2>
        </div>

        {error && <ErrorAlert>{error}</ErrorAlert>}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="skeleton h-48" />
            ))}
          </div>
        ) : !error && services.length === 0 ? (
          <EmptyState title={t('home.empty')} hint={t('home.emptyHint')} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <li key={s.id} className="card card-hover group flex flex-col p-6">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-brass-500/30 bg-brass-500/10 text-brass-400">
                    <Icon name="scissors" />
                  </span>
                  <p className="font-display text-2xl font-bold whitespace-nowrap text-brass-400">
                    {formatPrice(s.price)}
                  </p>
                </div>
                <h3 className="text-lg font-semibold">{s.name}</h3>
                {s.description && <p className="mt-1.5 flex-1 text-sm text-ink-400">{s.description}</p>}
                <div className="mt-5 flex items-center justify-between border-t border-ink-700 pt-4">
                  <span className="flex items-center gap-1.5 text-sm text-ink-400">
                    <Icon name="clock" className="h-4 w-4" />
                    {t('common.min', { n: s.duration_minutes })}
                  </span>
                  <Link
                    to="/book"
                    className="flex items-center gap-1 text-sm font-semibold text-brass-400 transition group-hover:gap-2"
                  >
                    {t('home.book')} <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
