// src/pages/AdminPage.jsx — Full Admin Panel
import { useState, useEffect, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { BANKS } from '../utils/vietqr'
import { TEXT_GROUPS, baseText } from '../i18n'
import { useSite } from '../store/siteStore'
import { useStorageStatus, STORAGE_WARN } from '../utils/storageStatus'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
const BASE = import.meta.env.VITE_MOCK ? '' : (import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:4000')
const abs = (p) => (!p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : `${BASE}${p}`)
const WS_URL = import.meta.env.VITE_WS_URL || (BASE.replace(/^http/, 'ws'))
const TOKEN_KEY = 'mf_admin_token'

function af(path, opts = {}) {
  // token phiên admin (lấy sau khi đăng nhập); hoặc token của tài khoản có role admin
  const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem('mf_token') || ''
  return fetch(`${API}/admin${path}`, {
    ...opts,
    headers: {
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(opts.headers || {})
    }
  }).then((r) => {
    // phiên hết hạn hoặc không có quyền: quay lại màn đăng nhập
    if (r.status === 401 || r.status === 403) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('mf-admin-expired'))
    }
    return r
  })
}

// ── Helpers ──────────────────────────────────────────────────────────
const fmt = (n) => Number(n).toLocaleString('vi-VN')
const ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled']
const STATUS_LABELS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã huỷ' }
const STATUS_COLORS = { pending: '#f59e0b', confirmed: '#3b82f6', shipping: '#8b5cf6', delivered: '#10b981', cancelled: '#ef4444' }

// ── Login ─────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const handle = async (e) => {
    e?.preventDefault()
    if (busy) return
    setBusy(true); setErr('')
    try {
      const r = await fetch(`${API}/admin/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password: pw }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok && d.token) { localStorage.setItem(TOKEN_KEY, d.token); onLogin(d.token) }
      else setErr(d.error || 'Sai tài khoản hoặc mật khẩu')
    } catch { setErr('Không kết nối được máy chủ') }
    setBusy(false)
  }
  return (
    <div style={S.loginWrap}>
      <form style={S.loginBox} onSubmit={handle}>
        <p style={S.loginLogo}>MIDFINGER</p>
        <p style={S.loginSub}>ADMIN PANEL</p>
        <input id="admin-user" type="text" placeholder="Tài khoản" value={username} autoComplete="username"
          onChange={e => setUsername(e.target.value)} style={S.input} autoFocus />
        <input id="admin-pass" type="password" placeholder="Mật khẩu" value={pw} autoComplete="current-password"
          onChange={e => setPw(e.target.value)} style={S.input} />
        {err && <p style={{ color: '#ef4444', fontSize: 13, margin: '4px 0 8px' }}>{err}</p>}
        <button type="submit" disabled={busy || !username || !pw} style={{ ...S.btnPrimary, width: '100%', opacity: busy || !username || !pw ? 0.6 : 1 }}>
          {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>
    </div>
  )
}

function UploadBtn({ label, accept, onUploaded, multiple = false }) {
  const ref = useRef()
  const [loading, setLoading] = useState(false)
  const handle = async (e) => {
    const files = e.target.files; if (!files.length) return
    setLoading(true)
    const fd = new FormData()
    Array.from(files).forEach(f => fd.append('files', f))
    const r = await af('/media/upload', { method: 'POST', body: fd })
    const d = await r.json()
    setLoading(false)
    if (d.success) onUploaded(d.files)
    e.target.value = ''
  }
  return (
    <>
      <button onClick={() => ref.current.click()} style={{ ...S.btnSecondary, fontSize: 12 }} disabled={loading}>
        {loading ? '⏳ Đang upload...' : label}
      </button>
      <input ref={ref} type="file" accept={accept} multiple={multiple} style={{ display: 'none' }} onChange={handle} />
    </>
  )
}

// ── Media picker ──────────────────────────────────────────────────────
function MediaPicker({ value, onSelect, accept = 'image/*,video/*', label = 'Chọn media' }) {
  const [media, setMedia] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const loadMedia = async () => {
    setLoading(true); setErr('')
    try {
      const r = await af('/media'); const d = await r.json()
      setMedia(Array.isArray(d) ? d : [])
    } catch { setErr('Không tải được thư viện. Kiểm tra mạng rồi bấm Tải lại.') }
    setLoading(false)
  }
  const openPicker = () => { setOpen(true); loadMedia() }
  const close = () => setOpen(false)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <button type="button" onClick={openPicker} style={{ ...S.btnSecondary, fontSize: 12 }}>{label}</button>
        {value && <button type="button" onClick={() => onSelect(null)} style={{ ...S.btnDanger, fontSize: 11, padding: '4px 8px' }}><Icon name="x" size={12} stroke={2.25} /> Xoá</button>}
      </div>
      {value && (
        value.match(/\.(mp4|webm|mov)/i)
          ? <video src={abs(value)} style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 6 }} controls />
          : <img src={abs(value)} style={{ width: '100%', maxHeight: 200, objectFit: 'contain', background: '#f4f4f4', borderRadius: 6 }} alt="" />
      )}
      {open && createPortal(
        <div style={S.modalOverlay} onClick={close}>
          <div style={{ ...S.modalBox, width: 'min(640px, 94vw)', maxHeight: '86vh', overflow: 'auto', padding: 20, boxSizing: 'border-box' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap', position: 'sticky', top: -20, background: '#fff', padding: '4px 0 8px', zIndex: 1 }}>
              <p style={{ ...S.sectionTitle, margin: 0 }}>Thư viện media</p>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <UploadBtn label="+ Upload mới" accept={accept} multiple onUploaded={() => loadMedia()} />
                <button type="button" onClick={close} aria-label="Đóng" style={{ ...S.btnSecondary, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '8px 12px' }}>
                  <Icon name="x" size={14} stroke={2.25} /> Đóng
                </button>
              </div>
            </div>
            {loading && <p style={{ color: '#aaa', textAlign: 'center', padding: 32 }}>Đang tải...</p>}
            {err && (
              <p style={{ color: '#c0392b', textAlign: 'center', padding: 16 }}>
                {err} <button type="button" onClick={loadMedia} style={{ ...S.btnSecondary, fontSize: 12, marginLeft: 8 }}>Tải lại</button>
              </p>
            )}
            {!loading && !err && media.length === 0 && <p style={{ color: '#aaa', textAlign: 'center', padding: 32 }}>Chưa có file nào. Bấm "+ Upload mới" để thêm.</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
              {media.map((m, i) => (
                <div key={i} style={{ cursor: 'pointer', border: value === m.url ? '2px solid #111' : '2px solid transparent', borderRadius: 6 }}
                  onClick={() => { onSelect(m.url); close() }}>
                  {m.type === 'video'
                    ? <div style={{ background: '#111', borderRadius: 4, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 24 }}>▶</div>
                    : <img src={abs(m.url)} style={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 4 }} alt="" />
                  }
                  <p style={{ fontSize: 10, color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: '2px 4px' }}>{m.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: SẢN PHẨM
// ══════════════════════════════════════════════════════════════════════
const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free size']
const BADGES = ['', 'New', 'Sale', 'Drop', 'Hot']
const AVAILABLE_COLORS = [
  { hex: '#111111', name: 'Đen' },
  { hex: '#ffffff', name: 'Trắng' },
  { hex: '#8b7d7b', name: 'Xám' },
  { hex: '#c0392b', name: 'Đỏ' },
  { hex: '#2f4f8f', name: 'Navy' },
]

function TabProducts() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({})
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    af('/products').then(r => r.json()).then(d => Array.isArray(d) && setProducts(d))
    af('/categories').then(r => r.json()).then(d => Array.isArray(d) && setCategories(d))
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const selectProduct = (p) => { setSelected(p); setForm({ ...p }); setMsg('') }

  const save = async () => {
    setSaving(true); setMsg('')
    const r = await af(`/products/${selected.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form)
    })
    const d = await r.json(); setSaving(false)
    if (d.success) { setProducts(ps => ps.map(p => p.id === d.product.id ? d.product : p)); setSelected(d.product); setMsg('✓ Đã lưu!') }
    else setMsg('✗ Lỗi: ' + d.error)
  }

  const addProduct = async (data) => {
    const r = await af('/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    const d = await r.json()
    if (d.success) { setProducts(ps => [...ps, d.product]); setShowAdd(false) }
  }

  const deleteProduct = async () => {
    if (!confirm(`Xoá "${selected.name}"?`)) return
    const r = await af(`/products/${selected.id}`, { method: 'DELETE' })
    const d = await r.json()
    if (d.success) { setProducts(ps => ps.filter(p => p.id !== selected.id)); setSelected(null) }
  }

  const uploadImages = async (files) => {
    // files already uploaded to media library, now link to product
    const fd = new FormData()
    // re-upload directly to product
  }

  const uploadToProduct = async (e, id) => {
    const files = e.target.files; if (!files.length) return
    const fd = new FormData()
    Array.from(files).forEach(f => fd.append('images', f))
    const r = await af(`/products/${id}/images`, { method: 'POST', body: fd })
    const d = await r.json()
    if (d.success) {
      setProducts(ps => ps.map(p => p.id === id ? { ...p, images: d.images } : p))
      setSelected(s => s?.id === id ? { ...s, images: d.images } : s)
      setForm(f => ({ ...f, images: d.images }))
    }
    e.target.value = ''
  }

  const deleteImg = async (imgUrl) => {
    const r = await af(`/products/${selected.id}/images`, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imageUrl: imgUrl })
    })
    const d = await r.json()
    if (d.success) {
      setProducts(ps => ps.map(p => p.id === selected.id ? { ...p, images: d.images } : p))
      setForm(f => ({ ...f, images: d.images }))
    }
  }

  const filtered = products.filter(p => p.name?.toLowerCase().includes(search.toLowerCase()) || p.category?.toLowerCase().includes(search.toLowerCase()))
  const imgRef = useRef()

  return (
    <div style={S.tabLayout}>
      {/* Sidebar list */}
      <div style={S.tabSidebar}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}>
          <input placeholder="Tìm sản phẩm..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...S.input, marginBottom: 8 }} />
          <button onClick={() => setShowAdd(true)} style={{ ...S.btnPrimary, width: '100%', fontSize: 12 }}>+ Thêm sản phẩm</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.map(p => (
            <div key={p.id} onClick={() => selectProduct(p)} style={{ ...S.listRow, background: selected?.id === p.id ? '#f5f5f5' : '#fff', borderLeft: selected?.id === p.id ? '3px solid #111' : '3px solid transparent' }}>
              {p.images?.[0] ? <img src={abs(p.images[0])} style={S.listThumb} alt="" /> : <div style={S.listThumbEmpty}>—</div>}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={S.listName}>{p.name}</p>
                <p style={S.listMeta}>{p.category} · {fmt(p.price)}₫ · Tồn: {p.stock}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit panel */}
      <div style={S.tabMain}>
        {!selected ? (
          <div style={S.empty}><p style={S.emptyIcon}><Icon name="box" size={44} stroke={1.25} /></p><p>Chọn sản phẩm để chỉnh sửa</p></div>
        ) : (
          <div style={{ maxWidth: 700 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <p style={{ fontWeight: 800, fontSize: 20, margin: 0 }}>{selected.name}</p>
              <button onClick={deleteProduct} style={S.btnDanger}>Xoá sản phẩm</button>
            </div>

            {/* Images */}
            <div style={S.card}>
              <p style={S.sectionTitle}>Ảnh sản phẩm</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                {form.images?.map((img, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img src={abs(img)} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 6 }} alt="" />
                    <button onClick={() => deleteImg(img)} style={S.imgDel}><Icon name="x" size={10} stroke={3} /></button>
                  </div>
                ))}
                <div onClick={() => imgRef.current.click()} style={S.imgAdd}>+ Thêm ảnh</div>
                <input ref={imgRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => uploadToProduct(e, selected.id)} />
              </div>
            </div>

            {/* Basic info */}
            <div style={S.card}>
              <p style={S.sectionTitle}>Thông tin cơ bản</p>
              <div style={S.grid2}>
                <Field label="Tên"><input value={form.name || ''} onChange={e => set('name', e.target.value)} style={S.input} /></Field>
                <Field label="Danh mục"><select value={form.category || ''} onChange={e => set('category', e.target.value)} style={S.input}>{categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}</select></Field>
                <Field label="Giá (₫)"><input type="number" value={form.price || ''} onChange={e => set('price', e.target.value)} style={S.input} /></Field>
                <Field label="Giá cũ (₫)"><input type="number" value={form.oldPrice || ''} onChange={e => set('oldPrice', e.target.value)} placeholder="Để trống nếu không" style={S.input} /></Field>
                <Field label="Tồn kho"><input type="number" value={form.stock || ''} onChange={e => set('stock', e.target.value)} style={S.input} /></Field>
                <Field label="Badge"><select value={form.badge || ''} onChange={e => set('badge', e.target.value)} style={S.input}>{BADGES.map(b => <option key={b} value={b}>{b || '(Không có)'}</option>)}</select></Field>
              </div>
              <div style={{ display: 'flex', gap: 20, marginTop: 4 }}>
                <label style={S.checkLabel}><input type="checkbox" checked={!!form.isNew} onChange={e => set('isNew', e.target.checked)} /> Sản phẩm mới</label>
                <label style={S.checkLabel}><input type="checkbox" checked={!!form.isSale} onChange={e => set('isSale', e.target.checked)} /> Đang sale</label>
              </div>
            </div>
            {/* Colors */}
            <div style={S.card}>
              <p style={S.sectionTitle}>Màu sắc có bán</p>
              <ColorPicker value={form.colors || []} onChange={(colors) => set('colors', colors)} />
            </div>
            {/* Sizes */}
            
            <div style={S.card}>
              <p style={S.sectionTitle}>Sizes có bán</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {ALL_SIZES.map(s => (
                  <button key={s} onClick={() => set('sizes', form.sizes?.includes(s) ? form.sizes.filter(x => x !== s) : [...(form.sizes || []), s])}
                    style={{ ...S.sizeBtn, background: form.sizes?.includes(s) ? '#111' : '#f0f0f0', color: form.sizes?.includes(s) ? '#fff' : '#111' }}>{s}</button>
                ))}
              </div>
              <p style={{ ...S.sectionTitle, marginBottom: 8 }}>Sizes hết hàng</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {form.sizes?.map(s => (
                  <button key={s} onClick={() => set('soldOutSizes', form.soldOutSizes?.includes(s) ? form.soldOutSizes.filter(x => x !== s) : [...(form.soldOutSizes || []), s])}
                    style={{ ...S.sizeBtn, background: form.soldOutSizes?.includes(s) ? '#ef4444' : '#f0f0f0', color: form.soldOutSizes?.includes(s) ? '#fff' : '#111' }}>{s}</button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div style={S.card}>
              <p style={S.sectionTitle}>Mô tả</p>
              <Field label="Mô tả sản phẩm"><textarea value={form.desc || ''} onChange={e => set('desc', e.target.value)} style={{ ...S.input, minHeight: 80 }} /></Field>
              <Field label="Hướng dẫn bảo quản"><input value={form.care || ''} onChange={e => set('care', e.target.value)} style={S.input} /></Field>
              <Field label="Chất liệu"><input value={form.material || ''} onChange={e => set('material', e.target.value)} style={S.input} /></Field>
            </div>

            <Msg msg={msg} />
            <button onClick={save} disabled={saving} style={S.btnPrimary}>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
          </div>
        )}
      </div>

      {/* Add modal */}
      {showAdd && (
        <Modal title="Thêm sản phẩm mới" onClose={() => setShowAdd(false)}>
          <AddProductForm onAdd={addProduct} onClose={() => setShowAdd(false)} categories={categories} />
        </Modal>
      )}
    </div>
  )
}

function AddProductForm({ onAdd, onClose, categories = [] }) {
  const [f, setF] = useState({ name: '', category: categories[0]?.name || '', price: '', stock: 0, colors: [] })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  return (
    <>
      <Field label="Tên *"><input value={f.name} onChange={e => set('name', e.target.value)} style={S.input} /></Field>
      <Field label="Danh mục"><select value={f.category} onChange={e => set('category', e.target.value)} style={S.input}>{categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}</select></Field>
      <Field label="Giá (₫) *"><input type="number" value={f.price} onChange={e => set('price', e.target.value)} style={S.input} /></Field>
      <Field label="Tồn kho"><input type="number" value={f.stock} onChange={e => set('stock', e.target.value)} style={S.input} /></Field>
      <Field label="Màu sắc">
        <ColorPicker value={f.colors} onChange={(colors) => set('colors', colors)} />
      </Field>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={() => { if (!f.name || !f.price) return alert('Nhập tên và giá'); onAdd(f) }} style={S.btnPrimary}>Tạo sản phẩm</button>
        <button onClick={onClose} style={S.btnSecondary}>Huỷ</button>
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: TRANG CHỦ
// ══════════════════════════════════════════════════════════════════════
function TabHomepage() {
  const [hp, setHp] = useState(null)
  const [section, setSection] = useState('hero')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    af('/homepage').then(r => r.json()).then(d => setHp(d))
  }, [])

  const save = async (key, data) => {
    const r = await af(`/homepage/${key}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    const d = await r.json()
    if (d.success) { setHp(h => ({ ...h, [key]: d[key] })); setMsg('✓ Đã lưu!'); setTimeout(() => setMsg(''), 2000) }
    else setMsg('✗ Lỗi')
  }

  if (!hp) return <div style={S.empty}><p>Đang tải...</p></div>

  const sections = [
    { key: 'hero', label: 'Hero', icon: 'image' },
    { key: 'marquee', label: 'Marquee', icon: 'film' },
    { key: 'banner', label: 'Banner', icon: 'banner' },
    { key: 'about', label: 'About', icon: 'info' },
  ]

  return (
    <div style={S.tabLayout}>
      <div style={{ ...S.tabSidebar, width: 200 }}>
        <p style={{ padding: '16px 16px 8px', fontWeight: 700, fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#888' }}>Sections</p>
        {sections.map(s => (
          <div key={s.key} onClick={() => setSection(s.key)} style={{ padding: '10px 16px', cursor: 'pointer', background: section === s.key ? '#f5f5f5' : 'transparent', borderLeft: section === s.key ? '3px solid #111' : '3px solid transparent', fontSize: 13, fontWeight: section === s.key ? 700 : 400 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name={s.icon} size={16} />{s.label}</span>
          </div>
        ))}
      </div>
      <div style={S.tabMain}>
        <Msg msg={msg} />

        {section === 'hero' && <HeroEditor data={hp.hero} onSave={d => save('hero', d)} />}
        {section === 'marquee' && <MarqueeEditor data={hp.marquee} onSave={d => save('marquee', d)} />}
        {section === 'banner' && <BannerEditor data={hp.banner} onSave={d => save('banner', d)} />}
        {section === 'about' && <AboutEditor data={hp.about} onSave={d => save('about', d)} />}
      </div>
    </div>
  )
}

function TickerEditor({ data, onSave }) {
  const [items, setItems] = useState([...data.items])
  const [enabled, setEnabled] = useState(data.enabled)
  return (
    <div style={{ maxWidth: 600 }}>
      <SectionHeader title="Ticker — Thanh chạy trên cùng" />
      <div style={S.card}>
        <label style={S.checkLabel}><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /> Hiển thị ticker</label>
        <p style={{ ...S.sectionTitle, marginTop: 16 }}>Các dòng chữ (kéo để sắp xếp)</p>
        {items.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input value={item} onChange={e => { const n = [...items]; n[i] = e.target.value; setItems(n) }} style={{ ...S.input, marginBottom: 0, flex: 1 }} />
            <button onClick={() => setItems(items.filter((_, j) => j !== i))} style={{ ...S.btnDanger, padding: '8px 12px' }}><Icon name="x" size={14} stroke={2.25} /></button>
          </div>
        ))}
        <button onClick={() => setItems([...items, 'Nội dung mới'])} style={{ ...S.btnSecondary, fontSize: 12, marginTop: 4 }}>+ Thêm dòng</button>
      </div>
      <button onClick={() => onSave({ enabled, items })} style={S.btnPrimary}>Lưu</button>
    </div>
  )
}

function HeroEditor({ data, onSave }) {
  const [f, setF] = useState({ ...data })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  return (
    <div style={{ maxWidth: 600 }}>
      <SectionHeader title="Hero — Phần đầu trang chủ" />
      <div style={S.card}>
        <p style={S.sectionTitle}>Nội dung chữ</p>
        <Field label="Eyebrow (dòng nhỏ trên tiêu đề)"><input value={f.eyebrow || ''} onChange={e => set('eyebrow', e.target.value)} style={S.input} /></Field>
        <Field label="Tiêu đề chính (dùng \n để xuống dòng)"><textarea value={f.title || ''} onChange={e => set('title', e.target.value)} style={{ ...S.input, minHeight: 80, fontFamily: 'var(--font-body)' }} /></Field>
        <Field label="Mô tả phụ"><textarea value={f.subtitle || ''} onChange={e => set('subtitle', e.target.value)} style={{ ...S.input, minHeight: 60 }} /></Field>
        <div style={S.grid2}>
          <Field label="Nút chính"><input value={f.btnPrimary || ''} onChange={e => set('btnPrimary', e.target.value)} style={S.input} /></Field>
          <Field label="Nút phụ"><input value={f.btnSecondary || ''} onChange={e => set('btnSecondary', e.target.value)} style={S.input} /></Field>
        </div>
      </div>
      <div style={S.card}>
        <p style={S.sectionTitle}>Media (ảnh hoặc video bên phải)</p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {['default', 'image', 'video'].map(t => (
            <button key={t} onClick={() => set('mediaType', t)} style={{ ...S.sizeBtn, background: f.mediaType === t ? '#111' : '#f0f0f0', color: f.mediaType === t ? '#fff' : '#111' }}>
              {t === 'default' ? 'Mặc định (SVG)' : t === 'image' ? 'Ảnh' : 'Video'}
            </button>
          ))}
        </div>
        {f.mediaType === 'image' && <MediaPicker value={f.image} onSelect={v => set('image', v)} accept="image/*" label="Chọn ảnh hero" />}
        {f.mediaType === 'video' && <MediaPicker value={f.video} onSelect={v => set('video', v)} accept="video/*" label="Chọn video hero" />}
      </div>
      <button onClick={() => onSave(f)} style={S.btnPrimary}>Lưu Hero</button>
    </div>
  )
}

function MarqueeEditor({ data, onSave }) {
  const [f, setF] = useState({ ...data, row1: [...data.row1], row2: [...data.row2] })
  return (
    <div style={{ maxWidth: 600 }}>
      <SectionHeader title="Marquee — Dòng chữ chạy giữa trang" />
      <div style={S.card}>
        <label style={S.checkLabel}><input type="checkbox" checked={f.enabled} onChange={e => setF(p => ({ ...p, enabled: e.target.checked }))} /> Hiển thị marquee</label>
        <p style={{ ...S.sectionTitle, marginTop: 16 }}>Hàng 1 (chạy phải)</p>
        {f.row1.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input value={item} onChange={e => { const n = [...f.row1]; n[i] = e.target.value; setF(p => ({ ...p, row1: n })) }} style={{ ...S.input, marginBottom: 0, flex: 1 }} />
            <button onClick={() => setF(p => ({ ...p, row1: p.row1.filter((_, j) => j !== i) }))} style={{ ...S.btnDanger, padding: '8px 12px' }}><Icon name="x" size={14} stroke={2.25} /></button>
          </div>
        ))}
        <button onClick={() => setF(p => ({ ...p, row1: [...p.row1, 'Nội dung mới'] }))} style={{ ...S.btnSecondary, fontSize: 12, marginBottom: 16 }}>+ Thêm</button>
        <p style={S.sectionTitle}>Hàng 2 (chạy trái)</p>
        {f.row2.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input value={item} onChange={e => { const n = [...f.row2]; n[i] = e.target.value; setF(p => ({ ...p, row2: n })) }} style={{ ...S.input, marginBottom: 0, flex: 1 }} />
            <button onClick={() => setF(p => ({ ...p, row2: p.row2.filter((_, j) => j !== i) }))} style={{ ...S.btnDanger, padding: '8px 12px' }}><Icon name="x" size={14} stroke={2.25} /></button>
          </div>
        ))}
        <button onClick={() => setF(p => ({ ...p, row2: [...p.row2, 'Nội dung mới'] }))} style={{ ...S.btnSecondary, fontSize: 12 }}>+ Thêm</button>
      </div>
      <button onClick={() => onSave(f)} style={S.btnPrimary}>Lưu Marquee</button>
    </div>
  )
}

function BannerEditor({ data, onSave }) {
  const [f, setF] = useState({ ...data })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  return (
    <div style={{ maxWidth: 600 }}>
      <SectionHeader title="Banner — Thêm banner giữa trang" />
      <div style={S.card}>
        <label style={S.checkLabel}><input type="checkbox" checked={f.enabled} onChange={e => set('enabled', e.target.checked)} /> Hiển thị banner</label>
        <div style={{ marginTop: 16 }}>
          <Field label="Tiêu đề"><input value={f.title || ''} onChange={e => set('title', e.target.value)} style={S.input} /></Field>
          <Field label="Phụ đề"><input value={f.subtitle || ''} onChange={e => set('subtitle', e.target.value)} style={S.input} /></Field>
          <div style={S.grid2}>
            <Field label="Text nút"><input value={f.btnText || ''} onChange={e => set('btnText', e.target.value)} style={S.input} /></Field>
            <Field label="Link nút"><input value={f.btnLink || ''} onChange={e => set('btnLink', e.target.value)} style={S.input} /></Field>
          </div>
        </div>
        <p style={{ ...S.sectionTitle, marginTop: 8 }}>Media nền</p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {['none', 'image', 'video'].map(t => (
            <button key={t} onClick={() => set('mediaType', t)} style={{ ...S.sizeBtn, background: f.mediaType === t ? '#111' : '#f0f0f0', color: f.mediaType === t ? '#fff' : '#111' }}>
              {t === 'none' ? 'Không có' : t === 'image' ? 'Ảnh' : 'Video'}
            </button>
          ))}
        </div>
        {f.mediaType === 'image' && <MediaPicker value={f.image} onSelect={v => set('image', v)} accept="image/*" label="Chọn ảnh banner" />}
        {f.mediaType === 'video' && <MediaPicker value={f.video} onSelect={v => set('video', v)} accept="video/*" label="Chọn video banner" />}
      </div>
      <button onClick={() => onSave(f)} style={S.btnPrimary}>Lưu Banner</button>
    </div>
  )
}

function AboutEditor({ data, onSave }) {
  const [f, setF] = useState({ ...data, stats: [...data.stats] })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  return (
    <div style={{ maxWidth: 600 }}>
      <SectionHeader title="About — Giới thiệu thương hiệu" />
      <div style={S.card}>
        <Field label="Eyebrow"><input value={f.eyebrow || ''} onChange={e => set('eyebrow', e.target.value)} style={S.input} /></Field>
        <Field label="Tiêu đề (dùng \n để xuống dòng)"><input value={f.title || ''} onChange={e => set('title', e.target.value)} style={S.input} /></Field>
        <Field label="Mô tả"><textarea value={f.desc || ''} onChange={e => set('desc', e.target.value)} style={{ ...S.input, minHeight: 80 }} /></Field>
        <p style={{ ...S.sectionTitle, marginTop: 8 }}>Số liệu thống kê</p>
        {f.stats.map((stat, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input value={stat.num} placeholder="Số" onChange={e => { const n = [...f.stats]; n[i] = { ...n[i], num: e.target.value }; set('stats', n) }} style={{ ...S.input, marginBottom: 0, flex: 1 }} />
            <input value={stat.label} placeholder="Nhãn" onChange={e => { const n = [...f.stats]; n[i] = { ...n[i], label: e.target.value }; set('stats', n) }} style={{ ...S.input, marginBottom: 0, flex: 1 }} />
            <button onClick={() => set('stats', f.stats.filter((_, j) => j !== i))} style={{ ...S.btnDanger, padding: '8px 12px' }}><Icon name="x" size={14} stroke={2.25} /></button>
          </div>
        ))}
        <button onClick={() => set('stats', [...f.stats, { num: '', label: '' }])} style={{ ...S.btnSecondary, fontSize: 12 }}>+ Thêm số liệu</button>
      </div>
      <button onClick={() => onSave(f)} style={S.btnPrimary}>Lưu About</button>
    </div>
  )
}

function CountdownEditor({ data, onSave }) {
  const [f, setF] = useState({ ...data })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const dateVal = f.targetDate ? new Date(f.targetDate).toISOString().slice(0, 16) : ''
  return (
    <div style={{ maxWidth: 600 }}>
      <SectionHeader title="Countdown — Đếm ngược ra mắt" />
      <div style={S.card}>
        <label style={S.checkLabel}><input type="checkbox" checked={f.enabled} onChange={e => set('enabled', e.target.checked)} /> Hiển thị countdown</label>
        <div style={{ marginTop: 16 }}>
          <Field label="Tiêu đề (dùng \n để xuống dòng)"><textarea value={f.title || ''} onChange={e => set('title', e.target.value)} style={{ ...S.input, minHeight: 60 }} /></Field>
          <Field label="Mô tả"><textarea value={f.desc || ''} onChange={e => set('desc', e.target.value)} style={{ ...S.input, minHeight: 60 }} /></Field>
          <Field label="Ngày giờ kết thúc đếm ngược">
            <input type="datetime-local" value={dateVal} onChange={e => set('targetDate', new Date(e.target.value).toISOString())} style={S.input} />
          </Field>
        </div>
      </div>
      <button onClick={() => onSave(f)} style={S.btnPrimary}>Lưu Countdown</button>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: CỬA HÀNG
// ══════════════════════════════════════════════════════════════════════
function TabStores() {
  const [stores, setStores] = useState([])
  const [editing, setEditing] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { af('/stores').then(r => r.json()).then(d => Array.isArray(d) && setStores(d)) }, [])

  const save = async (store) => {
    const r = await af(`/stores/${store.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(store) })
    const d = await r.json()
    if (d.success) { setStores(ss => ss.map(s => s.id === d.store.id ? d.store : s)); setEditing(null); setMsg('✓ Đã lưu!'); setTimeout(() => setMsg(''), 2000) }
  }

  const add = async (data) => {
    const r = await af('/stores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    const d = await r.json()
    if (d.success) { setStores(ss => [...ss, d.store]); setShowAdd(false) }
  }

  const del = async (id) => {
    if (!confirm('Xoá cửa hàng này?')) return
    const r = await af(`/stores/${id}`, { method: 'DELETE' })
    const d = await r.json()
    if (d.success) setStores(ss => ss.filter(s => s.id !== id))
  }

  return (
    <div style={{ maxWidth: 700 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Cửa hàng</h2>
        <button onClick={() => setShowAdd(true)} style={S.btnPrimary}>+ Thêm cửa hàng</button>
      </div>
      <Msg msg={msg} />
      {stores.map(store => (
        <div key={store.id} style={{ ...S.card, marginBottom: 12 }}>
          {editing?.id === store.id ? (
            <StoreForm data={editing} onChange={setEditing} onSave={() => save(editing)} onCancel={() => setEditing(null)} />
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontWeight: 700, fontSize: 15, margin: '0 0 4px' }}>{store.name}</p>
                <p style={{ fontSize: 13, color: '#555', margin: '0 0 2px' }}>{store.addr}</p>
                <p style={{ fontSize: 12, color: '#888', margin: 0 }}>{store.hours}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setEditing({ ...store })} style={S.btnSecondary}>Sửa</button>
                <button onClick={() => del(store.id)} style={S.btnDanger}>Xoá</button>
              </div>
            </div>
          )}
        </div>
      ))}
      {showAdd && <Modal title="Thêm cửa hàng" onClose={() => setShowAdd(false)}><StoreForm data={{ name: '', addr: '', hours: '', mapUrl: '' }} onChange={() => {}} onSave={add} onCancel={() => setShowAdd(false)} isNew /></Modal>}
    </div>
  )
}

function StoreForm({ data, onChange, onSave, onCancel, isNew }) {
  const [f, setF] = useState({ ...data })
  const set = (k, v) => { const n = { ...f, [k]: v }; setF(n); onChange && onChange(n) }
  return (
    <>
      <Field label="Tên cửa hàng *"><input value={f.name} onChange={e => set('name', e.target.value)} style={S.input} /></Field>
      <Field label="Địa chỉ *"><input value={f.addr} onChange={e => set('addr', e.target.value)} style={S.input} /></Field>
      <Field label="Giờ mở cửa"><input value={f.hours} onChange={e => set('hours', e.target.value)} style={S.input} placeholder="VD: T2-CN: 10:00 - 22:00" /></Field>
      <Field label="Link Google Maps"><input value={f.mapUrl || ''} onChange={e => set('mapUrl', e.target.value)} style={S.input} placeholder="https://maps.google.com/..." /></Field>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={() => onSave(f)} style={S.btnPrimary}>{isNew ? 'Thêm cửa hàng' : 'Lưu'}</button>
        <button onClick={onCancel} style={S.btnSecondary}>Huỷ</button>
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: MÃ GIẢM GIÁ
// ══════════════════════════════════════════════════════════════════════
function TabDiscounts() {
  const [codes, setCodes] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { af('/discounts').then(r => r.json()).then(d => Array.isArray(d) && setCodes(d)) }, [])

  const del = async (code) => {
    if (!confirm(`Xoá mã ${code}?`)) return
    const r = await af(`/discounts/${code}`, { method: 'DELETE' })
    const d = await r.json()
    if (d.success) setCodes(cs => cs.filter(c => c.code !== code))
  }

  const add = async (data) => {
    const r = await af('/discounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    const d = await r.json()
    if (d.success) { setCodes(cs => [...cs, d]); setShowAdd(false); setMsg('✓ Đã thêm!'); setTimeout(() => setMsg(''), 2000) }
  }

  return (
    <div style={{ maxWidth: 700 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Mã giảm giá</h2>
        <button onClick={() => setShowAdd(true)} style={S.btnPrimary}>+ Thêm mã</button>
      </div>
      <Msg msg={msg} />
      <div style={{ ...S.card, padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ background: '#fafafa', borderBottom: '1px solid #f0f0f0' }}>
            {['Mã', 'Loại', 'Giá trị', 'Mô tả', ''].map(h => <th key={h} style={{ padding: '10px 16px', fontSize: 12, fontWeight: 700, textAlign: 'left', letterSpacing: '0.06em', textTransform: 'uppercase', color: '#888' }}>{h}</th>)}
          </tr></thead>
          <tbody>
            {codes.map(c => (
              <tr key={c.code} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '12px 16px', fontWeight: 700, fontFamily: 'var(--font-body)', fontSize: 14 }}>{c.code}</td>
                <td style={{ padding: '12px 16px', fontSize: 13 }}>{c.type === 'percent' ? 'Phần trăm' : c.type === 'freeship' ? 'Free ship' : 'Cố định'}</td>
                <td style={{ padding: '12px 16px', fontSize: 13 }}>{c.type === 'percent' ? `${c.value}%` : c.type === 'freeship' ? 'Miễn phí' : `${fmt(c.value)}₫`}</td>
                <td style={{ padding: '12px 16px', fontSize: 13, color: '#666' }}>{c.desc}</td>
                <td style={{ padding: '12px 16px' }}><button onClick={() => del(c.code)} style={{ ...S.btnDanger, padding: '4px 10px', fontSize: 12 }}>Xoá</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showAdd && <Modal title="Thêm mã giảm giá" onClose={() => setShowAdd(false)}><AddDiscountForm onAdd={add} onClose={() => setShowAdd(false)} /></Modal>}
    </div>
  )
}

function AddDiscountForm({ onAdd, onClose }) {
  const [f, setF] = useState({ code: '', type: 'percent', value: '', desc: '' })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  return (
    <>
      <Field label="Mã giảm giá *"><input value={f.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="VD: SUMMER20" style={{ ...S.input, fontFamily: 'var(--font-body)', fontWeight: 700 }} /></Field>
      <Field label="Loại">
        <select value={f.type} onChange={e => set('type', e.target.value)} style={S.input}>
          <option value="percent">Phần trăm (%)</option>
          <option value="fixed">Cố định (₫)</option>
          <option value="freeship">Free ship</option>
        </select>
      </Field>
      {f.type !== 'freeship' && <Field label={f.type === 'percent' ? 'Giá trị (%)' : 'Giá trị (₫)'}><input type="number" value={f.value} onChange={e => set('value', e.target.value)} style={S.input} /></Field>}
      <Field label="Mô tả"><input value={f.desc} onChange={e => set('desc', e.target.value)} style={S.input} /></Field>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={() => { if (!f.code) return alert('Nhập mã'); onAdd(f) }} style={S.btnPrimary}>Thêm mã</button>
        <button onClick={onClose} style={S.btnSecondary}>Huỷ</button>
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: DASHBOARD
// ══════════════════════════════════════════════════════════════════════
function TabDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('month')

  useEffect(() => {
    af('/stats').then(r => r.json()).then(d => {
      if (d.success) setStats(d)
      setLoading(false)
    })
  }, [])

  if (loading) return <div style={S.empty}><p>Đang tải thống kê...</p></div>
  if (!stats) return <div style={S.empty}><p>Không thể tải dữ liệu</p></div>

  const fmt = (n) => Number(n).toLocaleString('vi-VN')

  const STATUS_LABELS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã huỷ' }
  const STATUS_COLORS = { pending: '#f59e0b', confirmed: '#3b82f6', shipping: '#8b5cf6', delivered: '#10b981', cancelled: '#ef4444' }

  const revenue = period === 'today' ? stats.revenue.today : period === 'week' ? stats.revenue.week : stats.revenue.month
  const newUsers = period === 'today' ? stats.users.today : period === 'week' ? stats.users.week : stats.users.month

  // Tính max để vẽ bar chart
  const maxRevenue = Math.max(...(stats.revenue.byDay.map(d => d.total)), 1)

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Dashboard</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { key: 'today', label: 'Hôm nay' },
            { key: 'week', label: 'Tuần này' },
            { key: 'month', label: 'Tháng này' },
          ].map(p => (
            <button key={p.key} onClick={() => setPeriod(p.key)}
              style={{ ...S.sizeBtn, background: period === p.key ? '#111' : '#f0f0f0', color: period === p.key ? '#fff' : '#111' }}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Thẻ thống kê tổng quan */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div style={{ ...S.card, marginBottom: 0 }}>
          <p style={{ ...S.sectionTitle, marginBottom: 8 }}>Doanh thu</p>
          <p style={{ fontSize: 28, fontWeight: 900, margin: '0 0 4px', fontFamily: 'var(--font-body)' }}>{fmt(revenue)}₫</p>
          <p style={{ fontSize: 12, color: '#888', margin: 0 }}>
            {period === 'today' ? 'Hôm nay' : period === 'week' ? 'Tuần này' : 'Tháng này'}
          </p>
        </div>
        <div style={{ ...S.card, marginBottom: 0 }}>
          <p style={{ ...S.sectionTitle, marginBottom: 8 }}>Tổng đơn hàng</p>
          <p style={{ fontSize: 28, fontWeight: 900, margin: '0 0 4px' }}>{stats.orders.total}</p>
          <p style={{ fontSize: 12, color: '#888', margin: 0 }}>Tất cả thời gian</p>
        </div>
        <div style={{ ...S.card, marginBottom: 0 }}>
          <p style={{ ...S.sectionTitle, marginBottom: 8 }}>Khách hàng mới</p>
          <p style={{ fontSize: 28, fontWeight: 900, margin: '0 0 4px' }}>{newUsers}</p>
          <p style={{ fontSize: 12, color: '#888', margin: 0 }}>
            {period === 'today' ? 'Hôm nay' : period === 'week' ? 'Tuần này' : 'Tháng này'} · Tổng: {stats.users.total}
          </p>
        </div>
      </div>

      {/* Đơn hàng theo trạng thái */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div style={S.card}>
          <p style={S.sectionTitle}>Đơn hàng theo trạng thái</p>
          {Object.entries(STATUS_LABELS).map(([key, label]) => {
            const count = stats.orders.byStatus[key] || 0
            const total = stats.orders.total || 1
            const pct = Math.round(count / total * 100)
            return (
              <div key={key} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{label}</span>
                  <span style={{ fontWeight: 700 }}>{count} <span style={{ color: '#aaa', fontWeight: 400 }}>({pct}%)</span></span>
                </div>
                <div style={{ height: 6, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: STATUS_COLORS[key], borderRadius: 3, transition: 'width .5s' }} />
                </div>
              </div>
            )
          })}
        </div>

        {/* Biểu đồ doanh thu theo ngày trong tháng */}
        <div style={S.card}>
          <p style={S.sectionTitle}>Doanh thu theo ngày (tháng này)</p>
          {stats.revenue.byDay.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 120, color: '#ccc', fontSize: 13 }}>
              Chưa có doanh thu tháng này
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 120, paddingTop: 8 }}>
              {stats.revenue.byDay.map(d => {
                const height = Math.max(4, Math.round(d.total / maxRevenue * 100))
                return (
                  <div key={d._id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }} title={`Ngày ${d._id}: ${fmt(d.total)}₫ (${d.count} đơn)`}>
                    <div style={{ width: '100%', height: `${height}%`, background: '#111', borderRadius: '2px 2px 0 0', minHeight: 4, transition: 'height .3s' }} />
                    <span style={{ fontSize: 9, color: '#aaa' }}>{d._id}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Đơn hàng gần đây */}
      <div style={S.card}>
        <p style={S.sectionTitle}>Đơn hàng gần đây</p>
        <RecentOrders />
      </div>
    </div>
  )
}

function RecentOrders() {
  const [orders, setOrders] = useState([])
  const STATUS_LABELS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã huỷ' }
  const STATUS_COLORS = { pending: '#f59e0b', confirmed: '#3b82f6', shipping: '#8b5cf6', delivered: '#10b981', cancelled: '#ef4444' }

  useEffect(() => {
    af('/orders').then(r => r.json()).then(d => {
      if (Array.isArray(d)) setOrders(d.slice(0, 5))
    })
  }, [])

  if (orders.length === 0) return <p style={{ color: '#aaa', fontSize: 13, textAlign: 'center', padding: '1rem 0' }}>Chưa có đơn hàng nào</p>

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
      <thead>
        <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
          {['Mã đơn', 'Khách hàng', 'Tổng tiền', 'Trạng thái', 'Thời gian'].map(h => (
            <th key={h} style={{ padding: '8px 0', textAlign: 'left', fontWeight: 700, fontSize: 11, color: '#888', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {orders.map(o => (
          <tr key={o.orderNumber} style={{ borderBottom: '1px solid #f5f5f5' }}>
            <td style={{ padding: '10px 0', fontFamily: 'var(--font-body)', fontWeight: 700 }}>#{o.orderNumber}</td>
            <td style={{ padding: '10px 0' }}>{o.customer?.lastName} {o.customer?.firstName}</td>
            <td style={{ padding: '10px 0', fontWeight: 600 }}>{Number(o.total).toLocaleString('vi-VN')}₫</td>
            <td style={{ padding: '10px 0' }}>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: STATUS_COLORS[o.status] + '20', color: STATUS_COLORS[o.status] }}>
                {STATUS_LABELS[o.status]}
              </span>
            </td>
            <td style={{ padding: '10px 0', color: '#888', fontSize: 12 }}>
              {new Date(o.createdAt).toLocaleDateString('vi-VN')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
// TAB: DANH MỤC
// ══════════════════════════════════════════════════════════════════════
function TabCategories() {
  const [categories, setCategories] = useState([])
  const [newName, setNewName] = useState('')
  const [msg, setMsg] = useState('')

  const load = () => af('/categories').then(r => r.json()).then(d => Array.isArray(d) && setCategories(d))
  useEffect(() => { load() }, [])

  const add = async () => {
    if (!newName.trim()) return
    const r = await af('/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newName.trim() }) })
    const d = await r.json()
    if (d.success) { setCategories(cs => [...cs, d.category]); setNewName(''); setMsg('✓ Đã thêm!'); setTimeout(() => setMsg(''), 2000) }
    else setMsg('✗ ' + d.error)
  }

  const del = async (id, name) => {
    if (!confirm(`Xoá danh mục "${name}"?`)) return
    const r = await af(`/categories/${id}`, { method: 'DELETE' })
    const d = await r.json()
    if (d.success) { setCategories(cs => cs.filter(c => c._id !== id)); setMsg('✓ Đã xoá!'); setTimeout(() => setMsg(''), 2000) }
    else { const data = await r.json().catch(() => null); setMsg('✗ ' + (d.error || 'Không thể xoá')) }
  }

  return (
    <div style={{ maxWidth: 600 }}>
      <h2 style={{ margin: '0 0 24px', fontSize: 20, fontWeight: 800 }}>Danh mục sản phẩm</h2>
      <Msg msg={msg} />

      <div style={S.card}>
        <p style={S.sectionTitle}>Thêm danh mục mới</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={newName} onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && add()}
            placeholder="VD: Giày, Túi xách..." style={{ ...S.input, marginBottom: 0, flex: 1 }} />
          <button onClick={add} style={S.btnPrimary}>+ Thêm</button>
        </div>
      </div>

      <div style={{ ...S.card, padding: 0, overflow: 'hidden' }}>
        {categories.length === 0 && <p style={{ padding: 24, textAlign: 'center', color: '#aaa' }}>Chưa có danh mục nào</p>}
        {categories.map(c => (
          <div key={c._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</span>
            <button onClick={() => del(c._id, c.name)} style={{ ...S.btnDanger, padding: '4px 10px', fontSize: 12 }}>Xoá</button>
          </div>
        ))}
      </div>
    </div>
  )
}
// ══════════════════════════════════════════════════════════════════════
// TAB: ĐƠN HÀNG
// ══════════════════════════════════════════════════════════════════════
function TabOrders() {
  const [orders, setOrders] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(() => { af('/orders').then(r => r.json()).then(d => Array.isArray(d) && setOrders(d)) }, [])

  const updateStatus = async (orderNumber, status) => {
    const r = await af(`/orders/${orderNumber}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    const d = await r.json()
    if (d.success) { setOrders(os => os.map(o => o.orderNumber === orderNumber ? { ...o, status } : o)); setSelected(s => s?.orderNumber === orderNumber ? { ...s, status } : s) }
  }

  const deleteOrder = async (orderNumber) => {
    if (!confirm(`Xoá đơn hàng #${orderNumber}?`)) return
    const r = await af(`/orders/${orderNumber}`, { method: 'DELETE' })
    const d = await r.json()
    if (d.success) {
      setOrders(os => os.filter(o => o.orderNumber !== orderNumber))
      setSelected(null)
    }
  }

  return (
    <div style={S.tabLayout}>
      <div style={S.tabSidebar}>
        <p style={{ padding: '16px 16px 8px', fontWeight: 700, fontSize: 12, color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{orders.length} đơn hàng</p>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {orders.length === 0 && <p style={{ padding: '2rem 16px', color: '#aaa', fontSize: 13 }}>Chưa có đơn hàng</p>}
          {orders.map(o => (
            <div key={o.orderNumber} onClick={() => setSelected(o)} style={{ ...S.listRow, background: selected?.orderNumber === o.orderNumber ? '#f5f5f5' : '#fff', borderLeft: selected?.orderNumber === o.orderNumber ? '3px solid #111' : '3px solid transparent' }}>
              <div style={{ flex: 1 }}>
                <p style={{ ...S.listName, fontFamily: 'var(--font-body)' }}>#{o.orderNumber}</p>
                <p style={S.listMeta}>{o.customer?.name} · {fmt(o.total)}₫</p>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: STATUS_COLORS[o.status] + '20', color: STATUS_COLORS[o.status] }}>{STATUS_LABELS[o.status]}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={S.tabMain}>
        {!selected ? <div style={S.empty}><p style={S.emptyIcon}><Icon name="clipboard" size={44} stroke={1.25} /></p><p>Chọn đơn hàng để xem chi tiết</p></div> : (
          <div style={{ maxWidth: 600 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
              <div>
                <p style={{ fontWeight: 800, fontSize: 20, margin: '0 0 4px', fontFamily: 'var(--font-body)' }}>#{selected.orderNumber}</p>
                <p style={{ fontSize: 12, color: '#888', margin: 0 }}>{selected.createdAt ? new Date(selected.createdAt).toLocaleString('vi-VN') : ''}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                <div>
                  <p style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Trạng thái</p>
                  <select value={selected.status} onChange={e => updateStatus(selected.orderNumber, e.target.value)} style={{ ...S.input, marginBottom: 0, fontWeight: 700, color: STATUS_COLORS[selected.status] }}>
                    {ORDER_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
                <button onClick={() => deleteOrder(selected.orderNumber)} style={S.btnDanger}>
                  <Icon name="trash" size={14} /> Xoá đơn hàng
                </button>
              </div>
            </div>
            <div style={S.card}>
              <p style={S.sectionTitle}>Thông tin khách hàng</p>
              <p style={{ fontSize: 14, margin: '0 0 4px' }}>
                <b>{selected.customer?.lastName} {selected.customer?.firstName}</b>
              </p>
              <p style={{ fontSize: 13, color: '#555', margin: '0 0 2px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="mail" size={14} />{selected.customer?.email}</span>
              </p>
              <p style={{ fontSize: 13, color: '#555', margin: '0 0 2px' }}>
                 {selected.customer?.phone}
              </p>
              <p style={{ fontSize: 13, color: '#555', margin: '0 0 2px' }}>
                 {selected.customer?.address}{selected.customer?.city ? ', ' + selected.customer?.city : ''}
              </p>
            </div>
            <div style={S.card}>
              <p style={S.sectionTitle}>Sản phẩm</p>
              {selected.items?.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 2px' }}>{item.name}</p>
                    <p style={{ fontSize: 12, color: '#888', margin: 0 }}>Size: {item.size} · Màu: {item.colorName ? baseText('vi', item.colorName) : item.color}
                      {item.color && /^#/.test(item.color) && <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: item.color, border: '1px solid #ddd', margin: '0 4px 0 6px', verticalAlign: 'middle' }} />} · x{item.qty}</p>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, margin: 0 }}>{fmt(item.price * item.qty)}₫</p>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 8, borderTop: '2px solid #111' }}>
                <p style={{ fontWeight: 700, margin: 0 }}>Tổng cộng</p>
                <p style={{ fontWeight: 900, fontSize: 16, margin: 0 }}>{fmt(selected.total)}₫</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: CÀI ĐẶT
// ══════════════════════════════════════════════════════════════════════
function TabSettings() {
  const [f, setF] = useState(null)
  const [msg, setMsg] = useState('')

  useEffect(() => { af('/settings').then(r => r.json()).then(d => setF(d)) }, [])
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const setNested = (parent, k, v) => setF(p => ({ ...p, [parent]: { ...p[parent], [k]: v } }))

  const save = async () => {
    setMsg('')
    try {
      const r = await af('/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      const d = await r.json().catch(() => ({}))
      if (r.ok && d.success) { useSite.getState().update(d.settings || f); setMsg('✓ Đã lưu!'); setTimeout(() => setMsg(''), 2500) }
      else setMsg('✗ Lưu không được: ' + (d.error || `lỗi máy chủ (${r.status})`))
    } catch { setMsg('✗ Không kết nối được máy chủ, chưa lưu.') }
  }

  if (!f) return <div style={S.empty}><p>Đang tải...</p></div>

  return (
    <div style={{ maxWidth: 700 }}>
      <h2 style={{ margin: '0 0 24px', fontSize: 20, fontWeight: 800 }}>Cài đặt chung</h2>
      <Msg msg={msg} />

      <div style={S.card}>
        <p style={S.sectionTitle}>Thương hiệu</p>
        <div style={S.grid2}>
          <Field label="Tên thương hiệu"><input value={f.brandName || ''} onChange={e => set('brandName', e.target.value)} style={S.input} /></Field>
          <Field label="Slogan"><input value={f.slogan || ''} onChange={e => set('slogan', e.target.value)} style={S.input} /></Field>
          <Field label="Năm thành lập"><input value={f.estYear || ''} onChange={e => set('estYear', e.target.value)} style={S.input} /></Field>
          <Field label="Giá free ship (₫)"><input type="number" value={f.freeShipThreshold || ''} onChange={e => set('freeShipThreshold', Number(e.target.value))} style={S.input} /></Field>
          <Field label="Chữ cạnh logo trên menu"><input value={f.logoText ?? 'MIDDLE CHIVOUS'} onChange={e => set('logoText', e.target.value)} style={S.input} placeholder="Để trống nếu chỉ muốn hiện logo" /></Field>
        </div>
        <Field label="Ảnh logo (để trống thì dùng logo mặc định)"><MediaPicker value={f.logoImage} onSelect={v => set('logoImage', v)} accept="image/*" label="Chọn ảnh logo" /></Field>
        <Field label="Biểu tượng trên tab trình duyệt (favicon). Để trống thì dùng ảnh logo, nếu logo cũng trống thì dùng biểu tượng mặc định"><MediaPicker value={f.faviconImage} onSelect={v => set('faviconImage', v)} accept="image/*" label="Chọn biểu tượng tab" /></Field>
        <Field label="Mô tả footer"><textarea value={f.footerDesc || ''} onChange={e => set('footerDesc', e.target.value)} style={{ ...S.input, minHeight: 60 }} /></Field>
      </div>

      <div style={S.card}>
        <p style={S.sectionTitle}>Thanh toán (mã QR tự tạo theo số tiền đơn hàng)</p>
        <div style={S.grid2}>
          <Field label="Ngân hàng nhận tiền">
            <select value={f.payment?.bankBin || '970436'} onChange={e => { const b = BANKS.find(x => x[1] === e.target.value); setNested('payment', 'bankBin', e.target.value); setNested('payment', 'bankName', b ? b[0] : '') }} style={S.input}>
              {BANKS.map(([n, bin]) => <option key={bin} value={bin}>{n}</option>)}
            </select>
          </Field>
          <Field label="Số tài khoản"><input value={f.payment?.accountNo || ''} onChange={e => setNested('payment', 'accountNo', e.target.value.replace(/\D/g, ''))} style={S.input} inputMode="numeric" /></Field>
          <Field label="Tên chủ tài khoản (in hoa, không dấu)"><input value={f.payment?.accountName || ''} onChange={e => setNested('payment', 'accountName', e.target.value.toUpperCase())} style={S.input} /></Field>
        </div>
        <p style={{ fontSize: 12, color: '#888', margin: '4px 0 0' }}>Để trống thì dùng thông tin mặc định. Khách chọn chuyển khoản / QR sẽ thấy một mã QR đúng số tiền, nội dung là mã đơn.</p>
      </div>

      <div style={S.card}>
        <p style={S.sectionTitle}>Mạng xã hội</p>
        <div style={S.grid2}>
          <Field label="Instagram"><input value={f.social?.instagram || ''} onChange={e => setNested('social', 'instagram', e.target.value)} style={S.input} /></Field>
          <Field label="TikTok"><input value={f.social?.tiktok || ''} onChange={e => setNested('social', 'tiktok', e.target.value)} style={S.input} /></Field>
          <Field label="Facebook"><input value={f.social?.facebook || ''} onChange={e => setNested('social', 'facebook', e.target.value)} style={S.input} /></Field>
        </div>
      </div>

      <div style={S.card}>
        <p style={S.sectionTitle}>SEO</p>
        <Field label="Tiêu đề hiện trên tab trình duyệt (title)"><input value={f.seo?.title || ''} onChange={e => setNested('seo', 'title', e.target.value)} style={S.input} /></Field>
        <Field label="Mô tả (description)"><textarea value={f.seo?.description || ''} onChange={e => setNested('seo', 'description', e.target.value)} style={{ ...S.input, minHeight: 60 }} /></Field>
        <Field label="Từ khoá (keywords)"><input value={f.seo?.keywords || ''} onChange={e => setNested('seo', 'keywords', e.target.value)} style={S.input} /></Field>
      </div>

      <button onClick={save} style={S.btnPrimary}>Lưu cài đặt</button>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: VĂN BẢN & DỊCH — sửa mọi chữ trên website (VI + EN), không cần động vào mã nguồn
// ══════════════════════════════════════════════════════════════════════
const PH = (str) => (String(str).match(/\{[a-zA-Z]+\}/g) || []).sort().join(',')

function TabTexts() {
  const [settings, setSettings] = useState(null)
  const [texts, setTexts] = useState({ vi: {}, en: {} })
  const [dataKeys, setDataKeys] = useState([])
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [mode, setMode] = useState('all')
  const [limit, setLimit] = useState(50)
  const [msg, setMsg] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    const get = async (p) => { try { const r = await af(p); return await r.json() } catch { return null } }
    Promise.all(['/settings', '/products', '/stores', '/discounts', '/homepage'].map(get)).then(([st, prods, stores, discs, hp]) => {
      setSettings(st || {})
      setTexts({ vi: st?.texts?.vi || {}, en: st?.texts?.en || {} })
      const bag = new Set()
      const add = (v) => { if (typeof v === 'string' && v.trim() && v.length < 2000) bag.add(v) }
      ;(Array.isArray(prods) ? prods : []).forEach(p => { ['desc', 'material', 'care', 'badge', 'category'].forEach(k => add(p[k])); (p.colors || []).forEach(c => add(c.name)) })
      ;(Array.isArray(stores) ? stores : []).forEach(x => { add(x.name); add(x.addr); add(x.hours) })
      ;(Array.isArray(discs) ? discs : []).forEach(x => add(x.desc))
      if (hp) {
        const a = hp.about || {}; add(a.eyebrow); add(a.title); add(a.desc); (a.stats || []).forEach(x => { add(x.num); add(x.label) })
        ;[...(hp.marquee?.row1 || []), ...(hp.marquee?.row2 || [])].forEach(add)
        const b = hp.banner || {}; add(b.eyebrow); add(b.title); add(b.desc); add(b.btnText); add(hp.hero?.btnPrimary)
      }
      add(st?.footerDesc)
      setDataKeys([...bag])
    })
  }, [])

  const rows = useMemo(() => {
    const seen = new Set(); const out = []
    TEXT_GROUPS.forEach(g => g.entries.forEach(([k]) => { if (!seen.has(k)) { seen.add(k); out.push({ key: k, gid: g.id, gname: g.label }) } }))
    dataKeys.forEach(k => { if (!seen.has(k)) { seen.add(k); out.push({ key: k, gid: 'data', gname: 'Nội dung đã nhập (sản phẩm, cửa hàng, trang chủ...)' }) } })
    return out.map(r => ({ ...r, baseVi: baseText('vi', r.key) ?? r.key, baseEn: baseText('en', r.key) || '' }))
  }, [dataKeys])

  const groups = useMemo(() => {
    const m = new Map(); rows.forEach(r => m.set(r.gid, r.gname)); return [...m.entries()]
  }, [rows])

  const curVi = (r) => texts.vi[r.key] ?? r.baseVi
  const curEn = (r) => texts.en[r.key] ?? r.baseEn
  const edited = (r) => texts.vi[r.key] != null || texts.en[r.key] != null

  const shown = rows.filter(r => {
    if (group !== 'all' && r.gid !== group) return false
    if (mode === 'edited' && !edited(r)) return false
    if (mode === 'missing' && curEn(r)) return false
    if (q.trim()) { const n = q.trim().toLowerCase(); if (!(`${r.key} ${curVi(r)} ${curEn(r)}`.toLowerCase().includes(n))) return false }
    return true
  })

  const setVal = (lang, r, val) => {
    const base = lang === 'vi' ? r.baseVi : r.baseEn
    setTexts(prev => {
      const next = { ...prev, [lang]: { ...prev[lang] } }
      if (val === base || val === '') delete next[lang][r.key]; else next[lang][r.key] = val
      return next
    })
    setDirty(true)
  }
  const reset = (r) => { setTexts(prev => { const n = { vi: { ...prev.vi }, en: { ...prev.en } }; delete n.vi[r.key]; delete n.en[r.key]; return n }); setDirty(true) }

  const save = async () => {
    const res = await af('/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texts }) })
    const d = await res.json()
    if (d.success) {
      useSite.getState().update(d.settings || { ...settings, texts })
      setDirty(false); setMsg('✓ Đã lưu, website đã cập nhật'); setTimeout(() => setMsg(''), 2500)
    } else setMsg('Không lưu được, thử lại')
  }

  if (!settings) return <div style={S.empty}><p>Đang tải...</p></div>
  const editedCount = rows.filter(edited).length

  return (
    <div style={{ maxWidth: 980 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Văn bản & dịch</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#777' }}>Mỗi dòng là một đoạn chữ trên website. Sửa ô tiếng Việt hoặc English rồi bấm Lưu, website đổi ngay. {editedCount > 0 && `Đã sửa ${editedCount} mục.`}</p>
        </div>
        <button onClick={save} disabled={!dirty} style={{ ...S.btnPrimary, opacity: dirty ? 1 : 0.5 }}>Lưu thay đổi</button>
      </div>
      <Msg msg={msg} />

      <div style={{ ...S.card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <input value={q} onChange={e => { setQ(e.target.value); setLimit(50) }} placeholder="Tìm chữ cần sửa..." style={{ ...S.input, flex: '1 1 220px', minWidth: 0 }} />
        <select value={group} onChange={e => { setGroup(e.target.value); setLimit(50) }} style={{ ...S.input, width: 'auto', maxWidth: '100%' }}>
          <option value="all">Tất cả nhóm</option>
          {groups.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select value={mode} onChange={e => { setMode(e.target.value); setLimit(50) }} style={{ ...S.input, width: 'auto' }}>
          <option value="all">Tất cả</option>
          <option value="edited">Đã sửa</option>
          <option value="missing">Chưa có tiếng Anh</option>
        </select>
      </div>

      {shown.length === 0 && <div style={S.empty}><p>Không có mục nào khớp.</p></div>}
      {shown.slice(0, limit).map(r => {
        const vi = curVi(r), en = curEn(r)
        const warnVi = texts.vi[r.key] != null && PH(vi) !== PH(r.key)
        const warnEn = texts.en[r.key] != null && PH(en) !== PH(r.key)
        const multi = (r.key.length > 70 || /\n/.test(r.key))
        return (
          <div key={r.key} style={S.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: '#999', letterSpacing: '.04em' }}>{r.gname}{edited(r) && <b style={{ color: '#111', marginLeft: 8 }}>· ĐÃ SỬA</b>}</span>
              {edited(r) && <button onClick={() => reset(r)} style={{ ...S.btnSecondary, fontSize: 11, padding: '2px 10px' }}>Khôi phục</button>}
            </div>
            <div style={S.grid2}>
              <Field label="Tiếng Việt">
                <textarea value={vi} rows={multi ? 4 : 2} onChange={e => setVal('vi', r, e.target.value)} style={{ ...S.input, resize: 'vertical', minHeight: 44 }} />
                {warnVi && <small style={{ color: '#b3261e' }}>Giữ nguyên mã trong ngoặc nhọn, ví dụ {'{n}'}</small>}
              </Field>
              <Field label="English">
                <textarea value={en} rows={multi ? 4 : 2} placeholder="Chưa có bản tiếng Anh" onChange={e => setVal('en', r, e.target.value)} style={{ ...S.input, resize: 'vertical', minHeight: 44 }} />
                {warnEn && <small style={{ color: '#b3261e' }}>Giữ nguyên mã trong ngoặc nhọn, ví dụ {'{n}'}</small>}
              </Field>
            </div>
          </div>
        )
      })}
      {shown.length > limit && <button onClick={() => setLimit(l => l + 50)} style={{ ...S.btnSecondary, width: '100%' }}>Hiện thêm ({shown.length - limit} mục)</button>}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// TAB: THƯ VIỆN MEDIA
// ══════════════════════════════════════════════════════════════════════
function TabMedia() {
  const [media, setMedia] = useState([])
  const [filter, setFilter] = useState('all')

  const load = () => af('/media').then(r => r.json()).then(d => Array.isArray(d) && setMedia(d))
  useEffect(() => { load() }, [])

  const del = async (url) => {
    if (!confirm('Xoá file này?')) return
    const r = await af('/media', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) })
    const d = await r.json()
    if (d.success) load()
  }

  const filtered = media.filter(m => filter === 'all' || m.type === filter)

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Thư viện Media</h2>
        <UploadBtn label="+ Upload ảnh/video" accept="image/*,video/*" multiple onUploaded={() => load()} />
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['all', 'image', 'video'].map(t => (
          <button key={t} onClick={() => setFilter(t)} style={{ ...S.sizeBtn, background: filter === t ? '#111' : '#f0f0f0', color: filter === t ? '#fff' : '#111' }}>
            {t === 'all' ? `Tất cả (${media.length})` : t === 'image' ? `Ảnh (${media.filter(m => m.type === 'image').length})` : `Video (${media.filter(m => m.type === 'video').length})`}
          </button>
        ))}
      </div>
      {filtered.length === 0 && <div style={{ ...S.empty, height: 200 }}><p>Chưa có file nào. Upload ngay!</p></div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
        {filtered.map((m, i) => (
          <div key={i} style={{ border: '1px solid #f0f0f0', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
            {m.type === 'video'
              ? <div style={{ height: 100, background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 28 }}>▶</div>
              : <img src={abs(m.url)} style={{ width: '100%', height: 100, objectFit: 'cover', display: 'block' }} alt="" />
            }
            <div style={{ padding: '8px 10px' }}>
              <p style={{ fontSize: 11, color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: '0 0 6px' }}>{m.name}</p>
              <button onClick={() => del(m.url)} style={{ ...S.btnDanger, fontSize: 11, padding: '3px 8px', width: '100%' }}>Xoá</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// SHARED COMPONENTS
// ══════════════════════════════════════════════════════════════════════
function Field({ label, children }) {
  // Dùng div thay cho label: label bọc nút/cửa sổ con sẽ bắn thêm click vào nút đầu tiên (làm cửa sổ chọn ảnh mở lại, không đóng được)
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, fontWeight: 500, color: '#444', marginBottom: 4 }}><span>{label}</span>{children}</div>
}
function ColorPicker({ value = [], onChange }) {
  const toggle = (color) => {
    const exists = value.some(c => c.hex === color.hex)
    if (exists) onChange(value.filter(c => c.hex !== color.hex))
    else onChange([...value, color])
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
      {AVAILABLE_COLORS.map(c => {
        const active = value.some(v => v.hex === c.hex)
        return (
          <div key={c.hex} onClick={() => toggle(c)} style={{ cursor: 'pointer', textAlign: 'center' }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: c.hex === '#ffffff' ? '#f5f5f5' : c.hex,
              border: active ? '3px solid #111' : '2px solid #ddd',
              margin: '0 auto 4px'
            }} />
            <span style={{ fontSize: 11, color: active ? '#111' : '#999', fontWeight: active ? 700 : 400 }}>{c.name}</span>
          </div>
        )
      })}
    </div>
  )
}
function SectionHeader({ title }) {
  return <h3 style={{ fontWeight: 800, fontSize: 18, margin: '0 0 20px', letterSpacing: '-0.01em' }}>{title}</h3>
}

function Modal({ title, children, onClose }) {
  return (
    <div style={S.modalOverlay} onClick={onClose}>
      <div style={S.modalBox} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <p style={{ fontWeight: 800, fontSize: 18, margin: 0 }}>{title}</p>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#aaa', display: 'grid', placeItems: 'center', padding: 4 }}><Icon name="x" size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════════════════════════════
// ── Bộ icon thống nhất (nét 1.75, bo tròn) ─────────────────────────────
const ICONS = {
  dashboard: [['rect', 3, 3, 7, 9, 1.5], ['rect', 14, 3, 7, 5, 1.5], ['rect', 14, 12, 7, 9, 1.5], ['rect', 3, 16, 7, 5, 1.5]],
  box: [['path', 'M21 8l-9-5-9 5v8l9 5 9-5V8z'], ['path', 'M3 8l9 5 9-5'], ['path', 'M12 13v8']],
  layers: [['path', 'M12 3l9 5-9 5-9-5 9-5z'], ['path', 'M3 13l9 5 9-5']],
  percent: [['path', 'M19 5L5 19'], ['circle', 6.5, 6.5, 2.5], ['circle', 17.5, 17.5, 2.5]],
  clipboard: [['path', 'M9 4h6v3H9z'], ['path', 'M16 5h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2'], ['path', 'M9 12h6'], ['path', 'M9 16h4']],
  home: [['path', 'M3 11l9-8 9 8'], ['path', 'M5 10v10h14V10'], ['path', 'M10 20v-6h4v6']],
  store: [['path', 'M4 9l1.5-5h13L20 9'], ['path', 'M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9'], ['path', 'M5 12v8h14v-8'], ['path', 'M10 20v-4h4v4']],
  image: [['rect', 3, 4, 18, 16, 2], ['circle', 9, 10, 1.5], ['path', 'M21 16l-5-5-9 9']],
  film: [['rect', 3, 4, 18, 16, 2], ['path', 'M7 4v16'], ['path', 'M17 4v16'], ['path', 'M3 9h4'], ['path', 'M3 15h4'], ['path', 'M17 9h4'], ['path', 'M17 15h4']],
  banner: [['rect', 3, 5, 18, 10, 2], ['path', 'M8 19h8']],
  info: [['circle', 12, 12, 9], ['path', 'M12 11v5'], ['path', 'M12 8h.01']],
  sliders: [['path', 'M4 7h9'], ['path', 'M19 7h1'], ['circle', 16, 7, 2.5], ['path', 'M4 17h1'], ['path', 'M11 17h9'], ['circle', 8, 17, 2.5]],
  bell: [['path', 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z'], ['path', 'M10 21h4']],
  check: [['path', 'M5 12.5l4.5 4.5L19 7.5']],
  x: [['path', 'M6 6l12 12'], ['path', 'M18 6L6 18']],
  trash: [['path', 'M4 7h16'], ['path', 'M10 11v6'], ['path', 'M14 11v6'], ['path', 'M6 7l1 13h10l1-13'], ['path', 'M9 7V4h6v3']],
  mail: [['rect', 3, 5, 18, 14, 2], ['path', 'M3 7l9 6 9-6']],
  logout: [['path', 'M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4'], ['path', 'M16 8l4 4-4 4'], ['path', 'M20 12H9']],
  external: [['path', 'M14 4h6v6'], ['path', 'M20 4l-9 9'], ['path', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5']],
  plus: [['path', 'M12 5v14'], ['path', 'M5 12h14']],
  type: [['path', 'M5 6V4h14v2'], ['path', 'M12 4v16'], ['path', 'M9 20h6']],
}

function Icon({ name, size = 18, stroke = 1.75, style }) {
  const parts = ICONS[name] || []
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
      {parts.map((p, i) => p[0] === 'path' ? <path key={i} d={p[1]} />
        : p[0] === 'circle' ? <circle key={i} cx={p[1]} cy={p[2]} r={p[3]} />
        : <rect key={i} x={p[1]} y={p[2]} width={p[3]} height={p[4]} rx={p[5]} />)}
    </svg>
  )
}

// Thông báo kết quả (lưu thành công / lỗi) dùng chung cho mọi tab
function Msg({ msg }) {
  if (!msg) return null
  const bad = /^(✗|✕|Lỗi)/.test(msg)
  const text = msg.replace(/^[✓✗✕]\s*/, '')
  return (
    <div className="ad-msg" style={{ background: bad ? '#fef2f2' : '#f0fdf4', color: bad ? '#dc2626' : '#059669' }}>
      <Icon name={bad ? 'x' : 'check'} size={16} stroke={2.25} />{text}
    </div>
  )
}

const ADMIN_CSS = `
.ad-shell{display:grid;grid-template-columns:240px minmax(0,1fr);height:100vh;color:#14110d}
.ad-shell *{box-sizing:border-box}
.ad-side{background:#fff;border-right:1px solid #ececea;display:flex;flex-direction:column;padding:16px 12px;gap:10px;overflow-y:auto;min-height:0}
.ad-brand{display:flex;align-items:center;gap:10px;padding:4px 8px 14px}
.ad-logo{width:34px;height:34px;border-radius:9px;background:#14110d;color:#fff;display:grid;place-items:center;font-weight:900;font-size:16px}
.ad-brand b{display:block;font-size:14px;letter-spacing:.14em;font-weight:900;line-height:1.1}
.ad-brand small{font-size:10.5px;color:#8a857c;letter-spacing:.1em;text-transform:uppercase}
.ad-nav{flex:1;display:flex;flex-direction:column;gap:16px}
.ad-group{display:flex;flex-direction:column;gap:2px}
.ad-group-label{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#a29d93;font-weight:700;padding:0 10px 6px;margin:0}
.ad-item{width:100%;display:flex;align-items:center;gap:11px;padding:9px 10px;border:none;background:none;border-radius:9px;font-family:inherit;font-size:13px;font-weight:600;color:#57534c;cursor:pointer;text-align:left;transition:background .15s,color .15s}
.ad-item:hover{background:#f3f2ef;color:#14110d}
.ad-item.on{background:#14110d;color:#fff}
.ad-badge{margin-left:auto;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#f59e0b;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center}
.ad-item.on .ad-badge{background:#fff;color:#14110d}
.ad-foot{border-top:1px solid #ececea;padding-top:10px;display:flex;flex-direction:column;gap:2px}
.ad-main{display:flex;flex-direction:column;min-width:0;min-height:0;height:100vh}
.ad-top{height:64px;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 32px;background:#fff;border-bottom:1px solid #ececea}
.ad-top h1{font-size:18px;font-weight:800;margin:0;letter-spacing:-.01em;line-height:1.2}
.ad-top p{font-size:12px;color:#8a857c;margin:2px 0 0}
.ad-bell{position:relative;display:grid;place-items:center;width:38px;height:38px;border:1px solid #ececea;border-radius:10px;background:#fff;color:#14110d;cursor:pointer;transition:background .15s}
.ad-bell:hover{background:#f6f5f2}
.ad-dot{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;display:grid;place-items:center}
.ad-msg{display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:10px;margin-bottom:16px;font-weight:600;font-size:13px}
.ad-content [style*="margin: -32px"]{height:calc(100% + 64px) !important}
.ad-content h2{display:none}
.ad-content div:has(> h2){justify-content:flex-end !important}
.ad-shell input:focus,.ad-shell select:focus,.ad-shell textarea:focus{border-color:#14110d !important;box-shadow:0 0 0 3px rgba(20,17,13,.08)}
.ad-shell button{font-family:inherit}
.ad-shell button:focus-visible{outline:2px solid #14110d;outline-offset:2px}
.ad-shell ::-webkit-scrollbar{width:8px;height:8px}
.ad-shell ::-webkit-scrollbar-thumb{background:#d9d6cf;border-radius:8px}
@media(max-width:900px){
  .ad-shell{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  .ad-side{flex-direction:row;align-items:center;padding:8px 10px;border-right:none;border-bottom:1px solid #ececea;overflow-x:auto;overflow-y:hidden;gap:8px}
  .ad-brand{padding:0 6px 0 0}.ad-brand small,.ad-group-label{display:none}
  .ad-nav{flex-direction:row;gap:4px;flex:none}.ad-group{flex-direction:row}
  .ad-item{width:auto;white-space:nowrap}.ad-foot{border:none;padding:0;flex-direction:row}
  .ad-main{height:auto;min-height:0}.ad-top{padding:0 16px;height:56px}
  .ad-content{padding:16px !important}
  .ad-content [style*="padding: 32px"]{padding:16px !important}
  .ad-content [style*="grid-template-columns"]{grid-template-columns:minmax(0,1fr) !important}
  .ad-content [style*="margin: -32px"]{flex-direction:column;margin:-16px !important;height:auto !important}
  .ad-content [style*="width: 280px"],.ad-content [style*="width: 200px"]{width:100% !important;max-height:260px;border-right:none !important;border-bottom:1px solid #ececea}
  .ad-top{gap:8px}
}
`

const NAV = [
  { group: 'Tổng quan', items: [
    { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', hint: 'Doanh thu, đơn hàng và khách mới' },
  ] },
  { group: 'Bán hàng', items: [
    { key: 'products', label: 'Sản phẩm', icon: 'box', hint: 'Thêm, sửa giá, tồn kho và ảnh sản phẩm' },
    { key: 'categories', label: 'Danh mục', icon: 'layers', hint: 'Nhóm sản phẩm hiển thị ở cửa hàng' },
    { key: 'orders', label: 'Đơn hàng', icon: 'clipboard', hint: 'Xem đơn và cập nhật trạng thái' },
    { key: 'discounts', label: 'Mã giảm giá', icon: 'percent', hint: 'Tạo và quản lý mã khuyến mãi' },
  ] },
  { group: 'Nội dung', items: [
    { key: 'homepage', label: 'Trang chủ', icon: 'home', hint: 'Hero, banner, marquee và giới thiệu' },
    { key: 'texts', label: 'Văn bản & dịch', icon: 'type', hint: 'Sửa mọi chữ trên website, tiếng Việt và tiếng Anh' },
    { key: 'stores', label: 'Cửa hàng', icon: 'store', hint: 'Địa chỉ và giờ mở cửa' },
    { key: 'media', label: 'Media', icon: 'image', hint: 'Thư viện ảnh và video đã tải lên' },
  ] },
  { group: 'Hệ thống', items: [
    { key: 'settings', label: 'Cài đặt', icon: 'sliders', hint: 'Thông tin thương hiệu, freeship, SEO' },
  ] },
]
const TABS = NAV.flatMap(g => g.items)

export default function AdminPage() {
  const storage = useStorageStatus()
  const [tab, setTab] = useState('dashboard')
  const [adminToken, setAdminToken] = useState(() => {
    const authToken = localStorage.getItem('mf_token')
    if (authToken && localStorage.getItem('mf_role') === 'admin') return authToken
    return localStorage.getItem(TOKEN_KEY) || ''
  })

  // phiên hết hạn → hiện lại màn đăng nhập
  useEffect(() => {
    const onExpired = () => setAdminToken('')
    window.addEventListener('mf-admin-expired', onExpired)
    return () => window.removeEventListener('mf-admin-expired', onExpired)
  }, [])
  const [notifications, setNotifications] = useState([])
  const [showNotif, setShowNotif] = useState(false)
  const [unread, setUnread] = useState(0)
  const [pending, setPending] = useState(0)
  const navigate = useNavigate()

  // số đơn đang chờ xác nhận (hiện ở mục Đơn hàng), cập nhật mỗi khi đổi tab
  useEffect(() => {
    if (!adminToken) return
    af('/orders').then(r => r.json()).then(d => Array.isArray(d) && setPending(d.filter(o => o.status === 'pending').length)).catch(() => {})
  }, [adminToken, tab])

  useEffect(() => {
    if (!adminToken) return
    let ws
    try { ws = new WebSocket(`${WS_URL}/?token=${encodeURIComponent(adminToken)}`) } catch { return }
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        if (msg.event === 'new_order') {
          const notif = {
            id: Date.now(),
            text: `Đơn mới #${msg.data.orderNumber} — ${msg.data.customerName} — ${Number(msg.data.total).toLocaleString('vi-VN')}₫`,
            time: new Date().toLocaleTimeString('vi-VN'),
          }
          setNotifications(prev => [notif, ...prev].slice(0, 20))
          setUnread(prev => prev + 1)
        }
      } catch {}
    }
    ws.onerror = () => {}
    return () => ws.close()
  }, [adminToken])

  if (!adminToken) return <Login onLogin={(pw) => {
    localStorage.setItem(TOKEN_KEY, pw)
    setAdminToken(pw)
  }} />

  const current = TABS.find(t => t.key === tab) || TABS[0]
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem('mf_token')
    setAdminToken('')
    navigate('/account')
  }

  return (
    <div className="ad-shell" style={S.page}>
      <style>{ADMIN_CSS}</style>

      <aside className="ad-side">
        <div className="ad-brand">
          <span className="ad-logo">M</span>
          <div><b>MIDFINGER</b><small>Admin</small></div>
        </div>
        <nav className="ad-nav">
          {NAV.map(g => (
            <div key={g.group} className="ad-group">
              <p className="ad-group-label">{g.group}</p>
              {g.items.map(t => (
                <button key={t.key} className={`ad-item${tab === t.key ? ' on' : ''}`} onClick={() => setTab(t.key)}>
                  <Icon name={t.icon} size={18} />
                  <span>{t.label}</span>
                  {t.key === 'orders' && pending > 0 && <span className="ad-badge">{pending}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="ad-foot">
          <button className="ad-item" onClick={() => navigate('/')}><Icon name="external" size={18} /><span>Xem cửa hàng</span></button>
          <button className="ad-item" onClick={logout}><Icon name="logout" size={18} /><span>Đăng xuất</span></button>
        </div>
      </aside>

      <div className="ad-main">
        <header className="ad-top">
          <div>
            <h1>{current.label}</h1>
            <p>{current.hint}</p>
          </div>
          <div style={{ position: 'relative' }}>
            <button className="ad-bell" aria-label="Thông báo"
              onClick={() => { setShowNotif(v => !v); setUnread(0) }}>
              <Icon name="bell" size={18} />
              {unread > 0 && <span className="ad-dot">{unread}</span>}
            </button>

            {showNotif && (
              <div style={{ position: 'absolute', right: 0, top: 48, width: 340, background: '#fff', border: '1px solid #ececea', borderRadius: 12, boxShadow: '0 12px 36px rgba(20,17,13,0.14)', zIndex: 999, maxHeight: 400, overflowY: 'auto' }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0efec', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon name="bell" size={16} /> Thông báo
                </div>
                {notifications.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#aaa', fontSize: 13 }}>
                    Chưa có thông báo mới
                  </div>
                ) : notifications.map(n => (
                  <div key={n.id} style={{ padding: '12px 16px', borderBottom: '1px solid #f5f4f1' }}>
                    <div style={{ fontSize: 13 }}>{n.text}</div>
                    <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{n.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        {storage === 'disk' && (
          <div role="alert" style={{ background: '#fff3cd', borderBottom: '1px solid #e6cf7a', color: '#5c4400', padding: '10px 32px', fontSize: 13, lineHeight: 1.5 }}>
            <b>Cảnh báo:</b> {STORAGE_WARN}
          </div>
        )}
        <div className="ad-content" style={S.content}>
          {tab === 'dashboard' && <TabDashboard />}
          {tab === 'products' && <TabProducts />}
          {tab === 'categories' && <TabCategories />}
          {tab === 'homepage' && <TabHomepage />}
          {tab === 'stores' && <TabStores />}
          {tab === 'discounts' && <TabDiscounts />}
          {tab === 'orders' && <TabOrders />}
          {tab === 'media' && <TabMedia />}
          {tab === 'texts' && <TabTexts />}
          {tab === 'settings' && <TabSettings />}
        </div>
      </div>
    </div>
  )
}

// ── Styles ────────────────────────────────────────────────────────────
const S = {
  page: { height: '100vh', fontFamily: 'var(--font-body)', background: '#f6f5f2', overflow: 'hidden' },
  topNav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', height: 52, background: '#fff', borderBottom: '1px solid #efefef', flexShrink: 0, gap: 16, overflowX: 'auto' },
  tabBtn: { padding: '6px 12px', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' },
  content: { flex: 1, overflowY: 'auto', padding: 32 },

  tabLayout: { display: 'flex', height: '100%', margin: -32, overflow: 'hidden' },
  tabSidebar: { width: 280, borderRight: '1px solid #efefef', display: 'flex', flexDirection: 'column', background: '#fff', flexShrink: 0, overflowY: 'auto' },
  tabMain: { flex: 1, overflowY: 'auto', padding: 32 },

  card: { background: '#fff', border: '1px solid #ececea', borderRadius: 12, padding: 20, marginBottom: 16 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 8 },
  sectionTitle: { fontWeight: 700, fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#888', margin: '0 0 12px' },

  input: { padding: '9px 12px', border: '1px solid #e2e0db', borderRadius: 8, fontSize: 13, fontFamily: 'inherit', background: '#fff', outline: 'none', width: '100%', boxSizing: 'border-box', marginBottom: 8 },
  checkLabel: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer' },

  listRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', cursor: 'pointer', borderBottom: '1px solid #f5f5f5', transition: 'background 0.1s' },
  listThumb: { width: 40, height: 40, objectFit: 'cover', borderRadius: 4, flexShrink: 0 },
  listThumbEmpty: { width: 40, height: 40, background: '#f0f0f0', borderRadius: 4, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#aaa' },
  listName: { fontWeight: 600, fontSize: 13, margin: '0 0 2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  listMeta: { fontSize: 11, color: '#888', margin: 0 },

  sizeBtn: { padding: '5px 12px', border: '1px solid #ddd', borderRadius: 4, fontSize: 12, cursor: 'pointer', fontWeight: 600, transition: 'all 0.15s' },
  imgDel: { position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  imgAdd: { width: 80, height: 80, border: '2px dashed #ddd', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 11, color: '#aaa', fontWeight: 600, textAlign: 'center' },

  btnPrimary: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: '#111', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer', letterSpacing: '0.04em' },
  btnSecondary: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: '#f0f0f0', color: '#333', border: 'none', padding: '10px 16px', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  btnDanger: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: '#fff', color: '#ef4444', border: '1px solid #ef4444', padding: '8px 14px', borderRadius: 8, fontWeight: 600, fontSize: 12, cursor: 'pointer' },

  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(20,17,13,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modalBox: { background: '#fff', borderRadius: 16, padding: 32, width: 'min(480px, 94vw)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' },

  loginWrap: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafafa' },
  loginBox: { width: 360, padding: 40, background: '#fff', borderRadius: 12, border: '1px solid #efefef', textAlign: 'center' },
  loginLogo: { fontWeight: 900, fontSize: 24, letterSpacing: '0.14em', margin: '0 0 4px' },
  loginSub: { fontSize: 11, color: '#888', letterSpacing: '0.1em', margin: '0 0 28px' },

  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh', color: '#ccc', gap: 8 },
  emptyIcon: { margin: 0, lineHeight: 0 },
}
