import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatCurrency } from '../src/utils/currency.ts'

test('formats prices with the configured currency code', () => {
  for (const currency of ['USD', 'EUR', 'GBP', 'NGN'] as const) {
    assert.match(formatCurrency(1250.5, currency), new RegExp(currency))
  }
})

test('does not assume a currency when it is unavailable', () => {
  assert.match(formatCurrency(10), /currency unavailable/)
})
