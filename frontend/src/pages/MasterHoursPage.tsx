import { useEffect, useState } from 'react'

import { ApiError } from '../api/client'
import { addWorkingHours, deleteWorkingHours, getWorkingHours } from '../api/master'
import type { WorkingHours } from '../types'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function errorText(err: unknown): string {
  if (err instanceof ApiError && err.data && typeof err.data === 'object') {
    const data = err.data as Record<string, unknown>
    const first = Object.values(data)[0]
    if (Array.isArray(first)) return String(first[0])
    if (typeof first === 'string') return first
  }
  return 'Something went wrong'
}

export default function MasterHoursPage() {
  const [hours, setHours] = useState<WorkingHours[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<number, { start: string; end: string }>>({})

  useEffect(() => {
    getWorkingHours()
      .then(setHours)
      .catch(() => setError('Failed to load working hours'))
      .finally(() => setLoading(false))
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
      setError(`${DAYS[day]}: ${errorText(err)}`)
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

  if (loading) return <p className="p-8">Loading...</p>

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Working hours</h1>
      {error && <p className="mb-4 text-red-600">{error}</p>}

      <div className="space-y-4">
        {DAYS.map((name, day) => {
          const dayHours = hours
            .filter((h) => h.weekday === day)
            .sort((a, b) => a.start_time.localeCompare(b.start_time))
          const draft = drafts[day] ?? { start: '', end: '' }

          return (
            <div key={day} className="rounded-lg border p-4">
              <h2 className="mb-2 font-semibold">{name}</h2>

              {dayHours.length === 0 ? (
                <p className="mb-2 text-sm text-gray-500">Day off</p>
              ) : (
                <ul className="mb-2 space-y-1">
                  {dayHours.map((h) => (
                    <li key={h.id} className="flex items-center gap-3">
                      <span>
                        {h.start_time.slice(0, 5)}-{h.end_time.slice(0, 5)}
                      </span>
                      <button
                        onClick={() => handleDelete(h.id)}
                        className="text-sm text-red-600 underline"
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={draft.start}
                  onChange={(e) => setDraft(day, 'start', e.target.value)}
                  className="rounded border p-1"
                />
                <span>-</span>
                <input
                  type="time"
                  value={draft.end}
                  onChange={(e) => setDraft(day, 'end', e.target.value)}
                  className="rounded border p-1"
                />
                <button onClick={() => handleAdd(day)} className="rounded border px-3 py-1 hover:bg-gray-100">
                  Add
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}