import { useEffect, useState } from 'react'

import { getServices } from '../api/services'
import type { Service } from '../types'

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getServices()
      .then(setServices)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="p-8">Loading...</p>
  if (error) return <p className="p-8 text-red-600">{error}</p>

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Services</h1>
      <ul className="space-y-3">
        {services.map((s) => (
          <li key={s.id} className="rounded-lg border p-4">
            <h2 className="text-xl font-bold">{s.name}</h2>
            <p className="text-gray-600">{s.description}</p>
            <p className="text-2xl font-bold">${s.price}</p>
            <p className="text-gray-500">{s.duration_minutes} minutes</p>
          </li>
        ))}
      </ul>
    </div>
  )
}