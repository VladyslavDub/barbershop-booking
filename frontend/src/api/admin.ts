import { apiGet } from './client'
import type { DashboardStats } from '../types'

export function getDashboard(dateFrom: string, dateTo: string) {
  return apiGet<DashboardStats>(`/admin/dashboard/?date_from=${dateFrom}&date_to=${dateTo}`)
}