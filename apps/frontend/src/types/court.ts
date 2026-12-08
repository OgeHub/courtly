
export interface CourtsResponse {
  courts: Court[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface CourtAvailability {
  courtId: string
  date: string
  timeZone: string
  openingTime: string
  closingTime: string
  slots: Slot[]
  hourlyPrice: number
  currency: CourtCurrency
  name: string;
  sportType: string;
}

export interface Slot {
  startTime: string
  endTime: string
  localStartTime: string
  localEndTime: string
  status: SlotStatus
}

export type SlotStatus = 'TAKEN' | 'AVAILABLE' | 'UNAVAILABLE'


export type SportType = 'TENNIS' | 'PADEL' | 'BADMINTON'

export type CourtStatus = 'ACTIVE' | 'INACTIVE'

export type CourtCurrency = 'USD' | 'EUR' | 'GBP' | 'NGN'

export interface Court {
  id: string
  name: string
  sportType: SportType
  hourlyPrice: string
  currency: CourtCurrency
  openingTime: string
  closingTime: string
  status: CourtStatus
  timeZone: string
  createdAt: string
  updatedAt: string
}

export interface CreateCourtPayload {
  name: string
  sportType: SportType
  hourlyPrice: number
  currency: CourtCurrency
  openingTime: string
  closingTime: string
  timeZone: string
}

export type UpdateCourtPayload = Partial<CreateCourtPayload>

export interface GetAdminCourtsResponse {
  courts: Court[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

