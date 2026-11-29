import { apiGet, apiPost, apiRequest } from './client'
import type { AdminService, DashboardStats } from '../types'

export function getDashboard(dateFrom: string, dateTo: string) {
  return apiGet<DashboardStats>(`/admin/dashboard/?date_from=${dateFrom}&date_to=${dateTo}`)
}

export function getAdminServices() {
  return apiGet<AdminService[]>('/admin/services/')
}

export function createAdminService(data: {
  name: string
  description: string
  price: string
  duration_minutes: number
}) {
  return apiPost<AdminService>('/admin/services/', data)
}

export function updateAdminService(id: number, data: Partial<AdminService>) {
  return apiRequest<AdminService>(`/admin/services/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}