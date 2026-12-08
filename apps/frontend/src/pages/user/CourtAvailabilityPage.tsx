
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getCourt, getCourtAvailability } from '../../services/court.service'
import type { CourtAvailability, Slot } from '../../types/court'
import { todayInTimeZone } from '../../utils/date-time'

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

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 2,
    }).format(amount)

  const durationHours = selectedSlots.length

  const totalPrice = availability
    ? availability.hourlyPrice * durationHours
    : 0

  const handleContinue = () => {
    if (
      !courtId ||
      !availability ||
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
      },
    })
  }

  return (
    <div className="availability-page">
      <div className="availability-header">
        <button onClick={() => navigate(-1)}>
          Back
        </button>

        <h1>{availability?.name ?? 'Court Availability'}</h1>
        <p>Select an available time slot for your booking.</p>
      </div>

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
      </div>

      {loading && <p>Loading availability...</p>}

      {error && <p className="error-message">{error}</p>}

      {!loading && !error && availability && (
        <>
          <div className="court-hours">
            <p>
              Opening hours: {availability.openingTime} -{' '}
              {availability.closingTime}
            </p>
            <p>
              Hourly price: {formatCurrency(availability.hourlyPrice)}
            </p>
          </div>

          <div className="availability-legend">
            <span>Available</span>
            <span>Selected</span>
            <span>Taken</span>
            <span>Unavailable</span>
          </div>

          <div className="availability-slots">
            {availability.slots.map((slot) => (
              <button
                key={slot.startTime}
                type="button"
                disabled={slot.status !== 'AVAILABLE'}
                onClick={() => handleSlotSelection(slot)}
                className={[
                  'availability-slot',
                  slot.status.toLowerCase(),
                  isSelected(slot) ? 'selected' : '',
                ].join(' ')}
              >
                {slot.localStartTime} - {slot.localEndTime}
              </button>
            ))}
          </div>

          {selectedSlots.length > 0 && (
            <div className="booking-summary">
              <h2>Your Selection</h2>

              <p>
                Duration: {durationHours} hour(s)
              </p>

              <p>
                Estimated total: {formatCurrency(totalPrice)}
              </p>

              <button
                type="button"
                onClick={handleContinue}
                disabled={
                  durationHours < 1 ||
                  durationHours > 2 ||
                  !Number.isInteger(durationHours)
                }
              >
                Continue
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default AvailabilityPage
