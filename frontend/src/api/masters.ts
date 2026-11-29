import { apiGet } from './client'
import type { Master } from '../types'

export function getMasters() {
  return apiGet<Master[]>('/masters/')
}