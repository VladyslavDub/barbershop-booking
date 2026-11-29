import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'

type FieldErrors = Record<string, string[]>

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    password: '',
  })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSubmitting(true)
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.data) {
        setFieldErrors(err.data as FieldErrors)
      } else if (err instanceof ApiError && err.status === 429) {
        setError('Too many attempts. Try again in a minute.')
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function renderErrors(field: string) {
    return fieldErrors[field]?.map((msg) => (
      <p key={msg} className="mt-1 text-sm text-red-600">
        {msg}
      </p>
    ))
  }

  return (
    <div className="mx-auto max-w-sm p-8">
      <h1 className="mb-6 text-3xl font-bold">Register</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            required
            placeholder="First name"
            value={form.first_name}
            onChange={update('first_name')}
            className="w-full rounded border p-2"
          />
          {renderErrors('first_name')}
        </div>
        <div>
          <input
            placeholder="Last name"
            value={form.last_name}
            onChange={update('last_name')}
            className="w-full rounded border p-2"
          />
          {renderErrors('last_name')}
        </div>
        <div>
          <input
            type="tel"
            placeholder="Phone"
            value={form.phone}
            onChange={update('phone')}
            className="w-full rounded border p-2"
          />
          {renderErrors('phone')}
        </div>
        <div>
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={update('email')}
            className="w-full rounded border p-2"
          />
          {renderErrors('email')}
        </div>
        <div>
          <input
            type="password"
            required
            placeholder="Password"
            value={form.password}
            onChange={update('password')}
            className="w-full rounded border p-2"
          />
          {renderErrors('password')}
        </div>

        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {submitting ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <p className="mt-4 text-sm">
        Already have an account? <Link to="/login" className="underline">Log in</Link>
      </p>
    </div>
  )
}