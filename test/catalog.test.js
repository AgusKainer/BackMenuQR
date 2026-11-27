const test = require('node:test')
const assert = require('node:assert/strict')
const { prepareOrderItems } = require('../src/catalog')

test('calculates added and removed ingredients from the server catalog', () => {
  const [item] = prepareOrderItems([{
    productId: 'clasica',
    quantity: 1,
    ingredientIds: ['pan', 'carne', 'lechuga', 'salsa', 'bacon'],
    unitPrice: 1,
  }])

  assert.equal(item.unitPrice, 6100)
  assert.deepEqual(item.addedIngredients, ['Bacon crocante'])
  assert.deepEqual(item.removedIngredients, ['Queso cheddar', 'Tomate'])
  assert.deepEqual(item.ingredients, [
    'Pan artesanal',
    'Medallón de carne',
    'Lechuga',
    'Salsa de la casa',
    'Bacon crocante',
  ])
})

test('rejects unknown products and ingredients', () => {
  assert.throws(
    () => prepareOrderItems([{ productId: 'desconocido', quantity: 1, ingredientIds: [] }]),
    { statusCode: 400 },
  )
  assert.throws(
    () => prepareOrderItems([{ productId: 'clasica', quantity: 1, ingredientIds: ['inventado'] }]),
    { statusCode: 400 },
  )
})

test('rejects invalid quantities and empty orders', () => {
  assert.throws(() => prepareOrderItems([]), { statusCode: 400 })
  assert.throws(
    () => prepareOrderItems([{ productId: 'papas', quantity: 0, ingredientIds: [] }]),
    { statusCode: 400 },
  )
})

test('prepares orders from the current database menu and recalculates its price', () => {
  const [item] = prepareOrderItems(
    [{ productId: 'custom-item', quantity: 2, ingredientIds: ['cheese'], unitPrice: 1 }],
    [{
      id: 'custom-item',
      name: 'Producto nuevo',
      price: 2500,
      ingredients: [
        { id: 'cheese', name: 'Queso', included: true },
        { id: 'bacon', name: 'Bacon', included: false, price: 500 },
      ],
    }],
  )

  assert.equal(item.unitPrice, 2500)
  assert.equal(item.quantity, 2)
  assert.deepEqual(item.removedIngredients, [])
  assert.deepEqual(item.ingredients, ['Queso'])
})
