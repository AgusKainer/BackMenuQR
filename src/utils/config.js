require('dotenv').config()

module.exports = {
  DB_HOST: process.env.DB_HOST,
  DB_NAME: process.env.DB_NAME,
  DB_PASSWORD: process.env.DB_PASSWORD,
  DB_USER: process.env.DB_USER,
  DATABASE_URL: process.env.DATABASE_URL,
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 4000),
  JWT_SECRET: process.env.JWT_SECRET,
  INITIAL_OWNER_EMAIL: process.env.INITIAL_OWNER_EMAIL,
  INITIAL_OWNER_PASSWORD: process.env.INITIAL_OWNER_PASSWORD,
  FRONTEND_ORIGINS: process.env.FRONTEND_ORIGINS,
}
