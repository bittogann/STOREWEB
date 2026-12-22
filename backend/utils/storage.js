// utils/storage.js — lưu ảnh/video.
// Có biến CLOUDINARY_* → upload lên Cloudinary (giữ lâu dài, không mất khi Render khởi động lại).
// Không có → lưu vào ổ đĩa như cũ (chỉ dùng khi chạy thử trên máy).
const crypto = require('crypto')
const path = require('path')

function creds() {
  let cloud = process.env.CLOUDINARY_CLOUD_NAME, key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(process.env.CLOUDINARY_URL || '')
  if (m) { key = key || m[1]; secret = secret || m[2]; cloud = cloud || m[3] }
  return cloud && key && secret ? { cloud, key, secret } : null
}
const enabled = () => !!creds()
const FOLDER = process.env.CLOUDINARY_FOLDER || 'midfinger'
const isVideoName = (n) => /\.(mp4|webm|mov)$/i.test(n || '')

const sign = (params, secret) =>
  crypto.createHash('sha1')
    .update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + secret)
    .digest('hex')

// Tải một file (multer memoryStorage) lên Cloudinary, trả về URL https đầy đủ
async function uploadBuffer(file) {
  const c = creds()
  const resource = isVideoName(file.originalname) ? 'video' : 'image'
  const timestamp = Math.floor(Date.now() / 1000)
  const base = path.basename(file.originalname, path.extname(file.originalname)).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
  const public_id = `${base || 'file'}-${Date.now()}`
  const params = { folder: FOLDER, public_id, timestamp }
  const form = new FormData()
  form.append('file', new Blob([file.buffer], { type: file.mimetype }), file.originalname)
  Object.entries(params).forEach(([k, v]) => form.append(k, String(v)))
  form.append('api_key', c.key)
  form.append('signature', sign(params, c.secret))
  const r = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/${resource}/upload`, { method: 'POST', body: form })
  const d = await r.json().catch(() => ({}))
  if (!r.ok || !d.secure_url) throw new Error(d?.error?.message || `Cloudinary lỗi ${r.status}`)
  return d.secure_url
}

// Trả về URL lưu vào database cho một file multer
async function persist(file) {
  if (enabled()) return uploadBuffer(file)
  const isVideo = isVideoName(file.originalname)
  return `/${isVideo ? 'videos' : 'images'}/${file.filename}`
}

// Liệt kê thư viện media trên Cloudinary
async function list() {
  const c = creds()
  const auth = 'Basic ' + Buffer.from(`${c.key}:${c.secret}`).toString('base64')
  const out = []
  for (const type of ['image', 'video']) {
    const r = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/resources/${type}?type=upload&prefix=${encodeURIComponent(FOLDER)}/&max_results=500`, { headers: { Authorization: auth } })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d?.error?.message || `Cloudinary lỗi ${r.status}`)
    for (const x of d.resources || []) out.push({ url: x.secure_url, type, name: x.public_id.split('/').pop() + (x.format ? '.' + x.format : ''), created: x.created_at })
  }
  return out.sort((a, b) => String(b.created).localeCompare(String(a.created))).map(({ created, ...rest }) => rest)
}

// Xoá file theo URL Cloudinary
async function removeByUrl(url) {
  const c = creds()
  const m = /\/(image|video)\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/.exec(url || '')
  if (!c || !m || !m[2].startsWith(FOLDER + '/')) return false
  const params = { public_id: m[2], timestamp: Math.floor(Date.now() / 1000) }
  const form = new URLSearchParams({ ...params, api_key: c.key, signature: sign(params, c.secret) })
  const r = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/${m[1]}/destroy`, { method: 'POST', body: form })
  return r.ok
}

const isRemote = (u) => /^https?:\/\//i.test(u || '')
module.exports = { enabled, persist, list, removeByUrl, isRemote }
