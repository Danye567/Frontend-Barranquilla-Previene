import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './modules/dashboard/pages/Home'
import Login from './modules/auth/pages/Login'

export default function App() {
  return <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
