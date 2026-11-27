const { DataTypes } = require('sequelize')
const sequelize = require('./database')

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  email: {
    type: DataTypes.STRING(254),
    allowNull: false,
    unique: true,
  },
  passwordHash: {
    type: DataTypes.STRING(60),
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('owner', 'employee'),
    allowNull: false,
  },
  active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
})

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  totalAmount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 0 },
  },
  paymentMethod: {
    type: DataTypes.ENUM('alias', 'qr'),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'delivered'),
    allowNull: false,
    defaultValue: 'pending',
  },
  deliveredAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
})

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  productId: {
    type: DataTypes.STRING(80),
    allowNull: false,
  },
  productName: {
    type: DataTypes.STRING(160),
    allowNull: false,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1, max: 50 },
  },
  unitPrice: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 0 },
  },
  ingredients: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  },
  addedIngredients: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  },
  removedIngredients: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  },
})

const MenuProduct = sequelize.define('MenuProduct', {
  id: {
    type: DataTypes.STRING(80),
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(160),
    allowNull: false,
  },
  description: {
    type: DataTypes.STRING(1000),
    allowNull: false,
  },
  category: {
    type: DataTypes.STRING(80),
    allowNull: false,
  },
  price: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 0 },
  },
  emoji: {
    type: DataTypes.STRING(16),
    allowNull: false,
    defaultValue: '🍽️',
  },
  ingredients: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  },
  available: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
})

const DailyReset = sequelize.define('DailyReset', {
  day: {
    type: DataTypes.DATEONLY,
    primaryKey: true,
  },
  resetAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
})

Order.hasMany(OrderItem, {
  as: 'items',
  foreignKey: { name: 'orderId', allowNull: false },
  onDelete: 'CASCADE',
})
OrderItem.belongsTo(Order, {
  foreignKey: { name: 'orderId', allowNull: false },
})

module.exports = { sequelize, User, Order, OrderItem, MenuProduct, DailyReset }
