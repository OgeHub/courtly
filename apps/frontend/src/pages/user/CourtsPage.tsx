
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCourts } from '../../services/court.service'
import type { Court } from '../../types/court'
import { formatCurrency } from '../../utils/currency'

function CourtsPage() {
  const [courts, setCourts] = useState<Court[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const navigate = useNavigate()

  useEffect(() => {
    const fetchCourts = async () => {
      setLoading(true)
      setError('')

      try {
        const data = await getCourts(page)
        setCourts(data.courts)
        setTotalPages(data.pagination.totalPages)
      } catch (err) {
        console.error('Failed to load courts:', err)
        setError('Unable to load courts. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchCourts()
  }, [page])

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div className="brand">
          <h1>Courtly</h1>
          <span>BOOK YOUR GAME. OWN YOUR TIME.</span>
        </div>

        <button type="button" onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </button>
      </header>

      <section className="dashboard-content">
        <div className="dashboard-welcome">
          <h2>Explore Courts</h2>
          <p>Find the perfect court for your next game.</p>
        </div>

        {loading && <p>Loading courts...</p>}

        {error && <p className="login-error">{error}</p>}

        {!loading && !error && courts.length === 0 && (
          <p>No courts are currently available.</p>
        )}

        {!loading && !error && courts.length > 0 && (
          <div className="courts-grid">
            {courts.map((court) => (
              <article className="court-card" key={court.id}>
                <div className="court-card-content">
                  <h3>{court.name}</h3>
                  <p className="court-sport">{court.sportType}</p>

                  <p>
                    <strong>Hourly price:</strong>{' '}
                    {formatCurrency(Number(court.hourlyPrice), court.currency)}
                  </p>

                  <p>
                    <strong>Opening hours:</strong>{' '}
                    {court.openingTime} – {court.closingTime}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/courts/${court.id}/availability`)
                    }
                  >
                    View availability
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && totalPages > 1 && (
          <nav className="pagination" aria-label="Courts pages">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </main>
  )
}

export default CourtsPage
