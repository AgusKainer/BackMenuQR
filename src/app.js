const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const config = require('./config')
const authRoutes = require('./routes/auth')
const menuRoutes = require('./routes/menu')
const orderRoutes = require('./routes/orders')

const app = express()

app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.frontendOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(new Error('Origin is not allowed by CORS'))
  },
  credentials: true,
}))
app.use(express.json({ limit: '32kb' }))
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'))
app.use('/api', (request, response, next) => {
  response.set('Cache-Control', 'no-store')
  next()
})

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' })
})
app.use('/api/auth', authRoutes)
app.use('/api', menuRoutes)
app.use('/api', orderRoutes)

app.use((request, response, next) => {
  const error = new Error('No se encontró esa ruta.')
  error.statusCode = 404
  next(error)
})

app.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error)
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500
  if (statusCode >= 500) {
    console.error(error)
  }

  return response.status(statusCode).json({
    error: statusCode >= 500 ? 'Ocurrió un error interno.' : error.message,
  })
})

module.exports = app
