import { useEffect, useState } from 'react'

import { cancelAppointment, getMyAppointments } from '../api/bookings'
import { ApiError } from '../api/client'
import type { Appointment } from '../types'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Kyiv',
  })
}

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMyAppointments()
      .then(setAppointments)
      .catch(() => setError('Failed to load appointments'))
      .finally(() => setLoading(false))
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
      setError(detail ?? 'Could not cancel appointment')
    }
  }

  if (loading) return <p className="p-8">Loading...</p>

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">My appointments</h1>
      {error && <p className="mb-4 text-red-600">{error}</p>}
      {appointments.length === 0 ? (
        <p className="text-gray-500">No appointments yet</p>
      ) : (
        <ul className="space-y-3">
          {appointments.map((a) => (
            <li key={a.id} className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="font-semibold">{a.service_name}</p>
                <p className="text-gray-500">
                  {a.master_name} · {formatDateTime(a.start_datetime)}
                </p>
                <p className="text-sm">
                  {a.price_at_booking} · <span className="uppercase">{a.status}</span>
                </p>
              </div>
              {a.status === 'confirmed' && (
                <button
                  onClick={() => handleCancel(a.id)}
                  className="rounded border px-3 py-1 hover:bg-gray-100"
                >
                  Cancel
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}