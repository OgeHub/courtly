
import api from './api'
import type {
  Court,
  CreateCourtPayload,
  UpdateCourtPayload,
  GetAdminCourtsResponse,
} from '../types/court'
import type { CourtAvailability, CourtsResponse } from '../types/court'

export const getCourts = async (page: number): Promise<CourtsResponse> => {
  const response = await api.get<CourtsResponse>('/courts', {
    params: { page },
  })
  return response.data
}

export const getCourt = async (courtId: string): Promise<Court> => {
  const response = await api.get<Court>(`/courts/${courtId}`)
  return response.data
}

export const getCourtAvailability = async (courtId: string, date: string): Promise<CourtAvailability> => {
  const response = await api.get(`/courts/${courtId}/availability`, {
    params: { date },
  })
  return response.data
}

export const getAdminCourts = async (
  page = 1,
  limit = 10,
): Promise<GetAdminCourtsResponse> => {
  const response = await api.get<GetAdminCourtsResponse>('/courts/admin', {
    params: { page, limit },
  })

  return response.data
}

export const createCourt = async (
  payload: CreateCourtPayload,
): Promise<Court> => {
  const response = await api.post<Court>('/courts', payload)
  return response.data
}

export const updateCourt = async (
  id: string,
  payload: UpdateCourtPayload,
): Promise<Court> => {
  const response = await api.patch<Court>(`/courts/${id}`, payload)
  return response.data
}

export const deactivateCourt = async (id: string): Promise<Court> => {
  const response = await api.patch<Court>(`/courts/${id}/deactivate`)
  return response.data
}
