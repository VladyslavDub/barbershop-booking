import { useEffect, useState } from 'react'

import { getMasters } from '../api/masters'
import type { Master } from '../types'

export default function MastersPage() {
  const [masters, setMasters] = useState<Master[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMasters()
      .then(setMasters)
      .catch(() => setError('Failed to load masters'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="p-8">Loading...</p>
  if (error) return <p className="p-8 text-red-600">{error}</p>

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Masters</h1>
      <ul className="space-y-4">
        {masters.map((m) => (
          <li key={m.id} className="flex gap-4 rounded-lg border p-4">
            {m.photo ? (
              <img
                src={m.photo}
                alt={`${m.first_name} ${m.last_name}`}
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-200 text-xl font-bold text-gray-500">
                {m.first_name.charAt(0)}
              </div>
            )}

            <div>
              <h2 className="text-lg font-semibold">
                {m.first_name} {m.last_name}
              </h2>
              {m.bio && <p className="text-gray-500">{m.bio}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {m.services.map((s) => (
                  <span key={s.id} className="rounded-full bg-gray-100 px-3 py-1 text-sm">
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}