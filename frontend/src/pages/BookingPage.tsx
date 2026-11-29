import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { createAppointment, getSlots } from '../api/bookings'
import { ApiError } from '../api/client'
import { getMasters } from '../api/masters'
import { getServices } from '../api/services'
import { useAuth } from '../auth/AuthContext'
import { Avatar, Icon, PageHeader } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { Master, Service } from '../types'

function Step({
  n,
  title,
  done,
  children,
}: {
  n: number
  title: string
  done: boolean
  children: ReactNode
}) {
  return (
    <section className="relative pl-12">
      <span
        className={`absolute top-0 left-0 flex h-8 w-8 items-center justify-center rounded-full border text-sm font-semibold ${
          done ? 'border-brass-500 bg-brass-500 text-ink-950' : 'border-ink-600 bg-ink-850 text-ink-400'
        }`}
      >
        {done ? <Icon name="check" className="h-4 w-4" /> : n}
      </span>
      <h2 className="mb-4 pt-0.5 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export default function BookingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { t, locale, formatPrice } = useI18n()

  const [services, setServices] = useState<Service[]>([])
  const [masters, setMasters] = useState<Master[]>([])
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [masterId, setMasterId] = useState<number | null>(null)
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [slotsLoaded, setSlotsLoaded] = useState(false)
  const [time, setTime] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    getServices().then(setServices)
    getMasters().then(setMasters)
  }, [])

  const availableMasters = masters.filter((m) =>
    m.services.some((s) => s.id === serviceId),
  )
  const service = services.find((s) => s.id === serviceId)
  const master = masters.find((m) => m.id === masterId)

  useEffect(() => {
    setTime(null)
    setSlots([])
    setSlotsLoaded(false)
    if (!masterId || !serviceId || !date) return
    getSlots(masterId, serviceId, date)
      .then((data) => {
        setSlots(data)
        setSlotsLoaded(true)
      })
      .catch(() => setError(t('booking.slotsError')))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes the error text
  }, [masterId, serviceId, date])

  async function handleSubmit() {
    if (!user) {
      navigate('/login')
      return
    }
    if (!masterId || !serviceId || !time) return
    setError(null)
    setSubmitting(true)
    try {
      await createAppointment({
        master: masterId,
        service: serviceId,
        start_datetime: `${date}T${time}:00`,
      })
      navigate('/my-appointments')
    } catch (err) {
      const detail =
        err instanceof ApiError
          ? (err.data as { detail?: string } | null)?.detail
          : undefined
      setError(detail ?? t('booking.createError'))
    } finally {
      setSubmitting(false)
    }
  }

  const summaryRows: [string, string][] = [
    [t('booking.service'), service?.name ?? '—'],
    [t('booking.master'), master ? `${master.first_name} ${master.last_name}` : '—'],
    [
      t('booking.date'),
      date
        ? new Date(`${date}T00:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })
        : '—',
    ],
    [t('booking.time'), time ?? '—'],
  ]

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('booking.eyebrow')}
        title={t('booking.title')}
        subtitle={t('booking.subtitle')}
      />

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          {/* 1. Service */}
          <Step n={1} title={t('booking.step1')} done={!!serviceId}>
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setServiceId(s.id)
                    setMasterId(null)
                  }}
                  className={`choice p-4 ${s.id === serviceId ? 'choice-active' : ''}`}
                  aria-pressed={s.id === serviceId}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{s.name}</span>
                    <span className="font-display font-bold whitespace-nowrap text-brass-400">{formatPrice(s.price)}</span>
                  </div>
                  <span className="mt-2 flex items-center gap-1.5 text-xs text-ink-400">
                    <Icon name="clock" className="h-3.5 w-3.5" />
                    {t('common.min', { n: s.duration_minutes })}
                  </span>
                </button>
              ))}
            </div>
          </Step>

          {/* 2. Master */}
          {serviceId && (
            <Step n={2} title={t('booking.step2')} done={!!masterId}>
              {availableMasters.length === 0 ? (
                <p className="text-sm text-ink-400">{t('booking.noMasters')}</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {availableMasters.map((m) => {
                    const name = `${m.first_name} ${m.last_name}`.trim()
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMasterId(m.id)}
                        className={`choice flex items-center gap-3 p-3 ${m.id === masterId ? 'choice-active' : ''}`}
                        aria-pressed={m.id === masterId}
                      >
                        <Avatar name={name} photo={m.photo} size="sm" />
                        <span className="font-semibold">{name}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </Step>
          )}

          {/* 3. Date */}
          {masterId && (
            <Step n={3} title={t('booking.step3')} done={!!date}>
              <input
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input max-w-xs"
              />
            </Step>
          )}

          {/* 4. Time */}
          {masterId && date && (
            <Step n={4} title={t('booking.step4')} done={!!time}>
              {slotsLoaded && slots.length === 0 ? (
                <p className="text-sm text-ink-400">{t('booking.noSlots')}</p>
              ) : !slotsLoaded ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {Array.from({ length: 10 }, (_, i) => (
                    <div key={i} className="skeleton h-11 rounded-xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setTime(slot)}
                      className={`choice rounded-xl py-2.5 text-center text-sm font-medium tabular-nums ${
                        slot === time ? 'choice-active text-brass-300' : ''
                      }`}
                      aria-pressed={slot === time}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </Step>
          )}
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="eyebrow mb-4">{t('booking.summary')}</p>
            <dl className="space-y-3 text-sm">
              {summaryRows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-400">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex items-end justify-between border-t border-ink-700 pt-5">
              <span className="text-sm text-ink-400">{t('booking.total')}</span>
              <span className="font-display text-3xl font-bold text-brass-400">
                {service ? formatPrice(service.price) : '—'}
              </span>
            </div>

            {error && <p role="alert" className="alert-error mt-5">{error}</p>}

            <button
              onClick={handleSubmit}
              disabled={!time || submitting}
              className="btn btn-primary btn-lg mt-6 w-full"
            >
              {submitting ? t('booking.submitting') : user ? t('booking.confirm') : t('booking.loginToBook')}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
