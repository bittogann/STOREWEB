// Chạy: npm run seed            → chỉ nạp nếu bảng còn trống
//       npm run seed -- --reset → XOÁ sản phẩm/danh mục/voucher/cửa hàng rồi nạp lại
require('dotenv').config()
const connectDB = require('../config/db')
const { seedIfEmpty } = require('../utils/seedRunner')

;(async () => {
  await connectDB()
  await seedIfEmpty({ reset: process.argv.includes('--reset') })
  process.exit(0)
})().catch((e) => { console.error(e); process.exit(1) })
