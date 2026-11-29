import { Route, Routes } from 'react-router-dom'

import Layout from './components/Layout'
import MastersPage from './pages/MastersPage'
import ServicesPage from './pages/ServicesPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ServicesPage />} />
        <Route path="/masters" element={<MastersPage />} />
      </Route>
    </Routes>
  )
}

export default App