
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { createBooking } from '../../services/booking.service'
import type { Booking, BookingDetails } from '../../types/booking'

function BookingConfirmationPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const details = location.state as BookingDetails | null

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [booking, setBooking] = useState<Booking | null>(null)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-NG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  const formatTime = (value: string) => {
    // Backend local times may be ISO strings.
    // Availability page may already provide HH:mm strings.
    const time = value.includes('T')
      ? value.split('T')[1].substring(0, 5)
      : value

    const [hours, minutes] = time.split(':').map(Number)

    return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-NG', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  const handleConfirmBooking = async () => {
    if (!details || loading || booking) return

    setLoading(true)
    setError('')

    try {
      const result = await createBooking({
        courtId: details.courtId,
        startTime: details.startTime,
        durationHours: details.durationHours,
      })

      setBooking(result)
    } catch (err: unknown) {
      const responseError = err as {
        response?: {
          data?: {
            message?: string | string[]
          }
        }
      }

      const message = responseError.response?.data?.message

      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message || 'Unable to create booking. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  if (!details) {
    return (
      <div className="booking-confirmation-page">
        <Link className="back-link" to="/dashboard">Back to dashboard</Link>
        <h2>Booking details unavailable</h2>
        <p>Please select a court and time slot again.</p>

        <button onClick={() => navigate(-1)}>
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div className="booking-confirmation-page">
      <Link className="back-link" to="/dashboard">Back to dashboard</Link>
      <div className="booking-confirmation-card">
        {booking ? (
          <>
            <h1>Booking Confirmed!</h1>
            <p>Your court has been successfully booked.</p>

            <div className="booking-details">
              <p><strong>Booking Reference:</strong> {booking.id}</p>
              <p><strong>Court:</strong> {details.courtName}</p>
              <p><strong>Date:</strong> {formatDate(details.date)}</p>
              <p>
                <strong>Time:</strong>{' '}
                {formatTime(booking.localStartTime)} -{' '}
                {formatTime(booking.localEndTime)}
              </p>
              <p><strong>Duration:</strong> {details.durationHours} hour(s)</p>
              <p>
                <strong>Total Price:</strong>{' '}
                {formatCurrency(Number(booking.totalPrice))}
              </p>
              <p><strong>Status:</strong> {booking.status}</p>
            </div>

            <button onClick={() => navigate('/my-bookings')}>
              View My Bookings
            </button>
          </>
        ) : (
          <>
            <h1>Confirm Your Booking</h1>
            <p>Please review your booking details before proceeding.</p>

            <div className="booking-details">
              <p><strong>Court:</strong> {details.courtName}</p>
              <p><strong>Date:</strong> {formatDate(details.date)}</p>
              <p>
                <strong>Time:</strong>{' '}
                {formatTime(details.localStartTime)} -{' '}
                {formatTime(details.localEndTime)}
              </p>
              <p><strong>Duration:</strong> {details.durationHours} hour(s)</p>
              <p>
                <strong>Hourly Price:</strong>{' '}
                {formatCurrency(details.hourlyPrice)}
              </p>
              <p>
                <strong>Estimated Total:</strong>{' '}
                {formatCurrency(details.totalPrice)}
              </p>
            </div>

            {error && (
              <p className="error-message">{error}</p>
            )}

            <button
              onClick={handleConfirmBooking}
              disabled={loading}
            >
              {loading ? 'Confirming...' : 'Confirm Booking'}
            </button>

            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={loading}
            >
              Go Back
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default BookingConfirmationPage
