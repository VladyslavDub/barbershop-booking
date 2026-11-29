import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { createAppointment, getSlots } from '../api/bookings'
import { ApiError } from '../api/client'
import { getMasters } from '../api/masters'
import { getServices } from '../api/services'
import { useAuth } from '../auth/AuthContext'
import type { Master, Service } from '../types'

function choiceClass(selected: boolean) {
  return `rounded border px-4 py-2 ${selected ? 'bg-black text-white' : 'hover:bg-gray-100'}`
}

export default function BookingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [services, setServices] = useState<Service[]>([])
  const [masters, setMasters] = useState<Master[]>([])
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [masterId, setMasterId] = useState<number | null>(null)
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [slotsLoaded, setSlotsLoaded] = useState(false)
  const [time, setTime] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    getServices().then(setServices)
    getMasters().then(setMasters)
  }, [])

  const availableMasters = masters.filter((m) =>
    m.services.some((s) => s.id === serviceId),
  )

  useEffect(() => {
    setTime(null)
    setSlots([])
    setSlotsLoaded(false)
    if (!masterId || !serviceId || !date) return
    getSlots(masterId, serviceId, date)
      .then((data) => {
        setSlots(data)
        setSlotsLoaded(true)
      })
      .catch(() => setError('Failed to load time slots'))
  }, [masterId, serviceId, date])

  async function handleSubmit() {
    if (!user) {
      navigate('/login')
      return
    }
    if (!masterId || !serviceId || !time) return
    setError(null)
    setSubmitting(true)
    try {
      await createAppointment({
        master: masterId,
        service: serviceId,
        start_datetime: `${date}T${time}:00`,
      })
      navigate('/my-appointments')
    } catch (err) {
      const detail =
        err instanceof ApiError
          ? (err.data as { detail?: string } | null)?.detail
          : undefined
      setError(detail ?? 'Could not create appointment')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">Book an appointment</h1>

      {/* 1. Service */}
      <section>
        <h2 className="mb-3 text-xl font-semibold">1. Service</h2>
        <div className="flex flex-wrap gap-2">
          {services.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setServiceId(s.id)
                setMasterId(null)
              }}
              className={choiceClass(s.id === serviceId)}
            >
              {s.name} · {s.price} · {s.duration_minutes} min
            </button>
          ))}
        </div>
      </section>

      {/* 2. Master */}
      {serviceId && (
        <section>
          <h2 className="mb-3 text-xl font-semibold">2. Master</h2>
          {availableMasters.length === 0 ? (
            <p className="text-gray-500">No masters provide this service</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableMasters.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMasterId(m.id)}
                  className={choiceClass(m.id === masterId)}
                >
                  {m.first_name} {m.last_name}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Date */}
      {masterId && (
        <section>
          <h2 className="mb-3 text-xl font-semibold">3. Date</h2>
          <input
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded border p-2"
          />
        </section>
      )}

      {/* 4. Time */}
      {masterId && date && (
        <section>
          <h2 className="mb-3 text-xl font-semibold">4. Time</h2>
          {slotsLoaded && slots.length === 0 ? (
            <p className="text-gray-500">No free time on this day</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => (
                <button
                  key={slot}
                  onClick={() => setTime(slot)}
                  className={choiceClass(slot === time)}
                >
                  {slot}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Confirm */}
      {time && (
        <section>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded bg-black px-6 py-3 text-white disabled:opacity-50"
          >
            {submitting ? 'Booking...' : user ? 'Book' : 'Log in to book'}
          </button>
        </section>
      )}

      {error && <p className="text-red-600">{error}</p>}
    </div>
  )
}