
import { useCallback, useEffect, useRef, useState } from 'react'
import { isAxiosError } from 'axios'
import { Link } from 'react-router-dom'
import BookingCard from '../../components/BookingCard'
import { cancelBooking, getMyBookings } from '../../services/booking.service'
import type { Booking, BookingPeriod, Pagination } from '../../types/booking'

const cancellationNotice = 'Bookings can only be cancelled at least 2 hours before their start time.'

function canCancel(booking: Booking, now: number) {
  return booking.status === 'CONFIRMED'
    && new Date(booking.startTime).getTime() - now >= 2 * 60 * 60 * 1000
}

function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [period, setPeriod] = useState<BookingPeriod | 'ALL'>('ALL')

  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const cancelling = useRef(false)
  const [now, setNow] = useState(Date.now)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false

    const fetchBookings = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await getMyBookings({
          page: pagination.page,
          limit: pagination.limit,
          ...(period !== 'ALL' && { period }),
        })

        if (!cancelled) {
          setBookings(response.bookings)
          setPagination(response.pagination)
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load your bookings. Please try again.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchBookings()

    return () => {
      cancelled = true
    }
  }, [period, pagination.page, pagination.limit, retry])

  const handleCancel = useCallback(async (booking: Booking) => {
    if (cancelling.current) return
    setActionError('')
    setMessage('')

    if (!canCancel(booking, Date.now())) {
      setNow(Date.now())
      setActionError(cancellationNotice)
      return
    }

    if (!window.confirm(`Cancel your booking for ${booking.court?.name ?? 'this court'}?`)) return

    // The confirmation dialog can stay open past the deadline.
    if (!canCancel(booking, Date.now())) {
      setNow(Date.now())
      setActionError(cancellationNotice)
      return
    }

    cancelling.current = true
    setCancellingId(booking.id)
    try {
      const updatedBooking = await cancelBooking(booking.id)
      setBookings((previous) => previous.map((item) => item.id === booking.id ? updatedBooking : item))
      setMessage('Booking cancelled successfully.')
    } catch (error: unknown) {
      const message = isAxiosError<{ message?: string | string[] }>(error)
        ? error.response?.data?.message
        : undefined
      setActionError(
        Array.isArray(message) ? message.join(', ') : message || 'Unable to cancel booking. Please try again.',
      )
    } finally {
      cancelling.current = false
      setCancellingId(null)
      setNow(Date.now())
    }
  }, [])

  const handleFilterChange = (filter: BookingPeriod | 'ALL') => {
    setPeriod(filter)
    setPagination((prev) => ({
      ...prev,
      page: 1,
    }))
  }

  return (
    <main className="bookings-page">
      <Link className="back-link" to="/dashboard">Back to dashboard</Link>
      <div className="bookings-header">
        <h1>My Bookings</h1>
        <p>View and manage your court reservations.</p>
        <p>{cancellationNotice}</p>
      </div>

      <div className="booking-filters">
        {(['ALL', 'UPCOMING', 'PAST'] as const).map((filter) => (
          <button
            key={filter}
            className={period === filter ? 'active' : ''}
            aria-pressed={period === filter}
            onClick={() => handleFilterChange(filter)}
          >
            {filter === 'ALL'
              ? 'All Bookings'
              : filter === 'UPCOMING'
                ? 'Upcoming'
                : 'Past'}
          </button>
        ))}
      </div>

      {actionError && <p className="error-message" role="alert">{actionError}</p>}
      {message && <p role="status">{message}</p>}

      {loading ? (
        <p role="status">Loading your bookings...</p>
      ) : error ? (
        <div role="alert">
          <p className="error-message">{error}</p>
          <button className="edit-button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="empty-bookings">
          <h2>No bookings found</h2>
          <p>There are no bookings in this category.</p>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => (
            <BookingCard booking={booking} key={booking.id}>
              {booking.status === 'CONFIRMED' && (
                <div className="booking-actions">
                  <button
                    className="deactivate-button"
                    disabled={cancellingId !== null || !canCancel(booking, now)}
                    aria-describedby={!canCancel(booking, now) ? `cancellation-${booking.id}` : undefined}
                    onClick={() => handleCancel(booking)}
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel booking'}
                  </button>
                  {!canCancel(booking, now) && (
                    <p id={`cancellation-${booking.id}`}>{cancellationNotice}</p>
                  )}
                </div>
              )}
            </BookingCard>
          ))}
        </div>
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <nav className="pagination" aria-label="Bookings pages">
          <button
            disabled={pagination.page === 1}
            onClick={() =>
              setPagination((prev) => ({
                ...prev,
                page: prev.page - 1,
              }))
            }
          >
            Previous
          </button>

          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() =>
              setPagination((prev) => ({
                ...prev,
                page: prev.page + 1,
              }))
            }
          >
            Next
          </button>
        </nav>
      )}
    </main>
  )
}

export default MyBookingsPage
