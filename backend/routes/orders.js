const express = require('express')
const router = express.Router()
const jwt = require('jsonwebtoken')
const Order = require('../models/Order')
const Product = require('../models/Product')
const DiscountCode = require('../models/DiscountCode')
const authMiddleware = require('../middleware/auth')
const { getContent } = require('../utils/content')
const { calcDiscount, checkDiscountUsable } = require('../utils/discount')
const { sendOrderMail } = require('../utils/mailer')

// Phải khớp SHIPPING_OPTIONS trong Checkout.jsx
const SHIPPING = { standard: 30000, express: 50000, danang: 0 }

async function uniqueOrderNumber() {
  for (let i = 0; i < 10; i++) {
    const n = 'MC-' + String(Math.floor(100000 + Math.random() * 900000))
    if (!(await Order.exists({ orderNumber: n }))) return n
  }
  return 'MC-' + Date.now().toString().slice(-8)
}

// POST /api/orders — đặt hàng (khách vãng lai + đã đăng nhập)
router.post('/', async (req, res) => {
  const stockUpdates = []
  const rollback = async () => {
    for (const u of stockUpdates) await Product.updateOne({ id: u.productId }, { $inc: { stock: u.qty } })
  }
  try {
    const { customer, items, shippingMethod = 'standard', discountCode, paymentMethod = 'cod', lang } = req.body
    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({ success: false, message: 'Giỏ hàng trống.' })
    if (!customer?.email || !customer?.firstName)
      return res.status(400).json({ success: false, message: 'Thiếu thông tin khách hàng.' })
    if (!(shippingMethod in SHIPPING))
      return res.status(400).json({ success: false, message: 'Phương thức vận chuyển không hợp lệ.' })

    let subtotal = 0
    const enrichedItems = []

    for (const item of items) {
      const qty = Math.floor(Number(item.qty))
      if (!qty || qty < 1 || qty > 50) { await rollback(); return res.status(400).json({ success: false, message: 'Số lượng không hợp lệ.' }) }

      // Trừ kho nguyên tử: chỉ trừ khi còn đủ hàng
      const product = await Product.findOneAndUpdate(
        { id: item.productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: false }
      )
      if (!product) {
        await rollback()
        const exists = await Product.findOne({ id: item.productId })
        if (!exists) return res.status(400).json({ success: false, message: `Sản phẩm #${item.productId} không tồn tại.` })
        return res.status(409).json({ success: false, message: `"${exists.name}" chỉ còn ${exists.stock} sản phẩm, không đủ số lượng bạn yêu cầu (${qty}).` })
      }
      stockUpdates.push({ productId: item.productId, qty })

      const color = product.colors.find((c) => c.hex === item.colorHex)
      subtotal += product.price * qty
      enrichedItems.push({
        productId: product.id, name: product.name, size: item.size,
        color: item.colorHex, colorName: color?.name || '',
        image: product.images?.[0] || null, qty, price: product.price,
      })
    }

    const settings = (await getContent('settings')).data
    const threshold = Number(settings.freeShipThreshold) || 500000
    let shippingFee = SHIPPING[shippingMethod]
    if (shippingMethod === 'standard' && subtotal >= threshold) shippingFee = 0

    let discount = 0
    let entry = null
    if (discountCode) {
      entry = await DiscountCode.findOne({ code: String(discountCode).toUpperCase() })
      const problem = checkDiscountUsable(entry, subtotal)
      if (problem) { await rollback(); return res.status(400).json({ success: false, message: problem }) }
      discount = calcDiscount(entry, subtotal, shippingFee)
    }

    const total = Math.max(0, subtotal + shippingFee - discount)

    let userId = null
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      try { userId = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET).id } catch {}
    }

    const order = await Order.create({
      orderNumber: await uniqueOrderNumber(), userId,
      customer: {
        firstName: customer.firstName, lastName: customer.lastName || '',
        email: customer.email, phone: customer.phone || '',
        address: customer.address || '', city: customer.city || '',
      },
      items: enrichedItems, subtotal, shippingFee, discount, total,
      shippingMethod, paymentMethod, lang: lang === 'en' ? 'en' : 'vi', discountCode: entry?.code || null, status: 'pending',
    })
    if (entry) await DiscountCode.updateOne({ _id: entry._id }, { $inc: { usedCount: 1 } })

    if (global.notifyAdmins) {
      global.notifyAdmins('new_order', {
        orderNumber: order.orderNumber,
        customerName: `${order.customer.lastName} ${order.customer.firstName}`.trim(),
        total: order.total, itemCount: order.items.length,
      })
    }
    sendOrderMail(order, 'created') // không chờ, không làm hỏng việc đặt hàng nếu email lỗi
    res.status(201).json({ success: true, order })
  } catch (err) {
    await rollback()
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/orders — đơn của tôi
router.get('/', authMiddleware, async (req, res) => {
  const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 })
  res.json({ success: true, orders })
})

// GET /api/orders/:orderNumber?email=...  — tra cứu đơn (bắt buộc đúng email để tránh lộ thông tin)
router.get('/:orderNumber', async (req, res) => {
  const email = String(req.query.email || '').trim().toLowerCase()
  const order = await Order.findOne({ orderNumber: req.params.orderNumber.toUpperCase() })
  if (!order || !email || order.customer?.email?.toLowerCase() !== email)
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng (kiểm tra lại mã đơn và email).' })
  res.json({ success: true, order })
})

module.exports = router
