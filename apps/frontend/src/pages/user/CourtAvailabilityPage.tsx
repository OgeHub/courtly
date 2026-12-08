
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getCourt, getCourtAvailability } from '../../services/court.service'
import type { CourtAvailability, Slot } from '../../types/court'
import { todayInTimeZone } from '../../utils/date-time'
import { formatCurrency } from '../../utils/currency'

function AvailabilityPage() {
  const { courtId } = useParams()
  const navigate = useNavigate()

  const [selectedDate, setSelectedDate] = useState('')
  const [availability, setAvailability] = useState<CourtAvailability | null>(null)
  const [selectedSlots, setSelectedSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!courtId) return

    let cancelled = false

    const fetchAvailability = async () => {
      setLoading(true)
      setError('')
      setSelectedSlots([])

      try {
        const date = selectedDate || todayInTimeZone((await getCourt(courtId)).timeZone)
        if (cancelled) return
        const data = await getCourtAvailability(courtId, date)

        if (!cancelled) {
          setAvailability(data)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const responseError = err as {
            response?: { data?: { message?: string } }
          }

          setError(
            responseError.response?.data?.message ||
              'Unable to load court availability.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchAvailability()

    return () => {
      cancelled = true
    }
  }, [courtId, selectedDate])

  const handleSlotSelection = (slot: Slot) => {
    if (slot.status !== 'AVAILABLE') return

    setSelectedSlots((currentSlots) => {
      const alreadySelected = currentSlots.some(
        (selected) => selected.startTime === slot.startTime,
      )

      if (alreadySelected) {
        return currentSlots.filter(
          (selected) => selected.startTime !== slot.startTime,
        )
      }

      if (currentSlots.length >= 2) {
        return [slot]
      }

      const nextSlots = [...currentSlots, slot].sort(
        (a, b) =>
          new Date(a.startTime).getTime() -
          new Date(b.startTime).getTime(),
      )

      // Two selected slots must be consecutive.
      if (
        nextSlots.length === 2 &&
        nextSlots[0].endTime !== nextSlots[1].startTime
      ) {
        return [slot]
      }

      return nextSlots
    })
  }

  const isSelected = (slot: Slot) =>
    selectedSlots.some(
      (selected) => selected.startTime === slot.startTime,
    )

  const durationHours = selectedSlots.length

  const totalPrice = availability
    ? availability.hourlyPrice * durationHours
    : 0

  const handleContinue = () => {
    if (
      !courtId ||
      !availability ||
      !availability.currency ||
      !Number.isInteger(durationHours) ||
      durationHours < 1 ||
      durationHours > 2
    ) {
      return
    }

    const firstSlot = selectedSlots[0]
    const lastSlot = selectedSlots[durationHours - 1]

    navigate('/booking/confirmation', {
      state: {
        courtId,
        courtName: availability.name,
        date: availability.date,
        timeZone: availability.timeZone,
        startTime: firstSlot.startTime,
        localStartTime: firstSlot.localStartTime,
        localEndTime: lastSlot.localEndTime,
        durationHours,
        hourlyPrice: availability.hourlyPrice,
        totalPrice,
        currency: availability.currency,
      },
    })
  }

  return (
    <main className="availability-page">
      <header className="availability-header">
        <button type="button" className="availability-back" onClick={() => navigate(-1)}>
          &larr; Back
        </button>

        <h1>{availability?.name ?? 'Court Availability'}</h1>
        <p>Select one or two consecutive available time slots for your booking.</p>
      </header>

      <section className="availability-container" aria-label="Court availability">
        <div className="availability-date">
          <label htmlFor="booking-date">Select date</label>
          <input
            id="booking-date"
            type="date"
            value={selectedDate || availability?.date || ''}
            min={availability ? todayInTimeZone(availability.timeZone) : undefined}
            disabled={loading || !availability}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
          {availability && <p>Times shown in {availability.timeZone}</p>}
        </div>

        {loading && <p role="status">Loading availability...</p>}

        {error && <p className="error-message" role="alert">{error}</p>}

        {!loading && !error && availability && (
          <>
            <div className="court-hours">
              <p>
                <span>Opening hours</span>
                <strong>{availability.openingTime} - {availability.closingTime}</strong>
              </p>
              <p>
                <span>Hourly price</span>
                <strong>{formatCurrency(availability.hourlyPrice, availability.currency)}</strong>
              </p>
            </div>

            <div className="availability-slots-header">
              <h2>Time slots</h2>
              <div className="availability-legend" aria-label="Time slot statuses">
                <span className="legend-available">Available</span>
                <span className="legend-selected">Selected</span>
                <span className="legend-taken">Taken</span>
                <span className="legend-unavailable">Unavailable</span>
              </div>
            </div>

            {availability.slots.length === 0 ? (
              <p className="availability-empty">No time slots for this date.</p>
            ) : (
              <div className="availability-slots">
                {availability.slots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={slot.status !== 'AVAILABLE'}
                    aria-pressed={slot.status === 'AVAILABLE' ? isSelected(slot) : undefined}
                    onClick={() => handleSlotSelection(slot)}
                    className={[
                      'availability-slot',
                      slot.status.toLowerCase(),
                      isSelected(slot) ? 'selected' : '',
                    ].join(' ')}
                  >
                    <span>{slot.localStartTime} - {slot.localEndTime}</span>
                    <small>{isSelected(slot) ? 'Selected' : slot.status.toLowerCase()}</small>
                  </button>
                ))}
              </div>
            )}

            {selectedSlots.length > 0 && (
              <div className="selection-summary">
                <h2>Your Selection</h2>
                <p>Duration: {durationHours} hour(s)</p>
                <p>Estimated total: <strong>{formatCurrency(totalPrice, availability.currency)}</strong></p>

                <button
                  type="button"
                  onClick={handleContinue}
                  disabled={
                    durationHours < 1 ||
                    durationHours > 2 ||
                    !availability.currency ||
                    !Number.isInteger(durationHours)
                  }
                >
                  Continue
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  )
}

export default AvailabilityPage
