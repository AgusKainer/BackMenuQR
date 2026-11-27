const test = require('node:test')
const assert = require('node:assert/strict')
const { argentinaDay, argentinaDayBounds, isValidDay } = require('../src/utils/day')

test('formats a date using the local Argentina calendar day', () => {
  assert.equal(argentinaDay(new Date('2024-01-02T02:00:00.000Z')), '2024-01-01')
})

test('returns a local calendar day as a half-open date range', () => {
  const { start, end } = argentinaDayBounds('2024-01-01')
  assert.equal(start.toISOString(), '2024-01-01T03:00:00.000Z')
  assert.equal(end.toISOString(), '2024-01-02T03:00:00.000Z')
})

test('rejects invalid calendar dates', () => {
  assert.equal(isValidDay('2024-02-29'), true)
  assert.equal(isValidDay('2025-02-29'), false)
  assert.equal(isValidDay('2025-2-01'), false)
})
