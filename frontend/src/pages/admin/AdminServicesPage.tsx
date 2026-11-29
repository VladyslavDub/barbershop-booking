import { useEffect, useState, type FormEvent } from 'react'

import { createAdminService, getAdminServices, updateAdminService } from '../../api/admin'
import { errorText } from '../../api/errors'
import type { AdminService } from '../../types'

const EMPTY_FORM = { name: '', description: '', price: '', duration: '' }

export default function AdminServicesPage() {
  const [services, setServices] = useState<AdminService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getAdminServices()
      .then(setServices)
      .catch(() => setError('Failed to load services'))
      .finally(() => setLoading(false))
  }, [])

  function update(field: keyof typeof EMPTY_FORM) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const created = await createAdminService({
        name: form.name,
        description: form.description,
        price: form.price,
        duration_minutes: Number(form.duration),
      })
      setServices((prev) => [...prev, created])
      setForm(EMPTY_FORM)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggle(service: AdminService) {
    setError(null)
    try {
      const updated = await updateAdminService(service.id, { is_active: !service.is_active })
      setServices((prev) => prev.map((s) => (s.id === service.id ? updated : s)))
    } catch (err) {
      setError(errorText(err))
    }
  }

  if (loading) return <p className="p-8">Loading...</p>

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Services</h1>

      <form onSubmit={handleCreate} className="mb-8 grid grid-cols-2 gap-3 rounded-lg border p-4">
        <input
          required
          placeholder="Name"
          value={form.name}
          onChange={update('name')}
          className="rounded border p-2"
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={update('description')}
          className="rounded border p-2"
        />
        <input
          required
          type="number"
          step="0.01"
          placeholder="Price"
          value={form.price}
          onChange={update('price')}
          className="rounded border p-2"
        />
        <input
          required
          type="number"
          min="1"
          placeholder="Duration (min)"
          value={form.duration}
          onChange={update('duration')}
          className="rounded border p-2"
        />
        <button
          type="submit"
          disabled={submitting}
          className="col-span-2 rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {submitting ? 'Creating...' : 'Create service'}
        </button>
      </form>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      <ul className="space-y-3">
        {services.map((s) => (
          <li
            key={s.id}
            className={`flex items-center justify-between rounded-lg border p-4 ${
              s.is_active ? '' : 'opacity-50'
            }`}
          >
            <div>
              <p className="font-semibold">{s.name}</p>
              {s.description && <p className="text-sm text-gray-500">{s.description}</p>}
              <p className="text-sm">
                {s.price} · {s.duration_minutes} min
                {!s.is_active && <span className="ml-2 uppercase">disabled</span>}
              </p>
            </div>
            <button
              onClick={() => handleToggle(s)}
              className="rounded border px-3 py-1 hover:bg-gray-100"
            >
              {s.is_active ? 'Disable' : 'Enable'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}