const mongoose = require('mongoose')

const DiscountSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed', 'freeship'], required: true },
  value: { type: Number, default: 0 },
  desc: { type: String, default: '' },
  minOrder: { type: Number, default: 0 },       // giá trị đơn tối thiểu
  expiresAt: { type: Date, default: null },     // hạn dùng
  usageLimit: { type: Number, default: 0 },     // 0 = không giới hạn
  usedCount: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true })

module.exports = mongoose.model('DiscountCode', DiscountSchema)
