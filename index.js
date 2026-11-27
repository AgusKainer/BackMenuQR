const bcrypt = require('bcryptjs')
const app = require('./src/app')
const config = require('./src/config')
const { sequelize, User, MenuProduct } = require('./src/models')
const { products } = require('./src/catalog')

async function start() {
  await sequelize.authenticate()
  await sequelize.sync()

  if (await MenuProduct.count() === 0) {
    await MenuProduct.bulkCreate(products)
  }

  const ownerCount = await User.count({ where: { role: 'owner' } })
  if (ownerCount === 0) {
    await User.create({
      email: config.initialOwnerEmail,
      passwordHash: await bcrypt.hash(config.initialOwnerPassword, 12),
      role: 'owner',
    })
    console.log(`Initial owner created: ${config.initialOwnerEmail}`)
  }

  app.listen(config.port, () => {
    console.log(`Bocado API listening on port ${config.port}`)
  })
}

start().catch(async (error) => {
  console.error('Could not start the Bocado API:', error.message)
  await sequelize.close()
  process.exitCode = 1
})
