import { apiGet } from './client'
import type { MasterAppointment } from '../types'

export function getMasterSchedule(date: string) {
  return apiGet<MasterAppointment[]>(`/master/schedule/?date=${date}`)
}