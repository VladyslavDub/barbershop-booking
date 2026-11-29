import { useEffect, useState, type FormEvent } from 'react'

import {
  createAdminMaster,
  getAdminMasters,
  getAdminServices,
  updateAdminMaster,
} from '../../api/admin'
import { errorText } from '../../api/errors'
import { Avatar, EmptyState, ErrorAlert, Icon, PageHeader, SkeletonList } from '../../components/ui'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/translations'
import type { AdminMaster, AdminService } from '../../types'

const EMPTY_FORM = {
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone: '',
  bio: '',
}

const FIELDS: { key: keyof typeof EMPTY_FORM; label: TranslationKey; type?: string; required?: boolean }[] = [
  { key: 'first_name', label: 'auth.firstName', required: true },
  { key: 'last_name', label: 'auth.lastName' },
  { key: 'email', label: 'auth.email', type: 'email', required: true },
  { key: 'password', label: 'auth.password', type: 'password', required: true },
  { key: 'phone', label: 'auth.phone' },
  { key: 'bio', label: 'adminMasters.bio' },
]

export default function AdminMastersPage() {
  const { t } = useI18n()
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
      .catch(() => setError(t('adminMasters.loadError')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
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

  return (
    <div className="page">
      <PageHeader eyebrow={t('nav.adminPanel')} title={t('nav.masters')} subtitle={t('adminMasters.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <form onSubmit={handleCreate} className="card space-y-4 p-6 lg:sticky lg:top-36 lg:self-start">
          <h2 className="font-semibold">{t('adminMasters.new')}</h2>
          <div className="grid grid-cols-2 gap-3">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label htmlFor={`m-${f.key}`} className="label">{t(f.label)}</label>
                <input
                  id={`m-${f.key}`}
                  type={f.type ?? 'text'}
                  required={f.required}
                  value={form[f.key]}
                  onChange={update(f.key)}
                  className="input"
                />
              </div>
            ))}
          </div>

          <div>
            <p className="label">{t('adminMasters.services')}</p>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => {
                const on = selected.includes(s.id)
                return (
                  <label
                    key={s.id}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition select-none ${
                      on
                        ? 'border-brass-500 bg-brass-500/15 text-brass-300'
                        : 'border-ink-700 bg-ink-850 text-ink-400 hover:border-ink-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggleService(s.id)}
                      className="sr-only"
                    />
                    {s.name}
                  </label>
                )
              })}
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            <Icon name="plus" className="h-4 w-4" />
            {submitting ? t('common.creating') : t('adminMasters.create')}
          </button>
        </form>

        <div>
          {error && <ErrorAlert>{error}</ErrorAlert>}
          {loading ? (
            <SkeletonList count={4} className="h-20" />
          ) : masters.length === 0 ? (
            <EmptyState title={t('adminMasters.empty')} hint={t('adminMasters.emptyHint')} />
          ) : (
            <ul className="card divide-y divide-ink-700 overflow-hidden">
              {masters.map((m) => {
                const name = `${m.first_name} ${m.last_name}`.trim()
                return (
                  <li
                    key={m.id}
                    className={`flex flex-col gap-3 p-5 transition hover:bg-ink-850 sm:flex-row sm:items-center sm:justify-between ${
                      m.is_active ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <Avatar name={name} photo={m.photo} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{name}</p>
                          {!m.is_active && <span className="badge border-ink-600 text-ink-400">{t('common.disabled')}</span>}
                        </div>
                        <p className="truncate text-sm text-ink-400">{m.email}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.services.length === 0 ? (
                            <span className="text-xs text-ink-400">{t('adminMasters.noServices')}</span>
                          ) : (
                            m.services.map((s) => (
                              <span key={s.id} className="chip">
                                {s.name}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggle(m)}
                      className={`btn btn-sm self-start sm:self-center ${m.is_active ? 'btn-secondary' : 'btn-primary'}`}
                    >
                      {m.is_active ? t('common.disable') : t('common.enable')}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
