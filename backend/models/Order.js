const mongoose = require('mongoose')

const ItemSchema = new mongoose.Schema({
  productId: Number, name: String, size: String,
  color: String, colorName: String, image: String,
  qty: Number, price: Number,
}, { _id: false })

const OrderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  userId: { type: String, default: null, index: true },
  customer: {
    firstName: String, lastName: String, email: String,
    phone: String, address: String, city: String,
  },
  items: [ItemSchema],
  subtotal: { type: Number, default: 0 },
  shippingFee: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  shippingMethod: String,
  paymentMethod: String,
  lang: { type: String, default: 'vi' },
  discountCode: { type: String, default: null },
  status: {
    type: String, default: 'pending', index: true,
    enum: ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'],
  },
}, { timestamps: true })

module.exports = mongoose.model('Order', OrderSchema)
