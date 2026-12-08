import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BookingCard from '../../components/BookingCard'
import { getAdminBookings, getDailyBookings } from '../../services/booking.service'
import type { AdminBookingsResponse, DailyBookingsResponse } from '../../types/booking'
import { formatCurrency } from '../../utils/currency'

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function AdminBookingsPage({ daily = false }: { daily?: boolean }) {
  const [date, setDate] = useState(today)
  const [query, setQuery] = useState({ date, page: 1 })
  const [response, setResponse] = useState<AdminBookingsResponse | DailyBookingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = daily
          ? await getDailyBookings({ ...query, limit: 10 })
          : await getAdminBookings({ page: query.page, limit: 10 })
        if (!cancelled) setResponse(result)
      } catch {
        if (!cancelled) setError('Unable to load bookings. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => { cancelled = true }
  }, [daily, query, retry])

  return (
    <main className="bookings-page">
      <Link className="admin-dashboard-link" to="/admin/dashboard">Back to dashboard</Link>
      <header className="bookings-header">
        <h1>{daily ? 'Daily Bookings' : 'All Bookings'}</h1>
        <p>View reservations across all courts, including cancelled bookings.</p>
      </header>
      <nav className="booking-filters" aria-label="Booking views">
        <Link className={!daily ? 'active' : ''} to="/admin/bookings" aria-current={!daily ? 'page' : undefined}>All bookings</Link>
        <Link className={daily ? 'active' : ''} to="/admin/bookings/day" aria-current={daily ? 'page' : undefined}>Daily bookings</Link>
      </nav>
      {daily && (
        <form className="daily-booking-filter" onSubmit={(event) => {
          event.preventDefault()
          setQuery({ date, page: 1 })
        }}>
          <div className="form-group">
            <label htmlFor="booking-date">Booking date</label>
            <input id="booking-date" type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <button className="edit-button" type="submit">View day</button>
          <p>Dates and times use each court&apos;s time zone.</p>
        </form>
      )}
      {loading ? <p role="status">Loading bookings...</p> : error ? (
        <div role="alert">
          <p className="error-message">{error}</p>
          <button className="edit-button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      ) : response && (
        <>
          {'expectedRevenue' in response && (
            <section className="booking-summary" aria-label="Daily summary">
              <p><strong>{response.totalBookings}</strong> bookings on {response.date}</p>
              <p>Expected revenue (confirmed bookings, across all pages):</p>
              {response.expectedRevenue.length === 0 ? (
                <p>No confirmed bookings.</p>
              ) : (
                <ul>
                  {response.expectedRevenue.map(({ currency, total }) => (
                    <li key={currency}>{formatCurrency(Number(total), currency)}</li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {response.bookings.length === 0 ? (
            <div className="empty-bookings"><h2>No bookings found</h2><p>No reservations match this view.</p></div>
          ) : (
            <div className="bookings-list">
              {response.bookings.map((booking) => (
                <BookingCard booking={booking} key={booking.id}>
                  <div className="booking-customer">
                    <strong>Customer</strong>
                    <p>{booking.user ? `${booking.user.firstName} ${booking.user.lastName}` : 'User unavailable'}</p>
                    {booking.user && <p>{booking.user.email}</p>}
                  </div>
                </BookingCard>
              ))}
            </div>
          )}
          {response.pagination.totalPages > 1 && (
            <nav className="pagination" aria-label="Bookings pages">
              <button disabled={query.page === 1} onClick={() => setQuery((value) => ({ ...value, page: value.page - 1 }))}>Previous</button>
              <span>Page {response.pagination.page} of {response.pagination.totalPages}</span>
              <button disabled={query.page >= response.pagination.totalPages} onClick={() => setQuery((value) => ({ ...value, page: value.page + 1 }))}>Next</button>
            </nav>
          )}
        </>
      )}
    </main>
  )
}
