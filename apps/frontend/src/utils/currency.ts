import type { CourtCurrency } from '../types/court'

export function formatCurrency(amount: number, currency?: CourtCurrency): string {
  if (!currency) {
    return `${amount.toLocaleString()} (currency unavailable)`
  }

  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
  }).format(amount)
}
