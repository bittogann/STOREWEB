import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { getMyOrders, apiUpdateMe } from '../utils/api'
import { fmt, ORDER_STATUS } from '../utils/format'
import { useT, useLocale } from '../i18n'

function AuthForm({ onToast }) {
  const t = useT()
  const { login, register } = useAuthStore()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ email: '', password: '', firstName: '', lastName: '', phone: '' })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (mode === 'login') await login(f.email, f.password)
      else await register(f)
      onToast?.(mode === 'login' ? t('Đăng nhập thành công!') : t('Tạo tài khoản thành công!'))
    } catch (err) {
      onToast?.(t(err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại.'))
    } finally { setBusy(false) }
  }

  return (
    <div className="auth-box">
      <div className="auth-tabs">
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>{t('Đăng nhập')}</button>
        <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>{t('Đăng ký')}</button>
      </div>
      <form onSubmit={submit}>
        {mode === 'register' && (
          <div className="form-grid" style={{ marginBottom: '1rem' }}>
            <div className="form-group"><label>{t('Họ')}</label><input className="form-input" value={f.lastName} onChange={(e) => set('lastName', e.target.value)} /></div>
            <div className="form-group"><label>{t('Tên *')}</label><input className="form-input" required value={f.firstName} onChange={(e) => set('firstName', e.target.value)} /></div>
          </div>
        )}
        <div className="form-group" style={{ marginBottom: '1rem' }}><label>Email</label>
          <input className="form-input" type="email" required value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        {mode === 'register' && (
          <div className="form-group" style={{ marginBottom: '1rem' }}><label>{t('Số điện thoại')}</label>
            <input className="form-input" type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
        )}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}><label>{t('Mật khẩu')}</label>
          <input className="form-input" type="password" required minLength={6} value={f.password} onChange={(e) => set('password', e.target.value)} /></div>
        <button className="btn-primary" style={{ width: '100%', padding: 15 }} disabled={busy}>
          {busy ? t('Đang xử lý…') : mode === 'login' ? t('Đăng nhập') : t('Tạo tài khoản')}
        </button>
      </form>
    </div>
  )
}

function Orders() {
  const t = useT()
  const locale = useLocale()
  const [orders, setOrders] = useState(null)
  const [open, setOpen] = useState(null)
  useEffect(() => { getMyOrders().then((r) => setOrders(r.data.orders)).catch(() => setOrders([])) }, [])
  if (orders === null) return <p className="empty-state">{t('Đang tải…')}</p>
  if (!orders.length) return <p className="empty-state">{t('Bạn chưa có đơn hàng nào.')}</p>
  return orders.map((o) => (
    <div key={o.orderNumber} className="acc-order">
      <div className="acc-order-head" onClick={() => setOpen(open === o.orderNumber ? null : o.orderNumber)}>
        <div>
          <strong>#{o.orderNumber}</strong>
          <div style={{ fontSize: 12, color: '#888' }}>{new Date(o.createdAt).toLocaleDateString(locale)}</div>
        </div>
        <span className={`order-status status-${o.status}`}>{t(ORDER_STATUS[o.status])}</span>
        <strong>{fmt(o.total)}</strong>
      </div>
      {open === o.orderNumber && (
        <div className="acc-order-body">
          {o.items.map((it, i) => (
            <div key={i} className="order-summary-item">
              <span>{it.name} ×{it.qty} <small style={{ color: '#888' }}>({it.size}{it.colorName ? ` · ${t(it.colorName)}` : ''})</small></span>
              <span>{fmt(it.price * it.qty)}</span>
            </div>
          ))}
          <div className="order-summary-item"><span>{t('Giao tới')}</span><span style={{ textAlign: 'right' }}>{[o.customer.address, o.customer.city].filter(Boolean).join(', ')}</span></div>
        </div>
      )}
    </div>
  ))
}

function Profile({ onToast }) {
  const t = useT()
  const { user, setUser } = useAuthStore()
  const [f, setF] = useState({ firstName: user.firstName, lastName: user.lastName, phone: user.phone, password: '' })
  const save = async () => {
    try {
      const body = { firstName: f.firstName, lastName: f.lastName, phone: f.phone }
      if (f.password) body.password = f.password
      const r = await apiUpdateMe(body)
      setUser(r.data.user); setF((p) => ({ ...p, password: '' }))
      onToast?.(t('Đã lưu thông tin!'))
    } catch (e) { onToast?.(t(e.response?.data?.message || 'Không lưu được.')) }
  }
  return (
    <div style={{ maxWidth: 460 }}>
      <div className="form-group" style={{ marginBottom: '1rem' }}><label>Email</label><input className="form-input" value={user.email} disabled /></div>
      <div className="form-grid" style={{ marginBottom: '1rem' }}>
        <div className="form-group"><label>{t('Họ')}</label><input className="form-input" value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} /></div>
        <div className="form-group"><label>{t('Tên')}</label><input className="form-input" value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} /></div>
      </div>
      <div className="form-group" style={{ marginBottom: '1rem' }}><label>{t('Số điện thoại')}</label><input className="form-input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div className="form-group" style={{ marginBottom: '1.5rem' }}><label>{t('Đổi mật khẩu (bỏ trống nếu không đổi)')}</label><input className="form-input" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
      <button className="btn-primary" onClick={save}>{t('Lưu thay đổi')}</button>
    </div>
  )
}

function Addresses({ onToast }) {
  const t = useT()
  const { user, setUser } = useAuthStore()
  const [list, setList] = useState(user.addresses || [])
  const [draft, setDraft] = useState({ fullName: '', phone: '', address: '' })

  const persist = async (next) => {
    try {
      const r = await apiUpdateMe({ addresses: next })
      setUser(r.data.user); setList(r.data.user.addresses)
    } catch { onToast?.(t('Không lưu được địa chỉ.')) }
  }
  const add = () => {
    if (!draft.address.trim()) { onToast?.(t('Nhập địa chỉ.')); return }
    persist([...list, { ...draft, isDefault: list.length === 0 }])
    setDraft({ fullName: '', phone: '', address: '' })
  }
  return (
    <div style={{ maxWidth: 560 }}>
      {list.length === 0 && <p className="empty-state" style={{ padding: '1rem 0' }}>{t('Chưa có địa chỉ nào.')}</p>}
      {list.map((a, i) => (
        <div key={a._id || i} className="acc-order" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ fontSize: 14, lineHeight: 1.7 }}>
            <strong>{a.fullName || t('Địa chỉ')}</strong> {a.isDefault && <small style={{ color: '#2a7a2a' }}>· {t('Mặc định')}</small>}<br />
            {a.phone && <>{a.phone}<br /></>}{[a.address, a.city].filter(Boolean).join(', ')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {!a.isDefault && <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 11 }} onClick={() => persist(list.map((x, j) => ({ ...x, isDefault: j === i })))}>{t('Đặt mặc định')}</button>}
            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 11 }} onClick={() => persist(list.filter((_, j) => j !== i))}>{t('Xoá')}</button>
          </div>
        </div>
      ))}
      <h4 style={{ fontFamily: 'var(--font-display)', textTransform: 'uppercase', margin: '1.5rem 0 .75rem' }}>{t('Thêm địa chỉ')}</h4>
      <div className="form-grid" style={{ marginBottom: '1rem' }}>
        <input className="form-input" placeholder={t('Người nhận')} value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} />
        <input className="form-input" placeholder={t('Số điện thoại')} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
      </div>
      <input className="form-input" placeholder={t('Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố')} style={{ marginBottom: '1rem' }} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
      <button className="btn-primary" onClick={add}>{t('Thêm địa chỉ')}</button>
    </div>
  )
}

export default function AccountPage({ onToast }) {
  const t = useT()
  const navigate = useNavigate()
  const { token, user, logout, fetchMe } = useAuthStore()
  const [tab, setTab] = useState('orders')

  useEffect(() => { if (token && !user) fetchMe() }, [token]) // eslint-disable-line

  if (!token) return <div className="account-page"><AuthForm onToast={onToast} /></div>
  if (!user) return <p className="empty-state" style={{ padding: '6rem 2rem' }}>{t('Đang tải…')}</p>

  return (
    <div className="account-page">
      <div className="account-head">
        <div>
          <p className="section-label">{t('Tài khoản')}</p>
          <h1 className="section-title">{user.lastName} {user.firstName}</h1>
          <p style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
            <span className={`tier tier-${user.tier === 'VIP' ? 'vip' : 'member'}`}>{user.tier === 'VIP' ? t('VIP') : t('Thành viên')}</span>
            &nbsp; {t('Tổng chi tiêu:')} <strong>{fmt(user.totalSpent || 0)}</strong>
            {user.tier !== 'VIP' && <> · {t('còn {amount} để lên VIP', { amount: fmt(Math.max(0, 5000000 - (user.totalSpent || 0))) })}</>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {user.role === 'admin' && <button className="btn-secondary" onClick={() => navigate('/admin')}>{t('Trang quản trị')}</button>}
          <button className="btn-secondary" onClick={() => { logout(); onToast?.(t('Đã đăng xuất')) }}>{t('Đăng xuất')}</button>
        </div>
      </div>

      <div className="auth-tabs" style={{ maxWidth: 480, marginBottom: '2rem' }}>
        {[['orders', 'Đơn hàng'], ['profile', 'Hồ sơ'], ['addresses', 'Địa chỉ']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t(l)}</button>
        ))}
      </div>
      {tab === 'orders' && <Orders />}
      {tab === 'profile' && <Profile onToast={onToast} />}
      {tab === 'addresses' && <Addresses onToast={onToast} />}
    </div>
  )
}
