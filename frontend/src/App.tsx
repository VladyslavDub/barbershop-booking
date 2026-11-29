import { Route, Routes } from 'react-router-dom'

import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import MastersPage from './pages/MastersPage'
import RegisterPage from './pages/RegisterPage'
import ServicesPage from './pages/ServicesPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ServicesPage />} />
        <Route path="/masters" element={<MastersPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
    </Routes>
  )
}

export default App