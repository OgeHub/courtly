import assert from 'node:assert/strict'
import { test } from 'node:test'
import { todayInTimeZone } from '../src/utils/date-time.ts'

test('uses the court date when the browser is already on tomorrow', () => {
  const now = new Date('2030-01-01T23:30:00Z')
  assert.equal(todayInTimeZone('Asia/Tokyo', now), '2030-01-02')
  assert.equal(todayInTimeZone('America/Los_Angeles', now), '2030-01-01')
})

test('uses the court date when it is ahead of the browser across a year boundary', () => {
  const now = new Date('2030-01-01T00:30:00Z')
  assert.equal(todayInTimeZone('America/Los_Angeles', now), '2029-12-31')
  assert.equal(todayInTimeZone('Asia/Tokyo', now), '2030-01-01')
})

test('keeps the calendar date stable across a daylight-saving transition', () => {
  assert.equal(
    todayInTimeZone('America/New_York', new Date('2030-03-10T06:59:00Z')),
    '2030-03-10',
  )
  assert.equal(
    todayInTimeZone('America/New_York', new Date('2030-03-10T07:01:00Z')),
    '2030-03-10',
  )
})
