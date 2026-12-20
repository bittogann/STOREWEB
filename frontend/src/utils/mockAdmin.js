// Backend giả cho trang Admin trong bản demo: chặn fetch tới /api/admin/* và trả dữ liệu lưu trong trình duyệt.
// Đăng nhập demo kiểm tra bằng dấu vân tay PBKDF2 (không chứa tài khoản/mật khẩu dạng chữ).
// Lưu ý: bản demo là mã chạy ở trình duyệt nên không thể bí mật tuyệt đối; bản thật kiểm tra ở backend bằng biến môi trường.
const SALT = '6486a1239a8986de5f64501c7cb4e34a'
const HASH = '03b018c31f7a1b1db122772f812ac132ce02f4eb55d4e4b95b224ad81b2ed546'
const ITER = 200000
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)))
async function checkLogin(username, password) {
  try {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(`${username}:${password}`), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(SALT), iterations: ITER }, key, 256)
    return hex(bits) === HASH
  } catch { return false }
}
const DEMO_TOKEN = 'demo-session'
import { db, save, content, products } from './mockApi'
import STATIC_PRODUCTS from '../data/staticProducts'

const ok = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
const err = (status, error) => ok({ success: false, error }, status)

const readFile = (f) => new Promise((res) => {
  const r = new FileReader()
  r.onload = () => res(r.result)
  r.onerror = () => res('')
  r.readAsDataURL(f)
})
const mediaEntry = (f, url) => ({ url, type: f.type.startsWith('video') ? 'video' : 'image', name: f.name })

function seedOrders() {
  if (db.orders.length || db.admin.sampled) return
  db.admin.sampled = true
  const names = [['Nguyễn', 'Minh Anh'], ['Trần', 'Gia Bảo'], ['Lê', 'Thu Hà'], ['Phạm', 'Quốc Huy'], ['Võ', 'Khánh Linh'], ['Đặng', 'Hoàng Nam']]
  const statuses = ['delivered', 'delivered', 'shipping', 'confirmed', 'pending', 'cancelled']
  const ps = products()
  const now = new Date()
  names.forEach(([lastName, firstName], i) => {
    const p = ps[(i * 2) % ps.length]
    const qty = 1 + (i % 2)
    const subtotal = p.price * qty
    const shippingFee = subtotal >= 500000 ? 0 : 30000
    const d = new Date(now); d.setDate(Math.max(1, now.getDate() - i)); d.setHours(9 + i, 12 * i % 60)
    db.orders.push({
      orderNumber: 'MC-' + (100231 + i * 137), userId: null,
      customer: { firstName, lastName, email: `khach${i + 1}@example.com`, phone: `09012345${10 + i}`, address: `${12 + i} Nguyễn Huệ`, city: 'TP. Hồ Chí Minh' },
      items: [{ productId: p.id, name: p.name, size: p.sizes?.[1] || 'M', color: p.colors?.[0]?.hex, colorName: p.colors?.[0]?.name || '', image: p.images?.[0] || null, qty, price: p.price }],
      subtotal, shippingFee, discount: 0, total: subtotal + shippingFee,
      shippingMethod: 'standard', paymentMethod: i % 2 ? 'bank' : 'cod', discountCode: null,
      status: statuses[i], createdAt: d.toISOString(),
    })
  })
  db.orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  save()
}

const asAdminProduct = (p) => ({ ...p, _id: String(p.id), isNew: p.isNew ?? p.isNewProduct ?? false })

async function handle(path, method, opts) {
  let m
  const C = content()
  const body = typeof opts.body === 'string' ? (opts.body ? JSON.parse(opts.body) : {}) : {}
  const form = opts.body instanceof FormData ? opts.body : null
  const bump = () => { save() }

  if (path === '/products' && method === 'GET') return ok(products().map(asAdminProduct).sort((a, b) => a.id - b.id))
  if (path === '/products' && method === 'POST') {
    if (!body.name || !body.price || !body.category) return err(400, 'Thiếu name, price, category')
    const id = Math.max(0, ...STATIC_PRODUCTS.map((p) => p.id), ...db.admin.extra.map((p) => p.id)) + 1
    const p = {
      id, slug: String(body.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + id,
      name: body.name, category: body.category, price: Number(body.price), oldPrice: body.oldPrice ? Number(body.oldPrice) : null,
      colors: body.colors || [], sizes: body.sizes || ['S', 'M', 'L'], soldOutSizes: [], badge: body.badge || null,
      isNew: body.isNew === undefined ? true : !!body.isNew, isSale: !!body.oldPrice, stock: Number(body.stock) || 0,
      desc: body.desc || '', care: body.care || '', material: body.material || '', images: [],
    }
    db.admin.extra.push(p); db.stock[id] = p.stock; bump()
    return ok({ success: true, product: asAdminProduct(p) }, 201)
  }
  if ((m = path.match(/^\/products\/(\d+)\/images$/))) {
    const id = Number(m[1]); const cur = products().find((p) => p.id === id)
    if (!cur) return err(404, 'Không tìm thấy')
    let images = [...(cur.images || [])]
    if (method === 'POST' && form) {
      for (const f of form.getAll('images')) { const url = await readFile(f); images.push(url); db.admin.media.push(mediaEntry(f, url)) }
    } else if (method === 'DELETE') images = images.filter((u) => u !== body.url && u !== body.image)
    const ex = db.admin.extra.find((p) => p.id === id)
    if (ex) ex.images = images; else db.admin.edits[id] = { ...(db.admin.edits[id] || {}), images }
    bump(); return ok({ success: true, images })
  }
  if ((m = path.match(/^\/products\/(\d+)$/))) {
    const id = Number(m[1])
    if (method === 'DELETE') { db.admin.extra = db.admin.extra.filter((p) => p.id !== id); if (id <= 1000) db.admin.removed.push(id); bump(); return ok({ success: true }) }
    if (method === 'PUT') {
      const patch = { ...body }
      ;['price', 'stock'].forEach((k) => { if (patch[k] !== undefined) patch[k] = Number(patch[k]) })
      if (patch.oldPrice !== undefined) patch.oldPrice = patch.oldPrice ? Number(patch.oldPrice) : null
      if (patch.stock !== undefined) db.stock[id] = patch.stock
      delete patch.stock
      const ex = db.admin.extra.find((p) => p.id === id)
      if (ex) Object.assign(ex, patch); else db.admin.edits[id] = { ...(db.admin.edits[id] || {}), ...patch }
      bump(); return ok({ success: true, product: asAdminProduct(products().find((p) => p.id === id)) })
    }
  }

  if (path === '/homepage' && method === 'GET') return ok(C.homepage)
  if ((m = path.match(/^\/homepage\/(ticker|hero|marquee|banner|about|countdown)$/)) && method === 'PUT') {
    C.homepage[m[1]] = { ...(C.homepage[m[1]] || {}), ...body }; bump(); return ok({ success: true, [m[1]]: C.homepage[m[1]] })
  }
  if ((m = path.match(/^\/homepage\/(hero|banner)\/media$/))) {
    if (method === 'DELETE') { Object.assign(C.homepage[m[1]], { image: '', video: '', mediaType: 'none' }); bump(); return ok({ success: true }) }
    const f = form?.get('media'); if (!f) return err(400, 'Không có file')
    const url = await readFile(f); const isVideo = f.type.startsWith('video')
    if (m[1] === 'hero') Object.assign(C.homepage.hero, { mediaType: isVideo ? 'video' : 'image', [isVideo ? 'video' : 'image']: url })
    else Object.assign(C.homepage.banner, { [isVideo ? 'video' : 'image']: url, mediaType: isVideo ? 'video' : 'image' })
    db.admin.media.push(mediaEntry(f, url)); bump()
    return ok({ success: true, url, mediaType: isVideo ? 'video' : 'image' })
  }

  if (path === '/stores' && method === 'GET') return ok(C.stores)
  if (path === '/stores' && method === 'POST') {
    if (!body.name || !body.addr) return err(400, 'Thiếu name, addr')
    const store = { id: Math.max(0, ...C.stores.map((s) => s.id)) + 1, mapUrl: '', hours: '', ...body }
    C.stores.push(store); bump(); return ok({ success: true, store }, 201)
  }
  if ((m = path.match(/^\/stores\/(\d+)$/))) {
    const i = C.stores.findIndex((s) => s.id === Number(m[1])); if (i < 0) return err(404, 'Không tìm thấy')
    if (method === 'DELETE') { C.stores.splice(i, 1); bump(); return ok({ success: true }) }
    if (method === 'PUT') { Object.assign(C.stores[i], body); bump(); return ok({ success: true, store: C.stores[i] }) }
  }

  if (path === '/discounts' && method === 'GET') return ok(C.discounts.map((d) => ({ active: true, usedCount: 0, ...d })))
  if (path === '/discounts' && method === 'POST') {
    if (!body.code || !body.type) return err(400, 'Thiếu thông tin')
    const code = String(body.code).toUpperCase()
    if (C.discounts.some((d) => d.code === code)) return err(409, 'Mã đã tồn tại')
    const d = { active: true, usedCount: 0, ...body, code, value: Number(body.value) || 0 }
    C.discounts.push(d); bump(); return ok({ success: true, ...d }, 201)
  }
  if ((m = path.match(/^\/discounts\/(.+)$/))) {
    const code = decodeURIComponent(m[1]).toUpperCase(); const i = C.discounts.findIndex((d) => d.code === code)
    if (i < 0) return err(404, 'Không tìm thấy')
    if (method === 'DELETE') { C.discounts.splice(i, 1); bump(); return ok({ success: true }) }
    if (method === 'PUT') { Object.assign(C.discounts[i], body); bump(); return ok({ success: true, ...C.discounts[i] }) }
  }

  if (path === '/orders' && method === 'GET') { seedOrders(); return ok(db.orders) }
  if ((m = path.match(/^\/orders\/([^/]+)\/status$/)) && method === 'PUT') {
    const o = db.orders.find((x) => x.orderNumber === decodeURIComponent(m[1])); if (!o) return err(404, 'Không tìm thấy đơn hàng')
    if (!['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'].includes(body.status)) return err(400, 'Trạng thái không hợp lệ')
    o.status = body.status; bump(); return ok({ success: true, order: o })
  }
  if ((m = path.match(/^\/orders\/([^/]+)$/)) && method === 'DELETE') {
    const i = db.orders.findIndex((x) => x.orderNumber === decodeURIComponent(m[1])); if (i < 0) return err(404, 'Không tìm thấy đơn hàng')
    db.orders.splice(i, 1); bump(); return ok({ success: true })
  }

  if (path === '/settings' && method === 'GET') return ok(C.settings)
  if (path === '/settings' && method === 'PUT') { C.settings = { ...C.settings, ...body }; bump(); return ok({ success: true, settings: C.settings }) }

  if (path === '/media' && method === 'GET') return ok(db.admin.media)
  if (path === '/media/upload' && method === 'POST') {
    const files = []
    for (const f of form?.getAll('files') || []) { const url = await readFile(f); const e = mediaEntry(f, url); db.admin.media.push(e); files.push(e) }
    bump(); return ok({ success: true, files })
  }
  if (path === '/media' && method === 'DELETE') { db.admin.media = db.admin.media.filter((x) => x.url !== body.url); bump(); return ok({ success: true }) }

  // Danh mục trong demo là danh sách tên (chuỗi); Admin cần {_id, name}
  const catName = (c) => (typeof c === 'string' ? c : c.name)
  if (path === '/categories' && method === 'GET') return ok(C.categories.map((c) => ({ _id: catName(c), name: catName(c) })))
  if (path === '/categories' && method === 'POST') {
    const name = String(body.name || '').trim(); if (!name) return err(400, 'Thiếu tên danh mục')
    if (C.categories.some((c) => catName(c).toLowerCase() === name.toLowerCase())) return err(409, 'Danh mục đã tồn tại')
    C.categories.push(name); bump(); return ok({ success: true, category: { _id: name, name } }, 201)
  }
  if ((m = path.match(/^\/categories\/(.+)$/)) && method === 'DELETE') {
    const id = decodeURIComponent(m[1]); const i = C.categories.findIndex((c) => catName(c) === id)
    if (i < 0) return err(404, 'Không tìm thấy danh mục')
    const used = products().filter((p) => p.category === id).length
    if (used) return err(409, `Không thể xoá — đang có ${used} sản phẩm dùng danh mục này`)
    C.categories.splice(i, 1); bump(); return ok({ success: true })
  }

  if (path === '/stats' && method === 'GET') {
    seedOrders()
    const now = new Date(); const sod = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const sow = new Date(sod); sow.setDate(sod.getDate() - sod.getDay()); const som = new Date(now.getFullYear(), now.getMonth(), 1)
    const live = db.orders.filter((o) => o.status !== 'cancelled')
    const sum = (from) => live.filter((o) => new Date(o.createdAt) >= from).reduce((s, o) => s + o.total, 0)
    const byStatus = {}; db.orders.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1 })
    const byDayMap = {}; live.filter((o) => new Date(o.createdAt) >= som).forEach((o) => {
      const d = new Date(o.createdAt).getDate(); byDayMap[d] = byDayMap[d] || { _id: d, total: 0, count: 0 }; byDayMap[d].total += o.total; byDayMap[d].count++
    })
    const u = db.users
    return ok({
      success: true,
      orders: { byStatus, total: db.orders.length },
      revenue: { today: sum(sod), week: sum(sow), month: sum(som), byDay: Object.values(byDayMap).sort((a, b) => a._id - b._id) },
      users: { today: 0, week: u.length, month: u.length, total: u.length },
    })
  }
  return err(404, 'Demo: API này chưa được mô phỏng.')
}

export function installMockAdmin() {
  const real = window.fetch.bind(window)
  window.fetch = (input, opts = {}) => {
    const url = typeof input === 'string' ? input : input?.url || ''
    const i = url.indexOf('/api/admin')
    if (i < 0) return real(input, opts)
    const path = url.slice(i + '/api/admin'.length).split('?')[0] || '/'
    const method = String(opts.method || 'GET').toUpperCase()
    if (path === '/login' && method === 'POST') {
      let b = {}; try { b = JSON.parse(opts.body || '{}') } catch {}
      return checkLogin(String(b.username || ''), String(b.password || '')).then((okLogin) =>
        okLogin ? ok({ success: true, token: DEMO_TOKEN }) : err(401, 'Sai tài khoản hoặc mật khẩu'))
    }
    const auth = opts.headers?.Authorization ?? opts.headers?.get?.('Authorization') ?? ''
    if (auth !== `Bearer ${DEMO_TOKEN}`) return Promise.resolve(err(403, 'Không có quyền truy cập'))
    return handle(path, method, opts)
      .catch((e) => err(500, e.message))
  }
  // WebSocket thông báo đơn mới không có ở demo: trả về đối tượng giả để không báo lỗi
  window.WebSocket = class { constructor() { setTimeout(() => this.onerror?.(), 0) } close() {} }
}
