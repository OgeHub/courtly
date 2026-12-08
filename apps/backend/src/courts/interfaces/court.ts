import { CourtCurrency } from '../models/court.model.js';

export interface CourtAvailability {
  courtId: string;
  date: string;
  timeZone: string;
  openingTime: string;
  closingTime: string;
  slots: Slot[];
  hourlyPrice: number;
  currency: CourtCurrency;
  name: string;
  sportType: string;
}

interface Slot {
  startTime: Date;
  endTime: Date;
  localStartTime: string;
  localEndTime: string;
  status: SlotStatus;
}

export enum SlotStatus {
  TAKEN = 'TAKEN',
  AVAILABLE = 'AVAILABLE',
  UNAVAILABLE = 'UNAVAILABLE',
}
