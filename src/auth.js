const crypto = require('node:crypto')
const jwt = require('jsonwebtoken')
const config = require('./config')
const { User } = require('./models')
const { httpError } = require('./errors')
const {
  readCookieValue,
  sessionCookieContext,
  sessionCookieName,
} = require('./utils/session-cookie')
const sessionDurationMs = 8 * 60 * 60 * 1000

function readSessionCookie(request) {
  const { sessionId, cookieName } = sessionCookieContext(request)
  if (sessionId) request.sessionId = sessionId
  return readCookieValue(request.headers.cookie, cookieName)
}

function setSessionCookie(response, user) {
  const sessionId = crypto.randomUUID()
  const token = jwt.sign(
    { sub: user.id },
    config.jwtSecret,
    { expiresIn: '8h' },
  )

  response.cookie(sessionCookieName(sessionId), token, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: sessionDurationMs,
  })
  response.clearCookie(sessionCookieName(), {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  })
  return sessionId
}

function clearSessionCookie(response, sessionId) {
  response.clearCookie(sessionCookieName(sessionId), {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  })
}

async function requireAuth(request, response, next) {
  const token = readSessionCookie(request)
  if (!token) {
    return next(httpError(401, 'Iniciá sesión para continuar.'))
  }

  let claims
  try {
    claims = jwt.verify(token, config.jwtSecret)
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(httpError(401, 'La sesión venció. Iniciá sesión nuevamente.'))
    }
    return next(error)
  }

  const user = await User.findOne({
    where: { id: claims.sub, active: true },
    attributes: ['id', 'email', 'role'],
  })
  if (!user) {
    return next(httpError(401, 'La cuenta no está disponible.'))
  }

  request.user = user
  return next()
}

function requireRole(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return next(httpError(403, 'No tenés permisos para realizar esta acción.'))
    }
    return next()
  }
}

module.exports = {
  clearSessionCookie,
  requireAuth,
  requireRole,
  setSessionCookie,
}
