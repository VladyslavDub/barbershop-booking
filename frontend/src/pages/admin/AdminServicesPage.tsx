import { useEffect, useState, type FormEvent } from 'react'

import { createAdminService, getAdminServices, updateAdminService } from '../../api/admin'
import { errorText } from '../../api/errors'
import { EmptyState, ErrorAlert, Icon, PageHeader, SkeletonList } from '../../components/ui'
import { useI18n } from '../../i18n/context'
import type { AdminService } from '../../types'

const EMPTY_FORM = { name: '', description: '', price: '', duration: '' }

export default function AdminServicesPage() {
  const { t, formatPrice } = useI18n()
  const [services, setServices] = useState<AdminService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getAdminServices()
      .then(setServices)
      .catch(() => setError(t('adminServices.loadError')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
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

  return (
    <div className="page">
      <PageHeader eyebrow={t('nav.adminPanel')} title={t('nav.services')} subtitle={t('adminServices.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={handleCreate} className="card space-y-4 p-6 lg:sticky lg:top-36 lg:self-start">
          <h2 className="font-semibold">{t('adminServices.new')}</h2>
          <div>
            <label htmlFor="svc-name" className="label">{t('adminServices.name')}</label>
            <input id="svc-name" required value={form.name} onChange={update('name')} className="input" />
          </div>
          <div>
            <label htmlFor="svc-desc" className="label">{t('adminServices.description')}</label>
            <input id="svc-desc" value={form.description} onChange={update('description')} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="svc-price" className="label">{t('adminServices.price')}</label>
              <input
                id="svc-price"
                required
                type="number"
                step="0.01"
                value={form.price}
                onChange={update('price')}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="svc-dur" className="label">{t('adminServices.duration')}</label>
              <input
                id="svc-dur"
                required
                type="number"
                min="1"
                value={form.duration}
                onChange={update('duration')}
                className="input"
              />
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            <Icon name="plus" className="h-4 w-4" />
            {submitting ? t('common.creating') : t('adminServices.create')}
          </button>
        </form>

        <div>
          {error && <ErrorAlert>{error}</ErrorAlert>}
          {loading ? (
            <SkeletonList count={4} className="h-20" />
          ) : services.length === 0 ? (
            <EmptyState title={t('adminServices.empty')} hint={t('adminServices.emptyHint')} />
          ) : (
            <ul className="card divide-y divide-ink-700 overflow-hidden">
              {services.map((s) => (
                <li
                  key={s.id}
                  className={`flex flex-col gap-3 p-5 transition hover:bg-ink-850 sm:flex-row sm:items-center sm:justify-between ${
                    s.is_active ? '' : 'opacity-60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{s.name}</p>
                      {!s.is_active && <span className="badge border-ink-600 text-ink-400">{t('common.disabled')}</span>}
                    </div>
                    {s.description && <p className="mt-0.5 text-sm text-ink-400">{s.description}</p>}
                    <p className="mt-1.5 flex items-center gap-3 text-sm">
                      <span className="font-display font-bold whitespace-nowrap text-brass-400">{formatPrice(s.price)}</span>
                      <span className="flex items-center gap-1 text-ink-400">
                        <Icon name="clock" className="h-3.5 w-3.5" /> {t('common.min', { n: s.duration_minutes })}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggle(s)}
                    className={`btn btn-sm self-start sm:self-center ${s.is_active ? 'btn-secondary' : 'btn-primary'}`}
                  >
                    {s.is_active ? t('common.disable') : t('common.enable')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
