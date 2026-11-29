import { Route, Routes } from 'react-router-dom'

import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import BookingPage from './pages/BookingPage'
import LoginPage from './pages/LoginPage'
import MasterHoursPage from './pages/MasterHoursPage'
import MasterSchedulePage from './pages/MasterSchedulePage'
import MastersPage from './pages/MastersPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import RegisterPage from './pages/RegisterPage'
import ServicesPage from './pages/ServicesPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminServicesPage from './pages/admin/AdminServicesPage'
import AdminMastersPage from './pages/admin/AdminMastersPage'
import AdminClientsPage from './pages/admin/AdminClientsPage'




function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ServicesPage />} />
        <Route path="/masters" element={<MastersPage />} />
        <Route path="/book" element={<BookingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<RequireAuth roles={['client']} />}>
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        </Route>

        <Route element={<RequireAuth roles={['master']} />}>
          <Route path="/master/schedule" element={<MasterSchedulePage />} />
          <Route path="/master/hours" element={<MasterHoursPage />} />
        </Route>

        <Route element={<RequireAuth roles={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/services" element={<AdminServicesPage />} />
          <Route path="/admin/masters" element={<AdminMastersPage />} />
          <Route path="/admin/clients" element={<AdminClientsPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App