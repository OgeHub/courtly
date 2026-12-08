
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'

function UserDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

  const handleLogout = async () => {
    setSigningOut(true)
    setError('')
    try {
      await logout()
    } catch (err) {
      console.error('Failed to sign out:', err)
      setError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div className="brand">
          <h1>Courtly</h1>
          <span>BOOK YOUR GAME. OWN YOUR TIME.</span>
        </div>

        <button onClick={handleLogout} disabled={signingOut}>
          {signingOut ? 'Signing out...' : 'Sign out'}
        </button>
      </header>

      <section className="dashboard-content">
        {error && <p className="error-message" role="alert">{error}</p>}
        <div className="dashboard-welcome">
          <h2>Welcome back, {user?.firstName}!</h2>
          <p>Ready to book your next game?</p>
        </div>

        <div className="dashboard-actions">
          <div className="dashboard-action-card">
            <h3>Find a court</h3>
            <p>Explore available sports facilities and book a time slot.</p>
            <button onClick={() => navigate('/courts')}>
              Browse courts
            </button>
          </div>

          <div className="dashboard-action-card">
            <h3>My bookings</h3>
            <p>View and manage your upcoming court reservations.</p>
            <button onClick={() => navigate('/my-bookings')}>
              View bookings
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default UserDashboard
