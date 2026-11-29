import { apiGet, apiPost, apiRequest } from './client'
import type { AdminClient, AdminMaster, AdminService, DashboardStats } from '../types'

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

export function getAdminMasters() {
  return apiGet<AdminMaster[]>('/admin/masters/')
}

export function createAdminMaster(data: {
  email: string
  password: string
  first_name: string
  last_name: string
  phone: string
  bio: string
  services: number[]
}) {
  return apiPost<AdminMaster>('/admin/masters/', data)
}

export function updateAdminMaster(id: number, data: { is_active: boolean }) {
  return apiRequest<AdminMaster>(`/admin/masters/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function getAdminClients(search: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return apiGet<AdminClient[]>(`/admin/clients/${query}`)
}

export function updateAdminClient(id: number, data: { is_active: boolean }) {
  return apiRequest<AdminClient>(`/admin/clients/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}