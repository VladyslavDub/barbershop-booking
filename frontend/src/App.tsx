import { Route, Routes } from 'react-router-dom'

import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import BookingPage from './pages/BookingPage'
import LoginPage from './pages/LoginPage'
import MastersPage from './pages/MastersPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import RegisterPage from './pages/RegisterPage'
import ServicesPage from './pages/ServicesPage'
import MasterSchedulePage from './pages/MasterSchedulePage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ServicesPage />} />
        <Route path="/masters" element={<MastersPage />} />
        <Route path="/book" element={<BookingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<RequireAuth />}>
        <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        <Route element={<RequireAuth roles={['master']} />}>
        <Route path="/master/schedule" element={<MasterSchedulePage />} />
        </Route>
        </Route>
      </Route>
    </Routes>
  )
}

export default App