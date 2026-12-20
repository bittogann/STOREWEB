const express = require('express')
const router = express.Router()
const Product = require('../models/Product')

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// GET /api/products?category=&sort=newest|price-asc|price-desc&limit=&page=&q=&size=&color=&minPrice=&maxPrice=&sale=1&isNew=1&inStock=1
router.get('/', async (req, res) => {
  try {
    const { category, sort, q, size, color, minPrice, maxPrice, sale, isNew, inStock } = req.query
    const limit = Math.min(Number(req.query.limit) || 100, 200)
    const page = Math.max(Number(req.query.page) || 1, 1)

    const filter = {}
    if (category && category !== 'all' && category !== 'All') filter.category = new RegExp(`^${escapeRe(category)}$`, 'i')
    if (q) filter.$or = [{ name: new RegExp(escapeRe(q), 'i') }, { category: new RegExp(escapeRe(q), 'i') }]
    if (size) filter.sizes = size
    if (color) filter['colors.name'] = new RegExp(`^${escapeRe(color)}$`, 'i')
    if (minPrice || maxPrice) {
      filter.price = {}
      if (minPrice) filter.price.$gte = Number(minPrice)
      if (maxPrice) filter.price.$lte = Number(maxPrice)
    }
    if (sale === '1' || sale === 'true') filter.isSale = true
    if (isNew === '1' || isNew === 'true') filter.isNewProduct = true
    if (inStock === '1' || inStock === 'true') filter.stock = { $gt: 0 }

    const sortMap = { 'price-asc': { price: 1 }, 'price-desc': { price: -1 }, newest: { id: -1 } }
    const total = await Product.countDocuments(filter)
    const products = await Product.find(filter).sort(sortMap[sort] || { id: -1 }).skip((page - 1) * limit).limit(limit)
    res.json({ success: true, products, total, page })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/products/:id  (id số hoặc slug)
router.get('/:id', async (req, res) => {
  try {
    const key = req.params.id
    const product = /^\d+$/.test(key)
      ? await Product.findOne({ id: Number(key) })
      : await Product.findOne({ slug: key })
    if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' })
    const related = await Product.find({ category: product.category, id: { $ne: product.id } }).sort({ id: -1 }).limit(4)
    res.json({ success: true, product, related })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router
