import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'

interface ProtectedRouteProps {
  allowedRoles?: ('USER' | 'ADMIN')[]
}

function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return <p>Loading...</p>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user!.role as 'USER' | 'ADMIN')) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export default ProtectedRoute