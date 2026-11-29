import { useEffect, useState } from 'react'

import { getDashboard } from '../../api/admin'
import { ErrorAlert, Icon, PageHeader, StatusLabel } from '../../components/ui'
import { useI18n } from '../../i18n/context'
import { STATUS_BAR } from '../../utils/format'
import type { DashboardStats } from '../../types'

function localDate(d: Date) {
  return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' })
}

function firstDayOfMonth() {
  const now = new Date()
  return localDate(new Date(now.getFullYear(), now.getMonth(), 1))
}

function RankList({ title, items }: { title: string; items: { name: string; count: number }[] }) {
  const { t } = useI18n()
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <section className="card p-6">
      <h2 className="mb-5 font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-ink-400">{t('dashboard.noData')}</p>
      ) : (
        <ol className="space-y-4">
          {items.map((item, i) => (
            <li key={item.name}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${
                      i === 0 ? 'bg-brass-500 text-ink-950' : 'bg-ink-700 text-ink-400'
                    }`}
                  >
                    {i + 1}
                  </span>
                  {item.name}
                </span>
                <span className="font-semibold tabular-nums">{item.count}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
                <div
                  className="h-full rounded-full bg-brass-500"
                  style={{ width: `${(item.count / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default function AdminDashboardPage() {
  const { t, formatPrice } = useI18n()
  const [dateFrom, setDateFrom] = useState(firstDayOfMonth())
  const [dateTo, setDateTo] = useState(localDate(new Date()))
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (dateFrom > dateTo) {
      setError(t('dashboard.dateError'))
      return
    }
    setLoading(true)
    setError(null)
    getDashboard(dateFrom, dateTo)
      .then(setStats)
      .catch(() => setError(t('dashboard.loadError')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes the error text
  }, [dateFrom, dateTo])

  const byStatus = stats ? Object.entries(stats.appointments_by_status) : []
  const statusTotal = byStatus.reduce((sum, [, c]) => sum + c, 0)
  const completed = stats?.appointments_by_status.completed ?? 0

  const kpis = stats
    ? [
        { label: t('dashboard.appointments'), value: String(stats.appointments_total), icon: 'calendar' as const },
        { label: t('dashboard.revenue'), value: formatPrice(stats.revenue), icon: 'money' as const },
        { label: t('dashboard.completed'), value: String(completed), icon: 'check' as const },
        {
          label: t('dashboard.completedShare'),
          value: statusTotal ? `${Math.round((completed / statusTotal) * 100)}%` : '—',
          icon: 'star' as const,
        },
      ]
    : []

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('nav.adminPanel')}
        title={t('nav.dashboard')}
        actions={
          <div className="card flex items-center gap-2 p-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input w-auto border-transparent bg-transparent px-2 py-1.5"
              aria-label={t('dashboard.from')}
            />
            <span className="text-ink-400">→</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input w-auto border-transparent bg-transparent px-2 py-1.5"
              aria-label={t('dashboard.to')}
            />
          </div>
        }
      />

      {error && <ErrorAlert>{error}</ErrorAlert>}

      {loading && !error && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
      )}

      {stats && !error && !loading && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpis.map((k, i) => (
              <div
                key={k.label}
                className={`card p-5 ${i === 1 ? 'border-brass-500/40 bg-gradient-to-br from-brass-500/15 to-ink-800' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium tracking-wide text-ink-400 uppercase">{k.label}</p>
                  <span className="text-brass-500">
                    <Icon name={k.icon} className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 font-display text-3xl font-bold tabular-nums sm:text-4xl">{k.value}</p>
              </div>
            ))}
          </div>

          <section className="card p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold">{t('dashboard.byStatus')}</h2>
              <span className="text-sm text-ink-400 tabular-nums">{t('dashboard.total', { n: statusTotal })}</span>
            </div>
            {statusTotal > 0 && (
              <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-ink-700">
                {byStatus.map(([status, count]) => (
                  <div
                    key={status}
                    className={STATUS_BAR[status] ?? 'bg-ink-600'}
                    style={{ width: `${(count / statusTotal) * 100}%` }}
                    title={`${status}: ${count}`}
                  />
                ))}
              </div>
            )}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {byStatus.map(([status, count]) => (
                <li key={status} className="rounded-xl border border-ink-700 bg-ink-850 p-3">
                  <span className="flex items-center gap-2 text-xs text-ink-400">
                    <span className={`h-2 w-2 rounded-full ${STATUS_BAR[status] ?? 'bg-ink-600'}`} />
                    <StatusLabel status={status} />
                  </span>
                  <span className="mt-1 block text-xl font-bold tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <RankList title={t('dashboard.topServices')} items={stats.top_services} />
            <RankList title={t('dashboard.topMasters')} items={stats.top_masters} />
          </div>
        </div>
      )}
    </div>
  )
}
