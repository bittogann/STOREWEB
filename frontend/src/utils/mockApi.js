// Backend giả chạy ngay trong trình duyệt — dùng cho bản demo (VITE_MOCK=1).
// Dữ liệu (đơn hàng, tài khoản, tồn kho) lưu trong localStorage nếu có.
import STATIC_PRODUCTS from '../data/staticProducts'
import seed from '../data/mockSeed'

const KEY = 'mf_mock_db'
const SHIPPING = { standard: 30000, express: 50000, danang: 0 }

const load = () => {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) } catch {}
  return null
}
export const db = load() || {
  stock: Object.fromEntries(STATIC_PRODUCTS.map((p) => [p.id, p.stock])),
  orders: [], users: [], subs: [],
  used: {},
}
// Phần do Admin chỉnh (demo): sản phẩm sửa/thêm/xoá, trang chủ, cài đặt, cửa hàng, danh mục, mã giảm giá, media
db.admin = db.admin || { edits: {}, extra: [], removed: [], content: null, media: [] }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch {} }

// nội dung có thể chỉnh: lấy bản Admin đã sửa, nếu chưa có thì dùng dữ liệu gốc
export const content = () => {
  if (!db.admin.content) db.admin.content = JSON.parse(JSON.stringify({
    homepage: seed.homepage, settings: seed.settings, stores: seed.stores,
    categories: seed.categories, discounts: seed.discounts,
  }))
  return db.admin.content
}

export const products = () => [...STATIC_PRODUCTS, ...db.admin.extra]
  .filter((p) => !db.admin.removed.includes(p.id))
  .map((p) => ({ ...p, ...(db.admin.edits[p.id] || {}), stock: db.stock[p.id] ?? p.stock }))

const fail = (status, message) => {
  const e = new Error(message)
  e.response = { status, data: { success: false, message } }
  throw e
}

const authUser = (config) => {
  const h = config.headers?.get?.('Authorization') || config.headers?.Authorization || ''
  const id = h.startsWith('Bearer mock.') ? h.slice(12) : null
  return db.users.find((u) => u.id === id) || null
}
const needUser = (config) => authUser(config) || fail(401, 'Bạn cần đăng nhập.')

const withTier = (u) => {
  const mine = db.orders.filter((o) => o.userId === u.id && o.status !== 'cancelled')
  const totalSpent = mine.reduce((s, o) => s + o.total, 0)
  const { password, ...pub } = u
  return { ...pub, totalSpent, orderCount: mine.length, tier: totalSpent >= 5000000 ? 'VIP' : 'Member' }
}

const calcDiscount = (d, sub, ship) =>
  d.type === 'percent' ? Math.round(sub * d.value / 100) : d.type === 'fixed' ? Math.min(sub, d.value) : ship

const checkDiscount = (d, sub) => {
  if (!d) return 'Mã giảm giá không hợp lệ.'
  if (d.minOrder && sub < d.minOrder) return `Đơn tối thiểu ${d.minOrder.toLocaleString('vi-VN')}₫ để dùng mã này.`
  return null
}

function route(method, url, params, body, config) {
  let m
  if (method === 'get' && url === '/products') {
    let list = products()
    if (params?.q) list = list.filter((p) => (p.name + p.category).toLowerCase().includes(String(params.q).toLowerCase()))
    if (params?.sort === 'newest' || !params?.sort) list = [...list].sort((a, b) => b.id - a.id)
    return { success: true, products: list.slice(0, Number(params?.limit) || 100), total: list.length }
  }
  if (method === 'get' && (m = url.match(/^\/products\/(.+)$/))) {
    const p = products().find((x) => String(x.id) === m[1] || x.slug === m[1])
    if (!p) fail(404, 'Không tìm thấy sản phẩm.')
    return { success: true, product: p, related: products().filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4) }
  }
  if (method === 'get' && url === '/categories') return content().categories
  if (method === 'get' && url === '/homepage') return content().homepage
  if (method === 'get' && url === '/settings') return content().settings
  if (method === 'get' && url === '/stores') return content().stores

  if (method === 'post' && url === '/discount/validate') {
    const d = content().discounts.find((x) => x.code === String(body.code || '').toUpperCase())
    const problem = checkDiscount(d, Number(body.subtotal) || 0)
    if (problem) fail(400, problem)
    return { success: true, code: d.code, type: d.type, value: d.value, desc: d.desc, saved: calcDiscount(d, Number(body.subtotal) || 0, Number(body.shippingFee) || 0) }
  }
  if (method === 'post' && url === '/newsletter/subscribe') {
    const email = String(body.email || '').toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) fail(400, 'Email không hợp lệ.')
    if (db.subs.includes(email)) fail(409, 'Email này đã đăng ký rồi.')
    db.subs.push(email); save()
    return { success: true }
  }

  // ── Orders ──
  if (method === 'post' && url === '/orders') {
    const { customer, items, shippingMethod = 'standard', discountCode, paymentMethod = 'cod' } = body
    if (!items?.length) fail(400, 'Giỏ hàng trống.')
    if (!customer?.email || !customer?.firstName) fail(400, 'Thiếu thông tin khách hàng.')
    let subtotal = 0
    const lines = items.map((it) => {
      const p = products().find((x) => x.id === it.productId)
      if (!p) fail(400, `Sản phẩm #${it.productId} không tồn tại.`)
      if (p.stock < it.qty) fail(409, `"${p.name}" chỉ còn ${p.stock} sản phẩm, không đủ số lượng bạn yêu cầu (${it.qty}).`)
      subtotal += p.price * it.qty
      return { productId: p.id, name: p.name, size: it.size, color: it.colorHex, colorName: p.colors.find((c) => c.hex === it.colorHex)?.name || '', image: p.images?.[0] || null, qty: it.qty, price: p.price }
    })
    let shippingFee = SHIPPING[shippingMethod] ?? 30000
    if (shippingMethod === 'standard' && subtotal >= content().settings.freeShipThreshold) shippingFee = 0
    let discount = 0, entry = null
    if (discountCode) {
      entry = content().discounts.find((x) => x.code === String(discountCode).toUpperCase())
      const problem = checkDiscount(entry, subtotal)
      if (problem) fail(400, problem)
      discount = calcDiscount(entry, subtotal, shippingFee)
    }
    items.forEach((it) => { db.stock[it.productId] -= it.qty })
    const user = authUser(config)
    const order = {
      orderNumber: 'MC-' + String(Math.floor(100000 + Math.random() * 900000)),
      userId: user?.id || null, customer, items: lines, subtotal, shippingFee, discount,
      total: Math.max(0, subtotal + shippingFee - discount), shippingMethod, paymentMethod,
      discountCode: entry?.code || null, status: 'pending', createdAt: new Date().toISOString(),
    }
    db.orders.unshift(order); save()
    return { success: true, order }
  }
  if (method === 'get' && url === '/orders') {
    const u = needUser(config)
    return { success: true, orders: db.orders.filter((o) => o.userId === u.id) }
  }
  if (method === 'get' && (m = url.match(/^\/orders\/(.+)$/))) {
    const o = db.orders.find((x) => x.orderNumber === decodeURIComponent(m[1]).toUpperCase())
    if (!o || String(params?.email || '').toLowerCase() !== o.customer.email.toLowerCase())
      fail(404, 'Không tìm thấy đơn hàng (kiểm tra lại mã đơn và email).')
    return { success: true, order: o }
  }

  // ── Auth ──
  if (method === 'post' && url === '/auth/register') {
    if (!/^\S+@\S+\.\S+$/.test(body.email || '')) fail(400, 'Email không hợp lệ.')
    if (!body.password || body.password.length < 6) fail(400, 'Mật khẩu tối thiểu 6 ký tự.')
    if (db.users.some((u) => u.email === body.email.toLowerCase())) fail(409, 'Email đã được đăng ký.')
    const u = { id: 'u' + Date.now(), email: body.email.toLowerCase(), password: body.password, firstName: body.firstName || '', lastName: body.lastName || '', phone: body.phone || '', role: 'user', addresses: [] }
    db.users.push(u); save()
    return { success: true, token: 'mock.' + u.id, user: withTier(u) }
  }
  if (method === 'post' && url === '/auth/login') {
    const u = db.users.find((x) => x.email === String(body.email || '').toLowerCase() && x.password === body.password)
    if (!u) fail(401, 'Email hoặc mật khẩu không đúng.')
    return { success: true, token: 'mock.' + u.id, user: withTier(u) }
  }
  if (method === 'get' && url === '/auth/me') return { success: true, user: withTier(needUser(config)) }
  if (method === 'put' && url === '/auth/me') {
    const u = needUser(config)
    ;['firstName', 'lastName', 'phone'].forEach((k) => { if (body[k] !== undefined) u[k] = body[k] })
    if (Array.isArray(body.addresses)) u.addresses = body.addresses.map((a, i) => ({ _id: a._id || 'a' + Date.now() + i, ...a }))
    if (body.password) u.password = body.password
    save()
    return { success: true, user: withTier(u) }
  }
  fail(404, 'Demo: API này chưa được mô phỏng.')
}

export default function mockAdapter(config) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : (config.data || {})
        const data = route(String(config.method).toLowerCase(), config.url, config.params, body, config)
        resolve({ data, status: 200, statusText: 'OK', headers: {}, config })
      } catch (e) { reject(e) }
    }, 120)
  })
}
