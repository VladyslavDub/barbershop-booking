export const STATUS_BAR: Record<string, string> = {
  confirmed: 'bg-amber-400',
  completed: 'bg-emerald-400',
  cancelled: 'bg-red-400',
  no_show: 'bg-ink-600',
}

export const STATUSES = ['confirmed', 'completed', 'cancelled', 'no_show'] as const

export function isKnownStatus(status: string): status is (typeof STATUSES)[number] {
  return (STATUSES as readonly string[]).includes(status)
}
