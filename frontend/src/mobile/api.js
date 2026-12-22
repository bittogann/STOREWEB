// API dùng chung cho app admin điện thoại (cùng backend và cùng tài khoản với trang /admin)
export const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
export const BASE = import.meta.env.VITE_MOCK ? '' : (import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:4000')
export const WS_URL = import.meta.env.VITE_WS_URL || BASE.replace(/^http/, 'ws')
export const TOKEN_KEY = 'mf_admin_token'

export const abs = (p) => (!p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : `${BASE}${p}`)
export const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}₫`
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' } }

export async function api(path, opts = {}) {
  const token = getToken()
  const r = await fetch(`${API}/admin${path}`, {
    ...opts,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opts.headers || {}) },
  })
  if (r.status === 401 || r.status === 403) {
    try { localStorage.removeItem(TOKEN_KEY) } catch { /* bỏ qua */ }
    window.dispatchEvent(new Event('mf-admin-expired'))
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(data.error || `Lỗi máy chủ (${r.status})`)
  return data
}

export const jsonBody = (method, obj) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) })

export async function login(username, password) {
  const r = await fetch(`${API}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim(), password }) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok || !d.token) throw new Error(d.error || 'Sai tài khoản hoặc mật khẩu')
  try { localStorage.setItem(TOKEN_KEY, d.token) } catch { /* bỏ qua */ }
  return d.token
}

// Thu nhỏ ảnh chụp từ điện thoại (thường 4–10MB) xuống tối đa 1600px, JPEG, để tải lên nhanh
export async function shrinkImage(file, max = 1600, quality = 0.85) {
  if (!/^image\/(jpeg|png|webp)/.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file)
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', quality))
    if (!blob) return file
    return new File([blob], (file.name || 'anh').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch { return file }
}

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'vừa xong'
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} ngày trước`
  return new Date(iso).toLocaleDateString('vi-VN')
}

export const STATUS = {
  pending: { label: 'Chờ xác nhận', color: '#b45309', bg: '#fef3c7' },
  confirmed: { label: 'Đã xác nhận', color: '#1d4ed8', bg: '#dbeafe' },
  shipping: { label: 'Đang giao', color: '#6d28d9', bg: '#ede9fe' },
  delivered: { label: 'Đã giao', color: '#047857', bg: '#d1fae5' },
  cancelled: { label: 'Đã huỷ', color: '#b91c1c', bg: '#fee2e2' },
}
export const NEXT = {
  pending: ['confirmed', 'Xác nhận đơn'],
  confirmed: ['shipping', 'Giao cho vận chuyển'],
  shipping: ['delivered', 'Đã giao xong'],
}
export const PAY = { cod: 'Thanh toán khi nhận hàng', qr: 'Chuyển khoản QR', transfer: 'Chuyển khoản', bank: 'Chuyển khoản', momo: 'MoMo' }
