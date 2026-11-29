import { useEffect, useState } from 'react'

import { getMasterSchedule } from '../api/master'
import { EmptyState, ErrorAlert, Icon, PageHeader, SkeletonList, StatusBadge } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { MasterAppointment } from '../types'

function todayLocal() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' })
}

export default function MasterSchedulePage() {
  const { t, formatDate } = useI18n()
  const formatTime = (iso: string) => formatDate(iso, { hour: '2-digit', minute: '2-digit' })
  const [date, setDate] = useState(todayLocal())
  const [appointments, setAppointments] = useState<MasterAppointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getMasterSchedule(date)
      .then(setAppointments)
      .catch(() => setError(t('schedule.loadError')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes the error text
  }, [date])

  const active = appointments.filter((a) => a.status !== 'cancelled').length

  return (
    <div className="page-narrow">
      <PageHeader
        eyebrow={t('nav.masterArea')}
        title={t('nav.mySchedule')}
        subtitle={loading ? undefined : t('schedule.active', { n: active })}
        actions={
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input w-auto"
            aria-label={t('schedule.dateLabel')}
          />
        }
      />

      {error && <ErrorAlert>{error}</ErrorAlert>}
      {loading && <SkeletonList />}
      {!loading && !error && appointments.length === 0 && (
        <EmptyState title={t('schedule.empty')} hint={t('schedule.emptyHint')} />
      )}

      {!loading && appointments.length > 0 && (
        <ol className="relative space-y-4 border-l border-ink-700 pl-6 sm:ml-16 sm:pl-8">
          {appointments.map((a) => (
            <li key={a.id} className="relative">
              <span className="absolute top-5 -left-[30.5px] h-3 w-3 rounded-full border-2 border-ink-900 bg-brass-500 sm:-left-[38.5px]" />
              <span className="absolute top-4 -left-[6rem] hidden w-14 text-right font-display text-lg font-bold tabular-nums sm:block">
                {formatTime(a.start_datetime)}
              </span>
              <div className={`card p-5 ${a.status === 'cancelled' ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{a.service_name}</p>
                  <StatusBadge status={a.status} />
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-brass-400 tabular-nums">
                  <Icon name="clock" className="h-4 w-4" />
                  {formatTime(a.start_datetime)}–{formatTime(a.end_datetime)}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-400">
                  <span className="flex items-center gap-1.5">
                    <Icon name="user" className="h-4 w-4" />
                    {a.client_name}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Icon name="phone" className="h-4 w-4" />
                    {a.client_phone || t('common.noPhone')}
                  </span>
                </div>
                {a.notes && (
                  <p className="mt-3 rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm text-ink-400">
                    {a.notes}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
