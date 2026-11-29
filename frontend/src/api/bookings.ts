import { apiGet, apiPost } from './client'
import type { Appointment } from '../types'

export function getSlots(masterId: number, serviceId: number, date: string) {
  return apiGet<string[]>(`/masters/${masterId}/slots/?service=${serviceId}&date=${date}`)
}

export function createAppointment(data: {
  master: number
  service: number
  start_datetime: string
}) {
  return apiPost<Appointment>('/appointments/', data)
}

export function getMyAppointments() {
  return apiGet<Appointment[]>('/appointments/mine/')
}

export function cancelAppointment(id: number) {
  return apiPost<Appointment>(`/appointments/${id}/cancel/`)
}