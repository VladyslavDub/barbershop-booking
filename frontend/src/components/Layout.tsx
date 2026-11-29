import { Link, Outlet } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'

export default function Layout() {
  const { user, loading, logout } = useAuth()

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 whitespace-nowrap p-4">
          <Link to="/" className="font-bold">Barbershop</Link>
          <Link to="/masters">Masters</Link>
          <Link to="/book">Book</Link>
          <div className="ml-auto flex items-center gap-4">
            {!loading && (user ? (
              <>
                {user.role === 'client' && <Link to="/my-appointments">My appointments</Link>}
                {user.role === 'master' && <Link to="/master/schedule">My schedule</Link>}
                {user.role === 'master' && <Link to="/master/hours">Working hours</Link>}
                {user.role === 'admin' && <Link to="/admin/dashboard">Dashboard</Link>}
                {user.role === 'admin' && <Link to="/admin/services">Services</Link>}
                {user.role === 'admin' && <Link to="/admin/masters">Masters</Link>}
                {user.role === 'admin' && <Link to="/admin/clients">Clients</Link>}
                <span className="text-sm text-gray-500">{user.email}</span>
                <button onClick={logout} className="underline">Log out</button>
              </>
            ) : (
              <>
                <Link to="/login">Log in</Link>
                <Link to="/register">Register</Link>
              </>
            ))}
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}