import { useEffect, useState } from 'react'

import { getDashboard } from '../../api/admin'
import type { DashboardStats } from '../../types'

function localDate(d: Date) {
  return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' })
}

function firstDayOfMonth() {
  const now = new Date()
  return localDate(new Date(now.getFullYear(), now.getMonth(), 1))
}

export default function AdminDashboardPage() {
  const [dateFrom, setDateFrom] = useState(firstDayOfMonth())
  const [dateTo, setDateTo] = useState(localDate(new Date()))
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (dateFrom > dateTo) {
      setError('Start date must not be later than end date')
      return
    }
    setLoading(true)
    setError(null)
    getDashboard(dateFrom, dateTo)
      .then(setStats)
      .catch(() => setError('Failed to load statistics'))
      .finally(() => setLoading(false))
  }, [dateFrom, dateTo])

  return (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Dashboard</h1>

      <div className="mb-6 flex items-center gap-3">
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded border p-2"
        />
        <span>-</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded border p-2"
        />
      </div>

      {error && <p className="text-red-600">{error}</p>}
      {loading && !error && <p>Loading...</p>}

      {stats && !error && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-gray-500">Appointments</p>
              <p className="text-3xl font-bold">{stats.appointments_total}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-gray-500">Revenue (completed)</p>
              <p className="text-3xl font-bold">{stats.revenue}</p>
            </div>
          </div>

          <section>
            <h2 className="mb-2 text-xl font-semibold">By status</h2>
            <ul className="space-y-1">
              {Object.entries(stats.appointments_by_status).map(([status, count]) => (
                <li key={status} className="flex justify-between rounded border p-2">
                  <span className="uppercase">{status}</span>
                  <span>{count}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-2 gap-4">
            <section>
              <h2 className="mb-2 text-xl font-semibold">Top services</h2>
              <ul className="space-y-1">
                {stats.top_services.map((s) => (
                  <li key={s.name} className="flex justify-between rounded border p-2">
                    <span>{s.name}</span>
                    <span>{s.count}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="mb-2 text-xl font-semibold">Top masters</h2>
              <ul className="space-y-1">
                {stats.top_masters.map((m) => (
                  <li key={m.name} className="flex justify-between rounded border p-2">
                    <span>{m.name}</span>
                    <span>{m.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}