require('dotenv').config()
require('express-async-errors')
const http = require('http')
const path = require('path')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
const jwt = require('jsonwebtoken')
const { WebSocketServer } = require('ws')

const connectDB = require('./config/db')
const User = require('./models/User')
const { seedIfEmpty } = require('./utils/seedRunner')

for (const k of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[k]) { console.error(`✗ Thiếu biến môi trường ${k}`); process.exit(1) }
}

const app = express()
const isProd = process.env.NODE_ENV === 'production'
app.set('trust proxy', 1) // Render/Vercel đứng sau proxy

// ── CORS ──────────────────────────────────────────────
const allowed = new Set([
  'http://localhost:5173', 'http://localhost:3000',
  ...String(process.env.FRONTEND_URL || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
])
app.use(cors({
  origin(origin, cb) {
    if (!origin || allowed.has(origin)) return cb(null, true)
    cb(new Error(`CORS: ${origin} không được phép`))
  },
  credentials: true,
}))
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan(isProd ? 'combined' : 'dev'))
app.use(express.json({ limit: '1mb' }))

// ── File tĩnh (ảnh/video upload) ─────────────────────
const staticOpts = { maxAge: isProd ? '7d' : 0 }
app.use('/images', express.static(path.join(__dirname, 'public/images'), staticOpts))
app.use('/videos', express.static(path.join(__dirname, 'public/videos'), staticOpts))

// ── Rate limit ───────────────────────────────────────
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Quá nhiều lần thử, vui lòng đợi ít phút.' } }))
app.use('/api/admin', rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false }))
app.use('/api/orders', rateLimit({ windowMs: 15 * 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false }))

// ── Routes ───────────────────────────────────────────
app.get('/', (req, res) => res.json({ ok: true, name: 'midfinger-api' }))
app.get('/health', (req, res) => res.json({ ok: true, storage: require('./utils/storage').enabled() ? 'cloudinary' : 'disk', mail: require('./utils/mailer').provider() || 'off' }))
app.use('/api/auth', require('./routes/auth'))
app.use('/api/products', require('./routes/products'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api', require('./routes/misc'))

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Không tìm thấy API.' }))
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err)
  const status = err.status || (err.message?.startsWith('CORS') ? 403 : 500)
  res.status(status).json({ success: false, error: err.message, message: err.message })
})

// ── WebSocket: thông báo đơn mới cho Admin ──────────
const server = http.createServer(app)
const wss = new WebSocketServer({ server })

async function wsAuthorized(token) {
  if (!token) return false
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if (decoded.adm === true) return true
    const user = await User.findOne({ id: decoded.id })
    return user?.role === 'admin'
  } catch { return false }
}

wss.on('connection', async (ws, req) => {
  const token = new URL(req.url, 'http://x').searchParams.get('token')
  if (!(await wsAuthorized(token))) return ws.close(4401, 'unauthorized')
  ws.isAlive = true
  ws.on('pong', () => { ws.isAlive = true })
})
// ping để giữ kết nối sống qua proxy
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate()
    ws.isAlive = false
    ws.ping()
  })
}, 30000)

global.notifyAdmins = (event, data) => {
  const msg = JSON.stringify({ event, data })
  wss.clients.forEach((c) => { if (c.readyState === 1) c.send(msg) })
}

// ── Start ────────────────────────────────────────────
const PORT = process.env.PORT || 4000
connectDB()
  .then(async () => {
    if (process.env.AUTO_SEED !== 'false') await seedIfEmpty()
    server.listen(PORT, () => console.log(`✓ API chạy tại http://localhost:${PORT}`))
  })
  .catch((err) => { console.error('✗ Không kết nối được MongoDB:', err.message); process.exit(1) })
