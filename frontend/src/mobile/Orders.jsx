import { useEffect, useMemo, useRef, useState } from 'react'
import { api, jsonBody, abs, money, timeAgo, STATUS, NEXT, PAY } from './api'
import { Sheet, Pill } from './ui'

const FILTERS = [['pending', 'Chờ xác nhận'], ['all', 'Tất cả'], ['confirmed', 'Đã xác nhận'], ['shipping', 'Đang giao'], ['delivered', 'Đã giao'], ['cancelled', 'Đã huỷ']]
const fullName = (o) => `${o.customer?.lastName || ''} ${o.customer?.firstName || ''}`.trim() || 'Khách'
const addr = (o) => [o.customer?.address, o.customer?.city].filter(Boolean).join(', ')

export default function Orders({ orders, loading, error, reload, flash, toast }) {
  const [filter, setFilter] = useState('all')
  const picked = useRef(false)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [limit, setLimit] = useState(40)

  const counts = useMemo(() => {
    const c = { all: orders.length }
    orders.forEach((o) => { c[o.status] = (c[o.status] || 0) + 1 })
    return c
  }, [orders])

  // lần đầu có dữ liệu: nếu có đơn chờ xác nhận thì mở sẵn mục đó
  useEffect(() => {
    if (!picked.current && orders.length) { picked.current = true; if (counts.pending) setFilter('pending') }
  }, [orders, counts])

  const today = useMemo(() => {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0)
    const t = orders.filter((o) => new Date(o.createdAt) >= d0)
    return { n: t.length, revenue: t.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + (o.total || 0), 0) }
  }, [orders])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return orders.filter((o) => (filter === 'all' || o.status === filter) &&
      (!s || o.orderNumber.toLowerCase().includes(s) || fullName(o).toLowerCase().includes(s) || (o.customer?.phone || '').includes(s)))
  }, [orders, filter, q])

  const current = open && orders.find((o) => o.orderNumber === open)

  return (
    <div>
      <div className="ma-stats">
        <div><b>{today.n}</b><span>Đơn hôm nay</span></div>
        <div><b>{money(today.revenue)}</b><span>Doanh thu hôm nay</span></div>
        <button type="button" className={counts.pending ? 'hot' : ''} onClick={() => { setFilter('pending'); setLimit(40) }}><b>{counts.pending || 0}</b><span>Chờ xác nhận</span></button>
      </div>
      <div className="ma-search"><input type="search" placeholder="Tìm mã đơn, tên, số điện thoại" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm đơn hàng" /></div>
      <div className="ma-chips" role="tablist">
        {FILTERS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} className={`ma-chip${filter === k ? ' on' : ''}`} onClick={() => { setFilter(k); setLimit(40) }}>
            {l}<b>{counts[k] || 0}</b>
          </button>
        ))}
      </div>
      {error && <div className="ma-err">{error} <button type="button" onClick={() => reload(false)}>Thử lại</button></div>}
      {loading && !orders.length && <p className="ma-empty">Đang tải đơn hàng…</p>}
      {!loading && !error && !list.length && <p className="ma-empty">{orders.length ? 'Không có đơn nào khớp.' : 'Chưa có đơn hàng nào.'}</p>}
      <ul className="ma-list">
        {list.slice(0, limit).map((o) => (
          <li key={o.orderNumber}>
            <button type="button" className="ma-card" onClick={() => setOpen(o.orderNumber)}>
              <div className="ma-card-row">
                <span className="ma-code">#{o.orderNumber}</span>
                <Pill s={STATUS[o.status] || STATUS.pending} />
              </div>
              <div className="ma-card-row">
                <span className="ma-name">{fullName(o)}</span>
                <span className="ma-money">{money(o.total)}</span>
              </div>
              <div className="ma-card-row ma-sub">
                <span>{o.items?.reduce((s, i) => s + (i.qty || 0), 0) || 0} sản phẩm · {PAY[o.paymentMethod] || o.paymentMethod}</span>
                <span>{timeAgo(o.createdAt)}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
      {list.length > limit && <button type="button" className="ma-btn ghost" onClick={() => setLimit(limit + 40)}>Xem thêm ({list.length - limit})</button>}
      {current && <OrderSheet o={current} onClose={() => setOpen(null)} reload={reload} flash={flash} toast={toast} />}
    </div>
  )
}

function OrderSheet({ o, onClose, reload, flash, toast }) {
  const [busy, setBusy] = useState(false)
  const [askCancel, setAskCancel] = useState(false)
  const next = NEXT[o.status]
  const c = o.customer || {}

  const setStatus = async (status) => {
    setBusy(true)
    try {
      await api(`/orders/${encodeURIComponent(o.orderNumber)}/status`, jsonBody('PUT', { status }))
      await reload(true)
      flash(`Đơn #${o.orderNumber}: ${STATUS[status].label}`)
      setAskCancel(false)
    } catch (e) { toast(e.message, true) }
    setBusy(false)
  }
  const copy = (text, msg) => {
    try { navigator.clipboard.writeText(text).then(() => flash(msg), () => toast('Không sao chép được', true)) } catch { toast('Không sao chép được', true) }
  }

  return (
    <Sheet title={`Đơn #${o.orderNumber}`} onClose={onClose} footer={
      <div className="ma-actions">
        {next && <button type="button" className="ma-btn" disabled={busy} onClick={() => setStatus(next[0])}>{busy ? 'Đang lưu…' : next[1]}</button>}
        {o.status !== 'cancelled' && o.status !== 'delivered' && !askCancel && (
          <button type="button" className="ma-btn danger" disabled={busy} onClick={() => setAskCancel(true)}>Huỷ đơn</button>
        )}
        {askCancel && (
          <>
            <button type="button" className="ma-btn danger solid" disabled={busy} onClick={() => setStatus('cancelled')}>Chắc chắn huỷ đơn</button>
            <button type="button" className="ma-btn ghost" onClick={() => setAskCancel(false)}>Không huỷ</button>
          </>
        )}
        {o.status === 'cancelled' && <button type="button" className="ma-btn ghost" disabled={busy} onClick={() => setStatus('pending')}>Khôi phục đơn</button>}
      </div>
    }>
      <div className="ma-row-between"><Pill s={STATUS[o.status] || STATUS.pending} /><span className="ma-sub">{new Date(o.createdAt).toLocaleString('vi-VN')}</span></div>

      <h3 className="ma-h3">Khách hàng</h3>
      <p className="ma-strong">{`${c.lastName || ''} ${c.firstName || ''}`.trim() || 'Khách'}</p>
      <div className="ma-links">
        {c.phone && <a className="ma-btn ghost small" href={`tel:${c.phone}`}>Gọi {c.phone}</a>}
        {c.phone && <button type="button" className="ma-btn ghost small" onClick={() => copy(c.phone, 'Đã sao chép số điện thoại')}>Chép SĐT</button>}
      </div>
      {c.email && <p className="ma-sub">{c.email}</p>}
      {addr(o) && (
        <>
          <p className="ma-addr">{addr(o)}</p>
          <div className="ma-links">
            <button type="button" className="ma-btn ghost small" onClick={() => copy(`${`${c.lastName || ''} ${c.firstName || ''}`.trim()} - ${c.phone || ''} - ${addr(o)}`, 'Đã sao chép thông tin giao hàng')}>Chép địa chỉ giao</button>
            <a className="ma-btn ghost small" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr(o))}`}>Mở bản đồ</a>
          </div>
        </>
      )}

      <h3 className="ma-h3">Sản phẩm</h3>
      <ul className="ma-items">
        {(o.items || []).map((i, k) => (
          <li key={k}>
            {i.image ? <img src={abs(i.image)} alt="" /> : <div className="ma-noimg" />}
            <div>
              <p className="ma-strong">{i.name}</p>
              <p className="ma-sub">Size {i.size}{i.colorName ? ` · ${i.colorName}` : ''} · SL {i.qty}</p>
            </div>
            <span className="ma-money">{money((i.price || 0) * (i.qty || 0))}</span>
          </li>
        ))}
      </ul>

      <dl className="ma-sum">
        <div><dt>Tạm tính</dt><dd>{money(o.subtotal)}</dd></div>
        <div><dt>Phí giao hàng</dt><dd>{money(o.shippingFee)}</dd></div>
        {o.discount > 0 && <div><dt>Giảm giá{o.discountCode ? ` (${o.discountCode})` : ''}</dt><dd>−{money(o.discount)}</dd></div>}
        <div className="total"><dt>Tổng cộng</dt><dd>{money(o.total)}</dd></div>
      </dl>
      <p className="ma-sub">Thanh toán: {PAY[o.paymentMethod] || o.paymentMethod}</p>
      {o.paymentMethod === 'qr' && <p className="ma-note">Đơn chuyển khoản: kiểm tra tiền đã vào tài khoản (nội dung ghi tên khách) rồi hãy bấm Xác nhận.</p>}
    </Sheet>
  )
}
