import api from './api'
import type { LoginCredentials, LoginResponse } from '../types/auth'

export const logout = async (): Promise<void> => {
  await api.post('/api/auth/logout')
}

export const login = async (
  credentials: LoginCredentials,
): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>(
    '/api/auth/login',
    credentials,
  )

  return response.data
}