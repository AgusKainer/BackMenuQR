const { Sequelize } = require('sequelize')
const {
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  DB_USER,
  DATABASE_URL,
  NODE_ENV,
  PORT,
} = require('./utils/config')

const db = DATABASE_URL
  ? new Sequelize(DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
    })
  : new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
      host: DB_HOST,
      dialect: 'postgres',
      logging: false,
    })

module.exports = db
