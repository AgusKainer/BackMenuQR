const test = require('node:test')
const assert = require('node:assert/strict')
const {
  readCookieValue,
  sessionCookieContext,
  sessionCookieName,
} = require('../src/utils/session-cookie')

test('selects separate http-only cookie names for independent browser sessions', () => {
  const ownerSessionId = 'c9088809-2acd-4a2d-936e-a259ba7f9101'
  const employeeSessionId = 'aaeb791e-a50e-491c-90b6-a840b1acb12f'
  const cookieHeader = [
    `${sessionCookieName(ownerSessionId)}=owner-token`,
    `${sessionCookieName(employeeSessionId)}=employee-token`,
  ].join('; ')

  assert.equal(
    readCookieValue(cookieHeader, sessionCookieName(ownerSessionId)),
    'owner-token',
  )
  assert.equal(
    readCookieValue(cookieHeader, sessionCookieName(employeeSessionId)),
    'employee-token',
  )
})

test('rejects malformed session selectors instead of falling back to another user cookie', () => {
  const context = sessionCookieContext({
    headers: { 'x-session-id': 'not-a-session-id' },
  })

  assert.equal(context.cookieName, null)
  assert.equal(
    readCookieValue('bocado_session=legacy-token', context.cookieName),
    null,
  )
})
