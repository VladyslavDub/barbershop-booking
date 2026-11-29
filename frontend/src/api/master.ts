import { apiGet, apiPost, apiRequest } from './client'
import type { MasterAppointment, WorkingHours } from '../types'

export function getMasterSchedule(date: string) {
  return apiGet<MasterAppointment[]>(`/master/schedule/?date=${date}`)
}

export function getWorkingHours() {
  return apiGet<WorkingHours[]>('/master/working-hours/')
}

export function addWorkingHours(data: { weekday: number; start_time: string; end_time: string }) {
  return apiPost<WorkingHours>('/master/working-hours/', data)
}

export function deleteWorkingHours(id: number) {
  return apiRequest<void>(`/master/working-hours/${id}/`, { method: 'DELETE' })
}