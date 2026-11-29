import { apiGet, apiPost } from './client'
import type { User } from '../types'

export function register(data: {
  email: string
  password: string
  first_name: string
  last_name?: string
  phone?: string
}) {
  return apiPost<User>('/auth/register/', data)
}

export function login(email: string, password: string) {
  return apiPost<User>('/auth/login/', { email, password })
}

export function logout() {
  return apiPost<void>('/auth/logout/')
}

export function getMe() {
  return apiGet<User>('/auth/me/')
}