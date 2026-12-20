const mongoose = require('mongoose')

const ProductSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true, index: true },
  slug: { type: String, index: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, index: true },
  price: { type: Number, required: true, min: 0 },
  oldPrice: { type: Number, default: null },
  colors: [{ _id: false, name: String, hex: String }],
  sizes: { type: [String], default: ['S', 'M', 'L'] },
  soldOutSizes: { type: [String], default: [] },
  badge: { type: String, default: null },
  // Mongoose giữ tên "isNew" cho nội bộ, nên lưu là isNewProduct (API vẫn trả về "isNew")
  isNewProduct: { type: Boolean, default: false },
  isSale: { type: Boolean, default: false },
  stock: { type: Number, default: 0, min: 0 },
  desc: { type: String, default: '' },
  care: { type: String, default: '' },
  material: { type: String, default: '' },
  images: { type: [String], default: [] },
}, { timestamps: true })

ProductSchema.set('toJSON', {
  transform(doc, ret) {
    ret.isNew = ret.isNewProduct
    delete ret.__v
    return ret
  },
})

module.exports = mongoose.model('Product', ProductSchema)
