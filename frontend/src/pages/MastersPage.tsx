import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getMasters } from '../api/masters'
import { Avatar, EmptyState, ErrorAlert, PageHeader } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { Master } from '../types'

export default function MastersPage() {
  const { t } = useI18n()
  const [masters, setMasters] = useState<Master[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getMasters()
      .then(setMasters)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="page">
      <PageHeader eyebrow={t('masters.eyebrow')} title={t('masters.title')} subtitle={t('masters.subtitle')} />

      {failed && <ErrorAlert>{t('masters.loadError')}</ErrorAlert>}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="skeleton h-64" />
          ))}
        </div>
      ) : !failed && masters.length === 0 ? (
        <EmptyState title={t('masters.empty')} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {masters.map((m) => {
            const name = `${m.first_name} ${m.last_name}`.trim()
            return (
              <li key={m.id} className="card card-hover flex flex-col p-6">
                <div className="flex items-center gap-4">
                  <Avatar name={name} photo={m.photo} size="lg" />
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-bold">{name}</h2>
                    <p className="text-sm text-ink-400">{t('masters.servicesCount', { n: m.services.length })}</p>
                  </div>
                </div>
                {m.bio && <p className="mt-4 text-sm leading-relaxed text-ink-400">{m.bio}</p>}
                <div className="mt-4 flex flex-1 flex-wrap content-start gap-2">
                  {m.services.map((s) => (
                    <span key={s.id} className="chip">
                      {s.name}
                    </span>
                  ))}
                </div>
                <Link to="/book" className="btn btn-secondary mt-6 w-full">
                  {t('masters.bookWith', { name: m.first_name })}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
