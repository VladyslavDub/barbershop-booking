export interface Service {
  id: number
  name: string
  description: string
  price: string
  duration_minutes: number
}

export interface Master {
  id: number
  first_name: string
  last_name: string
  bio: string
  photo: string | null
  services: Service[]
}

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  phone: string
  role: 'client' | 'master' | 'admin'
}

export interface Appointment {
  id: number
  master: number
  master_name: string
  service: number
  service_name: string
  start_datetime: string
  end_datetime: string
  status: 'confirmed' | 'completed' | 'cancelled' | 'no_show'
  price_at_booking: string
}

export interface MasterAppointment {
  id: number
  client_name: string
  client_phone: string
  service_name: string
  start_datetime: string
  end_datetime: string
  status: 'confirmed' | 'completed' | 'cancelled' | 'no_show'
  notes: string
}

export interface WorkingHours {
  id: number
  weekday: number
  start_time: string
  end_time: string
}

export interface DashboardStats {
  period: {from: string, to: string}
  appointments_total: number
  appointments_by_status: Record<string, number>
  revenue: string
  top_services: {name: string, count: number}[]
  top_masters: {name: string, count: number}[]
}

export interface AdminService extends Service {
  is_active: boolean
}

export interface AdminMaster extends Master {
  email: string
  is_active: boolean
}

export interface AdminClient {
  id: number
  email: string
  first_name: string
  last_name: string
  phone: string
  is_active: boolean
  date_joined: string
  appointments_count: number
}