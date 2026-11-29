import { Link, Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <nav className="mx-auto flex max-w-3xl gap-6 p-4">
          <Link to="/" className="font-bold">Barbershop</Link>
          <Link to="/masters">Masters</Link>
          {/* пізніше: Login / Register */}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}