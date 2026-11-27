const env = require('./utils/config')

const hasDatabaseUrl = Boolean(env.DATABASE_URL)
const hasDatabaseCredentials = Boolean(
  env.DB_HOST && env.DB_NAME && env.DB_USER && env.DB_PASSWORD,
)

if (!hasDatabaseUrl && !hasDatabaseCredentials) {
  throw new Error(
    'Configure DATABASE_URL or DB_HOST, DB_NAME, DB_USER and DB_PASSWORD.',
  )
}

if (!env.JWT_SECRET) {
  throw new Error('Missing required environment variable: JWT_SECRET')
}

if (env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters')
}

if (!env.INITIAL_OWNER_EMAIL) {
  throw new Error('Missing required environment variable: INITIAL_OWNER_EMAIL')
}

if (
  !env.INITIAL_OWNER_PASSWORD ||
  Buffer.byteLength(env.INITIAL_OWNER_PASSWORD, 'utf8') < 12
) {
  throw new Error('INITIAL_OWNER_PASSWORD must contain at least 12 bytes')
}

module.exports = Object.freeze({
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  databaseUrl: env.DATABASE_URL,
  jwtSecret: env.JWT_SECRET,
  initialOwnerEmail: env.INITIAL_OWNER_EMAIL.trim().toLowerCase(),
  initialOwnerPassword: env.INITIAL_OWNER_PASSWORD,
  frontendOrigins: (env.FRONTEND_ORIGINS ||
    'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
})
