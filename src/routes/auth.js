const express = require('express')
const bcrypt = require('bcryptjs')
const rateLimit = require('express-rate-limit')
const { User } = require('../models')
const { requireAuth, requireRole, setSessionCookie, clearSessionCookie } = require('../auth')
const { httpError } = require('../errors')

const router = express.Router()
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
})

function publicUser(user) {
  return { id: user.id, email: user.email, role: user.role }
}

function validEmail(value) {
  return typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function validPassword(value) {
  return typeof value === 'string' &&
    Buffer.byteLength(value, 'utf8') >= 12 &&
    Buffer.byteLength(value, 'utf8') <= 72
}

router.post('/login', loginLimiter, async (request, response) => {
  const { email, password } = request.body || {}
  if (!validEmail(email) || typeof password !== 'string') {
    throw httpError(400, 'Ingresá un email y una contraseña válidos.')
  }

  const user = await User.findOne({
    where: { email: email.trim().toLowerCase(), active: true },
  })
  const matches = user && await bcrypt.compare(password, user.passwordHash)
  if (!matches) {
    throw httpError(401, 'Email o contraseña incorrectos.')
  }

  const sessionId = setSessionCookie(response, user)
  response.json({ user: publicUser(user), sessionId })
})

router.get('/me', requireAuth, (request, response) => {
  const sessionId = request.sessionId || setSessionCookie(response, request.user)
  response.json({ user: publicUser(request.user), sessionId })
})

router.post('/logout', (request, response) => {
  clearSessionCookie(response, request.headers['x-session-id'])
  response.status(204).end()
})

router.post(
  '/employees',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const { email, password } = request.body || {}
    if (!validEmail(email) || !validPassword(password)) {
      throw httpError(
        400,
        'Usá un email válido y una contraseña de entre 12 y 72 bytes.',
      )
    }

    const normalizedEmail = email.trim().toLowerCase()
    const passwordHash = await bcrypt.hash(password, 12)
    try {
      const employee = await User.create({
        email: normalizedEmail,
        passwordHash,
        role: 'employee',
      })
      response.status(201).json({ user: publicUser(employee) })
    } catch (error) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        throw httpError(409, 'Ya existe una cuenta con ese email.')
      }
      throw error
    }
  },
)

router.get(
  '/employees',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const employees = await User.findAll({
      where: { role: 'employee', active: true },
      attributes: ['id', 'email', 'role', 'createdAt'],
      order: [['email', 'ASC']],
    })
    response.json({ employees })
  },
)

router.patch(
  '/employees/:id',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const employee = await User.findOne({
      where: { id: request.params.id, role: 'employee', active: true },
    })
    if (!employee) throw httpError(404, 'No se encontró ese empleado activo.')

    const { email, password } = request.body || {}
    if (email === undefined && password === undefined) {
      throw httpError(400, 'Indicá el nuevo email o la nueva contraseña.')
    }

    const changes = {}
    if (email !== undefined) {
      if (!validEmail(email)) throw httpError(400, 'Ingresá un email válido.')
      changes.email = email.trim().toLowerCase()
    }
    if (password !== undefined) {
      if (!validPassword(password)) {
        throw httpError(400, 'La contraseña debe tener entre 12 y 72 bytes.')
      }
      changes.passwordHash = await bcrypt.hash(password, 12)
    }

    try {
      await employee.update(changes)
    } catch (error) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        throw httpError(409, 'Ya existe una cuenta con ese email.')
      }
      throw error
    }
    response.json({ user: publicUser(employee) })
  },
)

router.delete(
  '/employees/:id',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const employee = await User.findOne({
      where: { id: request.params.id, role: 'employee', active: true },
    })
    if (!employee) throw httpError(404, 'No se encontró ese empleado activo.')
    await employee.update({ active: false })
    response.status(204).end()
  },
)

module.exports = router
