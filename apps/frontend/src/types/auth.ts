export interface User {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
}

export interface LoginResponse {
  user: User
}

export interface LoginCredentials {
  email: string
  password: string
}