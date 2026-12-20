const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const User = require('../models/User')
const Order = require('../models/Order')
const authMiddleware = require('../middleware/auth')

const sign = (user) => jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' })

// Hạng thành viên theo tổng chi tiêu (đơn không huỷ)
async function withMembership(user) {
  const agg = await Order.aggregate([
    { $match: { userId: user.id, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
  ])
  const totalSpent = agg[0]?.total || 0
  return { ...user.toPublic(), totalSpent, orderCount: agg[0]?.count || 0, tier: totalSpent >= 5000000 ? 'VIP' : 'Member' }
}

router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: 'Email không hợp lệ.' })
    if (!password || password.length < 6) return res.status(400).json({ success: false, message: 'Mật khẩu tối thiểu 6 ký tự.' })
    if (!firstName) return res.status(400).json({ success: false, message: 'Vui lòng nhập tên.' })
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ success: false, message: 'Email đã được đăng ký.' })

    const user = await User.create({
      id: crypto.randomUUID(), email, firstName, lastName: lastName || '', phone: phone || '',
      passwordHash: await bcrypt.hash(password, 10), role: 'user',
    })
    res.status(201).json({ success: true, token: sign(user), user: await withMembership(user) })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email: String(email || '').toLowerCase() })
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash)))
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' })
    res.json({ success: true, token: sign(user), user: await withMembership(user) })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.get('/me', authMiddleware, async (req, res) => {
  const user = await User.findOne({ id: req.user.id })
  if (!user) return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại.' })
  res.json({ success: true, user: await withMembership(user) })
})

// Cập nhật hồ sơ + sổ địa chỉ
router.put('/me', authMiddleware, async (req, res) => {
  const user = await User.findOne({ id: req.user.id })
  if (!user) return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại.' })
  const { firstName, lastName, phone, addresses, password } = req.body
  if (firstName !== undefined) user.firstName = firstName
  if (lastName !== undefined) user.lastName = lastName
  if (phone !== undefined) user.phone = phone
  if (Array.isArray(addresses)) user.addresses = addresses.slice(0, 10)
  if (password) {
    if (password.length < 6) return res.status(400).json({ success: false, message: 'Mật khẩu tối thiểu 6 ký tự.' })
    user.passwordHash = await bcrypt.hash(password, 10)
  }
  await user.save()
  res.json({ success: true, user: await withMembership(user) })
})

module.exports = router
