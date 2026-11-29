import { apiGet } from './client'
import type { Service } from '../types'

export function getServices() {
  return apiGet<Service[]>('/services/')
}