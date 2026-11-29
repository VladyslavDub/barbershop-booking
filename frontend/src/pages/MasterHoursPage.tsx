import { useEffect, useState } from 'react'

import { errorText } from '../api/errors'
import { addWorkingHours, deleteWorkingHours, getWorkingHours } from '../api/master'
import { ErrorAlert, Icon, PageHeader, SkeletonList } from '../components/ui'
import { useI18n } from '../i18n/context'
import type { WorkingHours } from '../types'

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]

export default function MasterHoursPage() {
  const { t, weekdayName } = useI18n()
  const [hours, setHours] = useState<WorkingHours[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<number, { start: string; end: string }>>({})

  useEffect(() => {
    getWorkingHours()
      .then(setHours)
      .catch(() => setError(t('hours.loadError')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, [])

  function setDraft(day: number, field: 'start' | 'end', value: string) {
    setDrafts((prev) => {
      const current = prev[day] ?? { start: '', end: '' }
      return {
        ...prev,
        [day]: { ...current, [field]: value },
      }
    })
  }

  async function handleAdd(day: number) {
    const draft = drafts[day]
    if (!draft?.start || !draft?.end) return
    setError(null)
    try {
      const created = await addWorkingHours({
        weekday: day,
        start_time: draft.start,
        end_time: draft.end,
      })
      setHours((prev) => [...prev, created])
      setDrafts((prev) => ({ ...prev, [day]: { start: '', end: '' } }))
    } catch (err) {
      setError(`${weekdayName(day)}: ${errorText(err)}`)
    }
  }

  async function handleDelete(id: number) {
    setError(null)
    try {
      await deleteWorkingHours(id)
      setHours((prev) => prev.filter((h) => h.id !== id))
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <div className="page-narrow">
      <PageHeader
        eyebrow={t('nav.masterArea')}
        title={t('nav.workingHours')}
        subtitle={t('hours.subtitle')}
      />
      {error && <ErrorAlert>{error}</ErrorAlert>}

      {loading ? (
        <SkeletonList count={7} className="h-20" />
      ) : (
        <div className="card divide-y divide-ink-700 overflow-hidden">
          {WEEKDAYS.map((day) => {
            const name = weekdayName(day)
            const dayHours = hours
              .filter((h) => h.weekday === day)
              .sort((a, b) => a.start_time.localeCompare(b.start_time))
            const draft = drafts[day] ?? { start: '', end: '' }

            return (
              <div key={day} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
                <div className="flex items-center gap-3 sm:w-32 sm:shrink-0">
                  <span
                    className={`h-2 w-2 rounded-full ${dayHours.length ? 'bg-emerald-400' : 'bg-ink-600'}`}
                  />
                  <h2 className="font-semibold">{name}</h2>
                </div>

                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {dayHours.length === 0 ? (
                    <span className="text-sm text-ink-400">{t('hours.dayOff')}</span>
                  ) : (
                    dayHours.map((h) => (
                      <span
                        key={h.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-brass-500/30 bg-brass-500/10 py-1 pr-1 pl-3 text-sm text-brass-300 tabular-nums"
                      >
                        {h.start_time.slice(0, 5)}–{h.end_time.slice(0, 5)}
                        <button
                          onClick={() => handleDelete(h.id)}
                          className="rounded-md p-1 text-brass-300/70 transition hover:bg-red-500/20 hover:text-red-300"
                          aria-label={t('hours.delete', { range: `${h.start_time.slice(0, 5)}–${h.end_time.slice(0, 5)}` })}
                        >
                          <Icon name="close" className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={draft.start}
                    onChange={(e) => setDraft(day, 'start', e.target.value)}
                    className="input w-auto px-3 py-2"
                    aria-label={t('hours.start', { day: name })}
                  />
                  <span className="text-ink-400">–</span>
                  <input
                    type="time"
                    value={draft.end}
                    onChange={(e) => setDraft(day, 'end', e.target.value)}
                    className="input w-auto px-3 py-2"
                    aria-label={t('hours.end', { day: name })}
                  />
                  <button
                    onClick={() => handleAdd(day)}
                    className="btn btn-secondary px-3 py-2"
                    aria-label={t('hours.add', { day: name })}
                  >
                    <Icon name="plus" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
