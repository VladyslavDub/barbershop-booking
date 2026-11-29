import { useEffect, useState, type FormEvent } from 'react'

import {
  createAdminMaster,
  getAdminMasters,
  getAdminServices,
  updateAdminMaster,
} from '../../api/admin'
import { errorText } from '../../api/errors'
import type { AdminMaster, AdminService } from '../../types'

const EMPTY_FORM = {
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone: '',
  bio: '',
}

export default function AdminMastersPage() {
  const [masters, setMasters] = useState<AdminMaster[]>([])
  const [services, setServices] = useState<AdminService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [selected, setSelected] = useState<number[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([getAdminMasters(), getAdminServices()])
      .then(([m, s]) => {
        setMasters(m)
        setServices(s.filter((x) => x.is_active))
      })
      .catch(() => setError('Failed to load data'))
      .finally(() => setLoading(false))
  }, [])

  function update(field: keyof typeof EMPTY_FORM) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  function toggleService(id: number) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const created = await createAdminMaster({ ...form, services: selected })
      setMasters((prev) => [...prev, created])
      setForm(EMPTY_FORM)
      setSelected([])
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggle(master: AdminMaster) {
  setError(null)
  try {
    await updateAdminMaster(master.id, { is_active: !master.is_active })
    setMasters(await getAdminMasters())
  } catch (err) {
    setError(errorText(err))
  }
}

  if (loading) return <p className="p-8">Loading...</p>

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Masters</h1>

      <form onSubmit={handleCreate} className="mb-8 grid grid-cols-2 gap-3 rounded-lg border p-4">
        <input required type="email" placeholder="Email" value={form.email} onChange={update('email')} className="rounded border p-2" />
        <input required type="password" placeholder="Password" value={form.password} onChange={update('password')} className="rounded border p-2" />
        <input required placeholder="First name" value={form.first_name} onChange={update('first_name')} className="rounded border p-2" />
        <input placeholder="Last name" value={form.last_name} onChange={update('last_name')} className="rounded border p-2" />
        <input placeholder="Phone" value={form.phone} onChange={update('phone')} className="rounded border p-2" />
        <input placeholder="Bio" value={form.bio} onChange={update('bio')} className="rounded border p-2" />

        <div className="col-span-2 flex flex-wrap gap-4">
          {services.map((s) => (
            <label key={s.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={selected.includes(s.id)}
                onChange={() => toggleService(s.id)}
              />
              {s.name}
            </label>
          ))}
        </div>

        <button type="submit" disabled={submitting} className="col-span-2 rounded bg-black p-2 text-white disabled:opacity-50">
          {submitting ? 'Creating...' : 'Create master'}
        </button>
      </form>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      <ul className="space-y-3">
        {masters.map((m) => (
          <li
            key={m.id}
            className={`flex items-center justify-between rounded-lg border p-4 ${m.is_active ? '' : 'opacity-50'}`}
          >
            <div>
              <p className="font-semibold">
                {m.first_name} {m.last_name}
                {!m.is_active && <span className="ml-2 text-sm uppercase">disabled</span>}
              </p>
              <p className="text-sm text-gray-500">{m.email}</p>
              <p className="text-sm">{m.services.map((s) => s.name).join(', ') || 'No services'}</p>
            </div>
            <button onClick={() => handleToggle(m)} className="rounded border px-3 py-1 hover:bg-gray-100">
              {m.is_active ? 'Disable' : 'Enable'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}