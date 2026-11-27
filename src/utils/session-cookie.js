const legacyCookieName = 'bocado_session'
const sessionCookiePrefix = 'bocado_session_'
const sessionIdPattern = /^[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}$/i

function isValidSessionId(sessionId) {
  return typeof sessionId === 'string' && sessionIdPattern.test(sessionId)
}

function sessionCookieContext(request) {
  const requestedSessionId = request.headers['x-session-id']
  if (requestedSessionId === undefined) {
    return { sessionId: null, cookieName: legacyCookieName }
  }
  if (!isValidSessionId(requestedSessionId)) {
    return { sessionId: null, cookieName: null }
  }
  return {
    sessionId: requestedSessionId,
    cookieName: `${sessionCookiePrefix}${requestedSessionId}`,
  }
}

function readCookieValue(cookieHeader, cookieName) {
  if (!cookieName) return null
  const cookie = (cookieHeader || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
  return cookie?.slice(cookieName.length + 1) || null
}

function sessionCookieName(sessionId) {
  return isValidSessionId(sessionId)
    ? `${sessionCookiePrefix}${sessionId}`
    : legacyCookieName
}

module.exports = {
  readCookieValue,
  sessionCookieContext,
  sessionCookieName,
}
