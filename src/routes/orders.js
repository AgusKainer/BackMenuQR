const express = require('express')
const { Op } = require('sequelize')
const { Order, OrderItem, MenuProduct, DailyReset, sequelize } = require('../models')
const { prepareOrderItems } = require('../catalog')
const { requireAuth, requireRole } = require('../auth')
const { httpError } = require('../errors')
const { argentinaDay, argentinaDayBounds, isValidDay } = require('../utils/day')

const router = express.Router()
const includeItems = [{ model: OrderItem, as: 'items' }]

function serializeOrder(order) {
  const record = order.toJSON()
  return {
    ...record,
    orderNumber: record.id.slice(0, 8).toUpperCase(),
  }
}

router.post('/orders', async (request, response) => {
  const { items, paymentMethod } = request.body || {}
  if (!['alias', 'qr'].includes(paymentMethod)) {
    throw httpError(400, 'Elegí un método de pago válido.')
  }

  const menuProducts = await MenuProduct.findAll({ where: { available: true } })
  const orderItems = prepareOrderItems(items, menuProducts)
  const totalAmount = orderItems.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  )
  if (!Number.isSafeInteger(totalAmount)) {
    throw httpError(400, 'El total del pedido supera el límite permitido.')
  }

  const order = await sequelize.transaction(async (transaction) => {
    const createdOrder = await Order.create(
      { totalAmount, paymentMethod, status: 'pending' },
      { transaction },
    )
    await OrderItem.bulkCreate(
      orderItems.map((item) => ({ ...item, orderId: createdOrder.id })),
      { transaction },
    )
    return createdOrder
  })

  response.status(201).json({
    orderId: order.id,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    totalAmount: order.totalAmount,
    status: order.status,
  })
})

router.get('/orders', requireAuth, requireRole('owner', 'employee'), async (request, response) => {
  const status = request.query.status || 'pending'
  if (!['pending', 'delivered'].includes(status)) {
    throw httpError(400, 'El estado solicitado no es válido.')
  }
  if (status === 'delivered' && request.user.role !== 'owner') {
    throw httpError(403, 'Solo el dueño puede consultar las ventas entregadas.')
  }

  const orders = await Order.findAll({
    where: { status },
    include: includeItems,
    order: [['createdAt', 'ASC']],
  })
  response.json({ orders: orders.map(serializeOrder) })
})

router.post(
  '/orders/:id/deliver',
  requireAuth,
  requireRole('owner', 'employee'),
  async (request, response) => {
    const deliveredOrder = await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(request.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      if (!order) {
        throw httpError(404, 'No se encontró ese pedido.')
      }
      if (order.status !== 'pending') {
        throw httpError(409, 'Ese pedido ya fue entregado.')
      }

      order.status = 'delivered'
      order.deliveredAt = new Date()
      await order.save({ transaction })
      return order
    })

    const orderWithItems = await Order.findByPk(deliveredOrder.id, {
      include: includeItems,
    })
    response.json({ order: serializeOrder(orderWithItems) })
  },
)

router.get(
  '/sales',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const day = request.query.date || argentinaDay()
    if (!isValidDay(day)) {
      throw httpError(400, 'La fecha solicitada no es válida.')
    }

    const { start, end } = argentinaDayBounds(day)
    const reset = await DailyReset.findByPk(day)
    const metricStart = reset?.resetAt || start
    const [sales, pendingCount, deliveredCount, deliveredTotal] = await Promise.all([
      Order.findAll({
        where: { status: 'delivered' },
        include: includeItems,
        order: [['deliveredAt', 'DESC']],
      }),
      Order.count({
        where: {
          status: 'pending',
          createdAt: { [Op.gte]: metricStart, [Op.lt]: end },
        },
      }),
      Order.count({
        where: {
          status: 'delivered',
          deliveredAt: { [Op.gte]: metricStart, [Op.lt]: end },
        },
      }),
      Order.sum('totalAmount', {
        where: {
          status: 'delivered',
          deliveredAt: { [Op.gte]: metricStart, [Op.lt]: end },
        },
      }),
    ])
    response.json({
      sales: sales.map(serializeOrder),
      dailyMetrics: {
        day,
        pendingCount,
        deliveredCount,
        deliveredTotal: Number(deliveredTotal || 0),
        resetAt: reset?.resetAt || null,
      },
    })
  },
)

router.post(
  '/sales/reset',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const day = argentinaDay()
    const resetAt = new Date()
    await DailyReset.upsert({ day, resetAt })
    response.json({ day, resetAt })
  },
)

module.exports = router
