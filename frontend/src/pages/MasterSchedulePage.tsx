import { useEffect, useState } from 'react'

import { getMasterSchedule } from '../api/master'
import type { MasterAppointment } from '../types'

function todayLocal() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' })
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  })
}

export default function MasterSchedulePage() {
  const [date, setDate] = useState(todayLocal())
  const [appointments, setAppointments] = useState<MasterAppointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getMasterSchedule(date)
      .then(setAppointments)
      .catch(() => setError('Failed to load schedule'))
      .finally(() => setLoading(false))
  }, [date])

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">My schedule</h1>
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="mb-6 rounded border p-2"
      />

      {loading && <p>Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && appointments.length === 0 && (
        <p className="text-gray-500">No appointments on this day</p>
      )}

      <ul className="space-y-3">
        {appointments.map((a) => (
          <li key={a.id} className="rounded-lg border p-4">
            <p className="font-semibold">
              {formatTime(a.start_datetime)}-{formatTime(a.end_datetime)} · {a.service_name}
            </p>
            <p className="text-gray-500">
              {a.client_name} · {a.client_phone || 'no phone'}
            </p>
            <p className="text-sm uppercase">{a.status}</p>
            {a.notes && <p className="mt-1 text-sm">{a.notes}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}