import { useEffect, useState } from 'react'

import { getAdminClients, updateAdminClient } from '../../api/admin'
import { errorText } from '../../api/errors'
import type { AdminClient } from '../../types'

export default function AdminClientsPage() {
  const [clients, setClients] = useState<AdminClient[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // debounce: чекаємо 300 мс після останнього символу, щоб не слати запит на кожну літеру
    const timer = setTimeout(() => {
      setLoading(true)
      setError(null)
      getAdminClients(search)
        .then(setClients)
        .catch(() => setError('Failed to load clients'))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  async function handleToggle(client: AdminClient) {
    setError(null)
    try {
      const updated = await updateAdminClient(client.id, { is_active: !client.is_active })
      setClients((prev) => prev.map((c) => (c.id === client.id ? updated : c)))
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Clients</h1>

      <input
        placeholder="Search by name, email or phone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-6 w-full rounded border p-2"
      />

      {error && <p className="mb-4 text-red-600">{error}</p>}
      {loading && <p>Loading...</p>}
      {!loading && clients.length === 0 && <p className="text-gray-500">No clients found</p>}

      <ul className="space-y-3">
        {clients.map((c) => (
          <li
            key={c.id}
            className={`flex items-center justify-between rounded-lg border p-4 ${
              c.is_active ? '' : 'opacity-50'
            }`}
          >
            <div>
              <p className="font-semibold">
                {c.first_name} {c.last_name}
                {!c.is_active && <span className="ml-2 text-sm uppercase">blocked</span>}
              </p>
              <p className="text-sm text-gray-500">
                {c.email} · {c.phone || 'no phone'}
              </p>
              <p className="text-sm">
                Appointments: {c.appointments_count} · Joined{' '}
                {new Date(c.date_joined).toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv' })}
              </p>
            </div>
            <button onClick={() => handleToggle(c)} className="rounded border px-3 py-1 hover:bg-gray-100">
              {c.is_active ? 'Block' : 'Unblock'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}