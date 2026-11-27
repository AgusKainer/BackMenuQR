const products = [
  {
    id: 'clasica',
    name: 'La Clásica',
    description: 'Carne a la plancha, cheddar y salsa de la casa.',
    category: 'Hamburguesas',
    price: 5200,
    emoji: '🍔',
    ingredients: [
      { id: 'pan', name: 'Pan artesanal', included: true },
      { id: 'carne', name: 'Medallón de carne', included: true },
      { id: 'cheddar', name: 'Queso cheddar', included: true },
      { id: 'lechuga', name: 'Lechuga', included: true },
      { id: 'tomate', name: 'Tomate', included: true },
      { id: 'salsa', name: 'Salsa de la casa', included: true },
      { id: 'bacon', name: 'Bacon crocante', price: 900 },
      { id: 'huevo', name: 'Huevo', price: 700 },
      { id: 'palta', name: 'Palta', price: 1100 },
    ],
  },
  {
    id: 'doble',
    name: 'Doble Fuego',
    description: 'Doble carne, doble cheddar y cebolla grillada.',
    category: 'Hamburguesas',
    price: 6900,
    emoji: '🍔',
    ingredients: [
      { id: 'pan', name: 'Pan artesanal', included: true },
      { id: 'carne', name: 'Medallón de carne', included: true },
      { id: 'cheddar', name: 'Queso cheddar', included: true },
      { id: 'cebolla', name: 'Cebolla grillada', included: true },
      { id: 'salsa', name: 'Salsa picante', included: true },
      { id: 'bacon', name: 'Bacon crocante', price: 900 },
      { id: 'pepinos', name: 'Pepinos', price: 400 },
      { id: 'huevo', name: 'Huevo', price: 700 },
    ],
  },
  {
    id: 'veggie',
    name: 'Verde & Rico',
    description: 'Medallón veggie, palta fresca y hojas verdes.',
    category: 'Hamburguesas',
    price: 5700,
    emoji: '🥬',
    ingredients: [
      { id: 'pan', name: 'Pan artesanal', included: true },
      { id: 'veggie', name: 'Medallón veggie', included: true },
      { id: 'palta', name: 'Palta', included: true },
      { id: 'lechuga', name: 'Hojas verdes', included: true },
      { id: 'tomate', name: 'Tomate', included: true },
      { id: 'salsa', name: 'Mayonesa de hierbas', included: true },
      { id: 'cheddar', name: 'Queso cheddar', price: 600 },
      { id: 'cebolla', name: 'Cebolla morada', price: 300 },
    ],
  },
  {
    id: 'papas',
    name: 'Papas doradas',
    description: 'Papas crocantes con un toque de sal.',
    category: 'Acompañamientos',
    price: 2400,
    emoji: '🍟',
    ingredients: [],
  },
  {
    id: 'aros',
    name: 'Aros de cebolla',
    description: 'Seis aros dorados, hechos en el momento.',
    category: 'Acompañamientos',
    price: 2600,
    emoji: '🧅',
    ingredients: [],
  },
  {
    id: 'limonada',
    name: 'Limonada fresca',
    description: 'Limón exprimido y menta.',
    category: 'Bebidas',
    price: 1800,
    emoji: '🍋',
    ingredients: [],
  },
  {
    id: 'cola',
    name: 'Gaseosa',
    description: 'Lata de 354 ml.',
    category: 'Bebidas',
    price: 1600,
    emoji: '🥤',
    ingredients: [],
  },
]

function invalidOrder(message) {
  const error = new Error(message)
  error.statusCode = 400
  return error
}

function prepareOrderItems(items, availableProducts = products) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw invalidOrder('El pedido debe incluir entre 1 y 30 productos.')
  }

  return items.map((item) => {
    if (
      !item ||
      typeof item.productId !== 'string' ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 50 ||
      !Array.isArray(item.ingredientIds)
    ) {
      throw invalidOrder('El formato de uno de los productos no es válido.')
    }

    const product = availableProducts.find(
      (candidate) => candidate.id === item.productId,
    )
    if (!product) {
      throw invalidOrder('Uno de los productos ya no está disponible.')
    }

    const validIngredientIds = new Set(product.ingredients.map(({ id }) => id))
    const requestedIds = new Set(item.ingredientIds)
    if (
      requestedIds.size !== item.ingredientIds.length ||
      item.ingredientIds.some(
        (ingredientId) =>
          typeof ingredientId !== 'string' || !validIngredientIds.has(ingredientId),
      )
    ) {
      throw invalidOrder(`Los ingredientes de ${product.name} no son válidos.`)
    }

    const selected = product.ingredients.filter(({ id }) => requestedIds.has(id))
    const addedIngredients = selected
      .filter((ingredient) => !ingredient.included)
      .map(({ name }) => name)
    const removedIngredients = product.ingredients
      .filter((ingredient) => ingredient.included && !requestedIds.has(ingredient.id))
      .map(({ name }) => name)
    const ingredients = selected.map(({ name }) => name)
    const unitPrice =
      product.price +
      product.ingredients.reduce(
        (total, ingredient) =>
          total +
          (requestedIds.has(ingredient.id) && !ingredient.included
            ? ingredient.price
            : 0),
        0,
      )

    return {
      productId: product.id,
      productName: product.name,
      quantity: item.quantity,
      unitPrice,
      ingredients,
      addedIngredients,
      removedIngredients,
    }
  })
}

module.exports = { products, prepareOrderItems }
