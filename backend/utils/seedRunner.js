const Product = require('../models/Product')
const Category = require('../models/Category')
const DiscountCode = require('../models/DiscountCode')
const Store = require('../models/Store')
const data = require('./seedData')
const { getContent } = require('./content')

async function seedIfEmpty({ reset = false } = {}) {
  if (reset) {
    await Promise.all([Product.deleteMany({}), Category.deleteMany({}), DiscountCode.deleteMany({}), Store.deleteMany({})])
    console.log('⚠ Đã xoá dữ liệu cũ')
  }
  if ((await Product.countDocuments()) === 0) { await Product.insertMany(data.products); console.log(`✓ Seed ${data.products.length} sản phẩm`) }
  if ((await Category.countDocuments()) === 0) { await Category.insertMany(data.categories.map((name) => ({ name }))); console.log('✓ Seed danh mục') }
  if ((await DiscountCode.countDocuments()) === 0) { await DiscountCode.insertMany(data.discounts); console.log('✓ Seed voucher') }
  if ((await Store.countDocuments()) === 0) { await Store.insertMany(data.stores); console.log('✓ Seed cửa hàng') }
  await getContent('homepage')
  await getContent('settings')
}

module.exports = { seedIfEmpty }
