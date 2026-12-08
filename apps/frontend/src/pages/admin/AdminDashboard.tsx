
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'

function AdminDashboard() {
  const { user } = useAuth()

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard-header">
        <div>
          <h1>Welcome, {user?.firstName}</h1>
          <p>Manage your sports facilities and bookings from here.</p>
        </div>
      </header>

      <section className="admin-dashboard-cards">
        <Link to="/admin/courts" className="admin-dashboard-card">
          <div>
            <h2>Courts Management</h2>
            <p>
              Create, view, update and manage your sports courts.
            </p>
          </div>
          <span>Manage Courts →</span>
        </Link>

        <Link to="/admin/bookings" className="admin-dashboard-card">
          <div>
            <h2>Bookings Management</h2>
            <p>
              View all bookings and manage reservations made by users.
            </p>
          </div>
          <span>View Bookings →</span>
        </Link>
      </section>
    </main>
  )
}

export default AdminDashboard
