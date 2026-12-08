
import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/auth/LoginPage'
import UserDashboard from './pages/user/UserDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCourtsPage from './pages/admin/AdminCourtsPage'
import AdminBookingsPage from './pages/admin/AdminBookingsPage'
import CourtsPage from './pages/user/CourtsPage'
import CourtAvailabilityPage from './pages/user/CourtAvailabilityPage'
import BookingConfirmationPage from './pages/booking/BookingConfirmationPage'
import MyBookingsPage from './pages/booking/MyBookingsPage'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './contexts/useAuth'
import './App.css'

function HomeRedirect() {
  const { user, isLoading } = useAuth()

  if (isLoading) return <p>Loading...</p>

  if (!user) return <Navigate to="/login" replace />

  return (
    <Navigate
      to={user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'}
      replace
    />
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/courts" element={<CourtsPage />} />
        <Route path="/courts/:courtId/availability" element={<CourtAvailabilityPage />} />
        <Route path="/booking/confirmation" element={<BookingConfirmationPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/courts" element={<AdminCourtsPage />} />
        <Route path="/admin/bookings" element={<AdminBookingsPage key="all" />} />
        <Route path="/admin/bookings/day" element={<AdminBookingsPage key="daily" daily />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}

export default App
