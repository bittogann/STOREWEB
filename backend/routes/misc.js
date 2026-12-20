const express = require('express')
const router = express.Router()
const DiscountCode = require('../models/DiscountCode')
const Subscriber = require('../models/Subscriber')
const Store = require('../models/Store')
const Category = require('../models/Category')
const { getContent } = require('../utils/content')
const { calcDiscount, checkDiscountUsable } = require('../utils/discount')

// POST /api/discount/validate { code, subtotal, shippingFee }
router.post('/discount/validate', async (req, res) => {
  try {
    const { code, subtotal = 0, shippingFee = 0 } = req.body
    const entry = await DiscountCode.findOne({ code: String(code || '').toUpperCase() })
    const problem = checkDiscountUsable(entry, Number(subtotal))
    if (problem) return res.status(400).json({ success: false, message: problem })
    const saved = calcDiscount(entry, Number(subtotal), Number(shippingFee))
    res.json({ success: true, code: entry.code, type: entry.type, value: entry.value, desc: entry.desc, saved })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.post('/newsletter/subscribe', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: 'Email không hợp lệ.' })
    if (await Subscriber.findOne({ email })) return res.status(409).json({ success: false, message: 'Email này đã đăng ký rồi.' })
    await Subscriber.create({ email })
    res.status(201).json({ success: true })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// Nội dung công khai do Admin chỉnh sửa
router.get('/homepage', async (req, res) => res.json((await getContent('homepage')).data))
router.get('/settings', async (req, res) => res.json((await getContent('settings')).data))
router.get('/stores', async (req, res) => res.json(await Store.find().sort({ id: 1 })))
router.get('/categories', async (req, res) => res.json((await Category.find().sort({ name: 1 })).map((c) => c.name)))

module.exports = router
