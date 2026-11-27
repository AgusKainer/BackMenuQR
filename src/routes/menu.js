const crypto = require('node:crypto')
const express = require('express')
const { MenuProduct } = require('../models')
const { requireAuth, requireRole } = require('../auth')
const { httpError } = require('../errors')

const router = express.Router()

function validateProduct(input) {
  const { name, description, category, price, emoji = '🍽️', ingredients = [] } = input || {}
  if (
    typeof name !== 'string' || !name.trim() || name.trim().length > 160 ||
    typeof description !== 'string' || !description.trim() || description.trim().length > 1000 ||
    typeof category !== 'string' || !category.trim() || category.trim().length > 80 ||
    !Number.isSafeInteger(price) || price < 0 || price > 100000000 ||
    typeof emoji !== 'string' || !emoji.trim() || emoji.length > 16 ||
    !Array.isArray(ingredients) || ingredients.length > 40
  ) {
    throw httpError(400, 'Revisá el nombre, descripción, categoría, precio e ingredientes.')
  }

  const ids = new Set()
  const normalizedIngredients = ingredients.map((ingredient) => {
    if (
      !ingredient ||
      typeof ingredient.id !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(ingredient.id) ||
      ids.has(ingredient.id) ||
      typeof ingredient.name !== 'string' ||
      !ingredient.name.trim() ||
      ingredient.name.trim().length > 100 ||
      typeof ingredient.included !== 'boolean' ||
      (!ingredient.included &&
        (!Number.isSafeInteger(ingredient.price) || ingredient.price < 0 || ingredient.price > 10000000))
    ) {
      throw httpError(400, 'Revisá el formato de los ingredientes del producto.')
    }
    ids.add(ingredient.id)
    return {
      id: ingredient.id,
      name: ingredient.name.trim(),
      included: ingredient.included,
      ...(ingredient.included ? {} : { price: ingredient.price }),
    }
  })

  return {
    name: name.trim(),
    description: description.trim(),
    category: category.trim(),
    price,
    emoji: emoji.trim(),
    ingredients: normalizedIngredients,
  }
}

router.get('/menu', async (request, response) => {
  const products = await MenuProduct.findAll({
    where: { available: true },
    order: [['createdAt', 'ASC']],
  })
  response.json({ products })
})

router.get(
  '/menu/products',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const products = await MenuProduct.findAll({ order: [['createdAt', 'ASC']] })
    response.json({ products })
  },
)

router.post(
  '/menu/products',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const product = await MenuProduct.create({
      id: crypto.randomUUID(),
      ...validateProduct(request.body),
    })
    response.status(201).json({ product })
  },
)

router.patch(
  '/menu/products/:id',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const product = await MenuProduct.findByPk(request.params.id)
    if (!product) throw httpError(404, 'No se encontró ese producto.')
    const updates = request.body || {}
    if (updates.available !== undefined && typeof updates.available !== 'boolean') {
      throw httpError(400, 'La disponibilidad del producto no es válida.')
    }
    const fields = validateProduct({
      ...product.get({ plain: true }),
      ...updates,
    })
    await product.update({ ...fields, available: updates.available ?? product.available })
    response.json({ product })
  },
)

router.delete(
  '/menu/products/:id',
  requireAuth,
  requireRole('owner'),
  async (request, response) => {
    const product = await MenuProduct.findByPk(request.params.id)
    if (!product) throw httpError(404, 'No se encontró ese producto.')
    await product.update({ available: false })
    response.status(204).end()
  },
)

module.exports = router
