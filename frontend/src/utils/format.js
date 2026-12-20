import { getLocale } from '../i18n'

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '')

// 390000 → "390.000₫"
export const fmt = (n) => `${Number(n || 0).toLocaleString(getLocale())}₫`

// Đường dẫn ảnh upload (/images/xxx.png) → URL đầy đủ tới backend
export const imgUrl = (p) => (!p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : `${BASE}${p}`)

export const API_BASE = BASE

export const ORDER_STATUS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  delivered: 'Đã giao',
  cancelled: 'Đã huỷ',
}

export const PAYMENT_LABEL = { cod: 'COD', transfer: 'Chuyển khoản', momo: 'MoMo', qr: 'Chuyển khoản QR' }
