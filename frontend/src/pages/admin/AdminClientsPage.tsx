import { useEffect, useState } from 'react'

import { getAdminClients, updateAdminClient } from '../../api/admin'
import { errorText } from '../../api/errors'
import { Avatar, EmptyState, ErrorAlert, Icon, PageHeader, SkeletonList } from '../../components/ui'
import { useI18n } from '../../i18n/context'
import type { AdminClient } from '../../types'

export default function AdminClientsPage() {
  const { t, formatDate } = useI18n()
  const [clients, setClients] = useState<AdminClient[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // debounce: wait 300 ms after the last keystroke so we don't send a request per letter
    const timer = setTimeout(() => {
      setLoading(true)
      setError(null)
      getAdminClients(search)
        .then(setClients)
        .catch(() => setError(t('adminClients.loadError')))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes the error text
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
    <div className="page">
      <PageHeader eyebrow={t('nav.adminPanel')} title={t('nav.clients')} subtitle={t('adminClients.subtitle')} />

      <div className="relative mb-6">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          placeholder={t('adminClients.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input py-3 pl-11"
          aria-label={t('adminClients.search')}
        />
      </div>

      {error && <ErrorAlert>{error}</ErrorAlert>}

      {loading ? (
        <SkeletonList count={4} className="h-16" />
      ) : clients.length === 0 ? (
        <EmptyState title={t('adminClients.empty')} hint={t('adminClients.emptyHint')} />
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1fr_1fr_110px_110px_100px] gap-4 border-b border-ink-700 px-5 py-3 text-xs font-medium tracking-wide text-ink-400 uppercase md:grid">
            <span>{t('adminClients.client')}</span>
            <span>{t('adminClients.contacts')}</span>
            <span className="text-right">{t('adminClients.visits')}</span>
            <span>{t('adminClients.joined')}</span>
            <span />
          </div>
          <ul className="divide-y divide-ink-700">
            {clients.map((c) => {
              const name = `${c.first_name} ${c.last_name}`.trim() || c.email
              return (
                <li
                  key={c.id}
                  className={`grid gap-3 px-5 py-4 transition odd:bg-ink-850/40 hover:bg-ink-850 md:grid-cols-[1fr_1fr_110px_110px_100px] md:items-center md:gap-4 ${
                    c.is_active ? '' : 'opacity-60'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{name}</p>
                      {!c.is_active && (
                        <span className="badge mt-0.5 border-red-400/30 bg-red-400/10 text-red-300">{t('adminClients.blocked')}</span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 text-sm text-ink-400">
                    <p className="truncate">{c.email}</p>
                    <p>{c.phone || t('common.noPhone')}</p>
                  </div>
                  <p className="text-sm tabular-nums md:text-right">
                    <span className="text-ink-400 md:hidden">{t('adminClients.appointments')}</span>
                    <span className="font-semibold">{c.appointments_count}</span>
                  </p>
                  <p className="text-sm text-ink-400 tabular-nums">
                    <span className="md:hidden">{t('adminClients.joined')}: </span>
                    {formatDate(c.date_joined, { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </p>
                  <button
                    onClick={() => handleToggle(c)}
                    className={`btn btn-sm justify-self-start md:justify-self-end ${c.is_active ? 'btn-danger' : 'btn-secondary'}`}
                  >
                    {c.is_active ? t('adminClients.block') : t('adminClients.unblock')}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
