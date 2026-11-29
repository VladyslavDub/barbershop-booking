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