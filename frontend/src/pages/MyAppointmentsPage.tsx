import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { cancelAppointment, getMyAppointments } from '../api/bookings'
import { ApiError } from '../api/client'
import { EmptyState, ErrorAlert, Icon, PageHeader, SkeletonList, StatusBadge } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { Appointment } from '../types'

export default function MyAppointmentsPage() {
  const { t, formatPrice, formatDate } = useI18n()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMyAppointments()
      .then(setAppointments)
      .catch(() => setError(t('appointments.loadError')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, [])

  async function handleCancel(id: number) {
    setError(null)
    try {
      const updated = await cancelAppointment(id)
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)))
    } catch (err) {
      const detail =
        err instanceof ApiError
          ? (err.data as { detail?: string } | null)?.detail
          : undefined
      setError(detail ?? t('appointments.cancelError'))
    }
  }

  return (
    <div className="page-narrow">
      <PageHeader
        eyebrow={t('nav.myAccount')}
        title={t('appointments.title')}
        actions={
          <Link to="/book" className="btn btn-primary">
            <Icon name="plus" className="h-4 w-4" /> {t('appointments.new')}
          </Link>
        }
      />
      {error && <ErrorAlert>{error}</ErrorAlert>}
      {loading ? (
        <SkeletonList />
      ) : appointments.length === 0 ? (
        <EmptyState title={t('appointments.empty')} hint={t('appointments.emptyHint')} />
      ) : (
        <ul className="space-y-3">
          {appointments.map((a) => (
            <li
              key={a.id}
              className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brass-500/30 bg-brass-500/10 text-brass-400">
                  <Icon name="calendar" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{a.service_name}</p>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-400">
                    {a.master_name} · {formatDate(a.start_datetime, { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                  <p className="mt-1 font-display font-bold text-brass-400">{formatPrice(a.price_at_booking)}</p>
                </div>
              </div>
              {a.status === 'confirmed' && (
                <button onClick={() => handleCancel(a.id)} className="btn btn-danger btn-sm self-start sm:self-center">
                  {t('appointments.cancel')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
