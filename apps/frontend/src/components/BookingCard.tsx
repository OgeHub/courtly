import type { ReactNode } from 'react'
import type { Booking } from '../types/booking'

interface BookingCardProps {
  booking: Booking
  children?: ReactNode
}

export default function BookingCard({ booking, children }: BookingCardProps) {
  const timeOptions: Intl.DateTimeFormatOptions = {
    timeZone: booking.timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }

  return (
    <article className="booking-card">
      <div className="booking-card-header">
        <div>
          <h3>{booking.court?.name}</h3>
          <p>{booking.court?.sportType}</p>
        </div>
        <span className={`booking-status ${booking.status.toLowerCase()}`}>
          {booking.status}
        </span>
      </div>
      <div className="booking-details">
        <div>
          <span>Date</span>
          <p>{new Date(booking.startTime).toLocaleDateString(undefined, {
            timeZone: booking.timeZone,
          })}</p>
        </div>
        <div>
          <span>Time ({booking.timeZone})</span>
          <p>
            {new Date(booking.startTime).toLocaleTimeString([], timeOptions)}
            {' - '}
            {new Date(booking.endTime).toLocaleTimeString([], timeOptions)}
          </p>
        </div>
        <div>
          <span>Total Price</span>
          <p>{Number(booking.totalPrice).toLocaleString('en-NG', {
            style: 'currency',
            currency: 'NGN',
          })}</p>
        </div>
      </div>
      {children}
    </article>
  )
}
