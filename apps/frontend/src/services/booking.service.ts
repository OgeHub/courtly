import api from './api'
import type {
  Booking,
  CreateBookingPayload,
  GetMyBookingsParams,
  MyBookingsResponse,
  AdminBookingsResponse,
  DailyBookingsResponse,
} from '../types/booking'

export const createBooking = async (
  payload: CreateBookingPayload,
): Promise<Booking> => {
  const response = await api.post<Booking>('/bookings', payload)
  return response.data
}

export const getAdminBookings = async (
  params: GetMyBookingsParams = {},
): Promise<AdminBookingsResponse> => {
  const response = await api.get<AdminBookingsResponse>('/bookings/admin', { params })
  return response.data
}

export const getDailyBookings = async (
  params: { date: string; page?: number; limit?: number },
): Promise<DailyBookingsResponse> => {
  const response = await api.get<DailyBookingsResponse>('/bookings/admin/day', { params })
  return response.data
}

export const cancelBooking = async (id: string): Promise<Booking> => {
  const response = await api.patch<Booking>(`/bookings/${id}/cancel`)
  return response.data
}

export const getMyBookings = async (
  params: GetMyBookingsParams = {},
): Promise<MyBookingsResponse> => {
  const response = await api.get<MyBookingsResponse>('/bookings/me', {
    params,
  })

  return response.data
}