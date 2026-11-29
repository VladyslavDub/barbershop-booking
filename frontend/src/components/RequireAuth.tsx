import { Navigate, Outlet } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import type { User } from '../types'
import { SkeletonList } from './ui'

export default function RequireAuth({ roles }: { roles?: User['role'][] }) {
  const { user, loading } = useAuth()

  if (loading)
    return (
      <div className="page-narrow">
        <SkeletonList />
      </div>
    )
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <Outlet />
}
