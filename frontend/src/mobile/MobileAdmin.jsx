// App quản trị trên điện thoại: xem và xử lý đơn, thêm/sửa sản phẩm. Dùng chung backend và tài khoản với /admin.
// Mở bằng đường dẫn /app, cài lên màn hình chính như một ứng dụng (PWA).
import { useCallback, useEffect, useRef, useState } from 'react'
import { api, getToken, login, WS_URL, TOKEN_KEY } from './api'
import Orders from './Orders'
import Products from './Products'
import AddProduct from './AddProduct'
import { useStorageStatus, STORAGE_WARN } from '../utils/storageStatus'
import './mobile.css'

const Icon = ({ d, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
const I = {
  orders: <><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></>,
  add: <><circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" /></>,
  box: <><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5M12 13v8" /></>,
  more: <><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></>,
  refresh: <><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></>,
}

function beep() {
  try {
    const A = window.AudioContext || window.webkitAudioContext
    const ctx = beep.ctx || (beep.ctx = new A())
    ctx.resume?.()
    ;[0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.value = i ? 1040 : 780; o.connect(g); g.connect(ctx.destination)
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16)
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.18)
    })
  } catch { /* trình duyệt không cho phát âm thanh */ }
}

function Login({ onLogin }) {
  const [u, setU] = useState('admin'); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); if (busy) return
    setBusy(true); setErr('')
    try { onLogin(await login(u, p)) } catch (x) { setErr(x.message === 'Failed to fetch' ? 'Không kết nối được máy chủ' : x.message) }
    setBusy(false)
  }
  return (
    <div className="ma-login">
      <form onSubmit={submit}>
        <h1 className="ma-logo">MIDFINGER</h1>
        <p className="ma-sub">Quản trị cửa hàng</p>
        <input id="admin-user" autoComplete="username" autoCapitalize="none" placeholder="Tên đăng nhập" value={u} onChange={(e) => setU(e.target.value)} />
        <input id="admin-pass" type="password" autoComplete="current-password" placeholder="Mật khẩu" value={p} onChange={(e) => setP(e.target.value)} />
        {err && <p className="ma-bad" role="alert">{err}</p>}
        <button className="ma-btn" type="submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
    </div>
  )
}

export default function MobileAdmin() {
  const [token, setToken] = useState(getToken())
  const [tab, setTab] = useState('orders')
  const [orders, setOrders] = useState([]); const [products, setProducts] = useState([]); const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(false); const [error, setError] = useState('')
  const [msg, setMsg] = useState(null)
  const [fresh, setFresh] = useState([])
  const [template, setTemplate] = useState(null)
  const storage = useStorageStatus()
  const [installEvt, setInstallEvt] = useState(null)
  const seen = useRef(null)
  const msgTimer = useRef(null)

  const toast = useCallback((text, bad = false) => {
    setMsg({ text, bad }); clearTimeout(msgTimer.current); msgTimer.current = setTimeout(() => setMsg(null), 3000)
  }, [])
  const flash = useCallback((t) => toast(t, false), [toast])

  const loadOrders = useCallback(async (silent) => {
    if (!silent) setLoading(true)
    try {
      const d = await api('/orders')
      const list = Array.isArray(d) ? d : []
      if (seen.current) {
        const added = list.filter((o) => !seen.current.has(o.orderNumber) && o.status === 'pending')
        if (added.length) {
          setFresh((f) => [...added, ...f].slice(0, 20))
          beep(); try { navigator.vibrate?.([180, 80, 180]) } catch { /* bỏ qua */ }
          if (document.hidden && window.Notification?.permission === 'granted') {
            try { new Notification('Đơn mới', { body: `#${added[0].orderNumber} · ${(added[0].customer?.lastName || '')} ${(added[0].customer?.firstName || '')}`.trim() }) } catch { /* bỏ qua */ }
          }
        }
      }
      seen.current = new Set(list.map((o) => o.orderNumber))
      setOrders(list); setError('')
    } catch (e) { if (!silent || !orders.length) setError(e.message === 'Failed to fetch' ? 'Không kết nối được máy chủ' : e.message) }
    setLoading(false)
  }, [])
  const loadProducts = useCallback(async (silent) => {
    if (!silent) setLoading(true)
    try {
      const [p, c] = await Promise.all([api('/products'), api('/categories').catch(() => [])])
      setProducts(Array.isArray(p) ? p : [])
      setCats((Array.isArray(c) ? c : []).map((x) => x.name || x).filter(Boolean))
    } catch (e) { setError(e.message === 'Failed to fetch' ? 'Không kết nối được máy chủ' : e.message) }
    setLoading(false)
  }, [])
  const reloadAll = useCallback((silent) => { loadOrders(silent); loadProducts(silent) }, [loadOrders, loadProducts])

  // phiên hết hạn
  useEffect(() => {
    const h = () => setToken('')
    window.addEventListener('mf-admin-expired', h)
    return () => window.removeEventListener('mf-admin-expired', h)
  }, [])

  // tải dữ liệu, làm mới mỗi 30 giây và khi quay lại app
  useEffect(() => {
    if (!token) return
    seen.current = null
    reloadAll(false)
    const t = setInterval(() => { if (!document.hidden) loadOrders(true) }, 30000)
    const vis = () => { if (!document.hidden) loadOrders(true) }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [token])

  // đơn mới tới ngay lập tức qua WebSocket
  useEffect(() => {
    if (!token || import.meta.env.VITE_MOCK) return
    let ws, stop = false, retry
    const connect = () => {
      try { ws = new WebSocket(`${WS_URL}/?token=${encodeURIComponent(token)}`) } catch { return }
      ws.onmessage = (e) => { try { if (JSON.parse(e.data).event === 'new_order') loadOrders(true) } catch { /* bỏ qua */ } }
      ws.onclose = () => { if (!stop) retry = setTimeout(connect, 4000) }
      ws.onerror = () => { try { ws.close() } catch { /* bỏ qua */ } }
    }
    connect()
    return () => { stop = true; clearTimeout(retry); try { ws?.close() } catch { /* bỏ qua */ } }
  }, [token])

  // số đơn chờ trên tiêu đề tab
  const pending = orders.filter((o) => o.status === 'pending').length
  useEffect(() => { document.title = pending ? `(${pending}) MIDFINGER Admin` : 'MIDFINGER Admin' }, [pending])

  // cài đặt PWA: manifest, icon, service worker (chỉ ở bản thật)
  useEffect(() => {
    const add = (tag, attrs) => { const el = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); el.dataset.ma = '1'; document.head.appendChild(el); return el }
    const prevIcons = [...document.querySelectorAll('link[rel~="icon"]')].map((l) => [l, l.getAttribute('href')])
    if (!import.meta.env.VITE_MOCK) {
      add('link', { rel: 'manifest', href: '/manifest-admin.webmanifest' })
      add('link', { rel: 'apple-touch-icon', href: '/icons/admin-180.png' })
      add('meta', { name: 'theme-color', content: '#111111' })
      add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
      add('meta', { name: 'mobile-web-app-capable', content: 'yes' })
      add('meta', { name: 'apple-mobile-web-app-title', content: 'MF Admin' })
      add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black' })
      prevIcons.forEach(([l]) => l.setAttribute('href', '/icons/admin-192.png'))
      try { navigator.serviceWorker?.register('/sw-admin.js') } catch { /* bỏ qua */ }
    }
    const bip = (e) => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', bip)
    document.body.classList.add('ma-body')
    return () => {
      window.removeEventListener('beforeinstallprompt', bip)
      document.querySelectorAll('[data-ma]').forEach((n) => n.remove())
      prevIcons.forEach(([l, h]) => h && l.setAttribute('href', h))
      document.body.classList.remove('ma-body')
    }
  }, [])

  const logout = () => { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('mf_token') } catch { /* bỏ qua */ } setToken(''); setOrders([]); setProducts([]) }
  const askNotify = async () => {
    if (!window.Notification) { toast('Trình duyệt này không hỗ trợ thông báo', true); return }
    const r = await Notification.requestPermission()
    toast(r === 'granted' ? 'Đã bật thông báo khi có đơn mới' : 'Bạn chưa cho phép thông báo', r !== 'granted')
  }
  const install = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); setInstallEvt(null) }
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone

  if (!token) return <div className="ma-shell"><Login onLogin={setToken} /></div>

  const titles = { orders: 'Đơn hàng', add: 'Thêm sản phẩm', products: 'Sản phẩm', more: 'Khác' }
  return (
    <div className="ma-shell" data-lenis-prevent>
      <header className="ma-head">
        <div><h1 className="ma-logo sm">MIDFINGER</h1><span className="ma-sub">{titles[tab]}</span></div>
        {(tab === 'orders' || tab === 'products') && (
          <button type="button" className="ma-icon" onClick={() => reloadAll(false)} aria-label="Làm mới" disabled={loading}><Icon d={I.refresh} /></button>
        )}
      </header>

      {fresh.length > 0 && (
        <button type="button" className="ma-banner" onClick={() => { setTab('orders'); setFresh([]) }}>
          Có {fresh.length} đơn mới: #{fresh[0].orderNumber}. Bấm để xem
        </button>
      )}

      {storage === 'disk' && <div className="ma-warn" role="alert"><b>Cảnh báo:</b> {STORAGE_WARN}</div>}

      <main className="ma-main">
        {tab === 'orders' && <Orders orders={orders} loading={loading} error={error} reload={loadOrders} flash={flash} toast={toast} />}
        {tab === 'add' && <AddProduct categories={cats} onDone={() => loadProducts(true)} flash={flash} toast={toast} goProducts={() => setTab('products')} template={template} clearTemplate={() => setTemplate(null)} />}
        {tab === 'products' && <Products useAsTemplate={(p) => { setTemplate(p); setTab('add'); toast('Đã điền sẵn thông tin, thêm ảnh rồi đăng') }} products={products} categories={cats} loading={loading} error={error} reload={loadProducts} flash={flash} toast={toast} />}
        {tab === 'more' && (
          <div className="ma-more">
            <div className="ma-box">
              <h3 className="ma-h3">Cài app lên màn hình chính</h3>
              {standalone
                ? <p className="ma-sub">Bạn đang dùng app đã cài.</p>
                : installEvt
                  ? <button type="button" className="ma-btn" onClick={install}>Cài app MIDFINGER Admin</button>
                  : isIOS
                    ? <p className="ma-sub">Trên iPhone: mở bằng Safari, bấm nút Chia sẻ, chọn "Thêm vào MH chính".</p>
                    : <p className="ma-sub">Mở menu của trình duyệt (dấu ba chấm) và chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".</p>}
            </div>
            <div className="ma-box">
              <h3 className="ma-h3">Thông báo đơn mới</h3>
              <p className="ma-sub">App tự báo chuông và rung khi có đơn mới lúc đang mở. Bấm dưới đây để hiện thêm thông báo khi bạn chuyển sang ứng dụng khác.</p>
              <button type="button" className="ma-btn ghost" onClick={askNotify}>Bật thông báo</button>
              <button type="button" className="ma-btn ghost" onClick={beep}>Thử âm báo</button>
            </div>
            <div className="ma-box">
              <h3 className="ma-h3">Trang quản trị đầy đủ</h3>
              <a className="ma-btn ghost" href="/admin">Mở trang /admin</a>
              <a className="ma-btn ghost" href="/" target="_blank" rel="noreferrer">Xem website</a>
            </div>
            <button type="button" className="ma-btn danger" onClick={logout}>Đăng xuất</button>
          </div>
        )}
      </main>

      {msg && <div className={`ma-toast${msg.bad ? ' bad' : ''}`} role="status">{msg.text}</div>}

      <nav className="ma-nav" aria-label="Điều hướng">
        {[['orders', 'Đơn hàng', I.orders], ['add', 'Thêm SP', I.add], ['products', 'Sản phẩm', I.box], ['more', 'Khác', I.more]].map(([k, l, ic]) => (
          <button key={k} type="button" className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
            <span className="ma-ic"><Icon d={ic} />{k === 'orders' && pending > 0 && <em>{pending > 99 ? '99+' : pending}</em>}</span>{l}
          </button>
        ))}
      </nav>
    </div>
  )
}
