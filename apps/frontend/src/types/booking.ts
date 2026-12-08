import type { CourtCurrency } from './court'

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'
export interface BookingDetails {
  courtId: string
  courtName: string
  date: string
  timeZone: string
  startTime: string
  localStartTime: string
  localEndTime: string
  durationHours: number
  hourlyPrice: number
  totalPrice: number
  currency: CourtCurrency
}

export interface Booking {
  id: string
  userId: string
  courtId: string
  startTime: string
  endTime: string
  totalPrice: string
  currency: CourtCurrency
  status: BookingStatus
  timeZone: string
  localStartTime: string
  localEndTime: string
  court?: {
    id: string
    name: string
    sportType: string
  }
}

export interface CreateBookingPayload {
  courtId: string
  startTime: string
  durationHours: number
}

export type BookingPeriod = 'UPCOMING' | 'PAST'

export interface GetMyBookingsParams {
  page?: number
  limit?: number
  period?: BookingPeriod
  date?: string
}

export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface BookingsResponse {
  bookings: Booking[]
  pagination: Pagination
}

export type MyBookingsResponse = BookingsResponse

export interface AdminBooking extends Booking {
  user: {
    id: string
    firstName: string
    lastName: string
    email: string
  } | null
}

export interface AdminBookingsResponse extends BookingsResponse {
  bookings: AdminBooking[]
}

export interface DailyBookingsResponse extends AdminBookingsResponse {
  date: string
  totalBookings: number
  expectedRevenue: { currency: CourtCurrency; total: string }[]
}