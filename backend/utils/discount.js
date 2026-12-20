// Quy tắc voucher dùng chung cho /discount/validate và tạo đơn
function checkDiscountUsable(entry, subtotal) {
  if (!entry) return 'Mã giảm giá không hợp lệ.'
  if (entry.active === false) return 'Mã giảm giá đã bị vô hiệu hoá.'
  if (entry.expiresAt && entry.expiresAt < new Date()) return 'Mã giảm giá đã hết hạn.'
  if (entry.usageLimit > 0 && entry.usedCount >= entry.usageLimit) return 'Mã giảm giá đã hết lượt sử dụng.'
  if (entry.minOrder > 0 && subtotal < entry.minOrder)
    return `Đơn tối thiểu ${Number(entry.minOrder).toLocaleString('vi-VN')}₫ để dùng mã này.`
  return null
}

function calcDiscount(entry, subtotal, shippingFee) {
  if (entry.type === 'percent') return Math.round(subtotal * entry.value / 100)
  if (entry.type === 'fixed') return Math.min(subtotal, entry.value)
  if (entry.type === 'freeship') return shippingFee
  return 0
}

module.exports = { checkDiscountUsable, calcDiscount }
