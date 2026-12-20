import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { trackOrder } from '../utils/api'
import { fmt, ORDER_STATUS, PAYMENT_LABEL } from '../utils/format'
import { useT, useLocale } from '../i18n'
import PayQR from '../components/PayQR'
import { usePayment } from '../hooks/usePayment'
import { makeMemo } from '../utils/vietqr'

const FLOW = ['pending', 'confirmed', 'shipping', 'delivered']

export default function TrackOrder() {
  const t = useT()
  const locale = useLocale()
  const [params] = useSearchParams()
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '')
  const [email, setEmail] = useState(params.get('email') || '')
  const [order, setOrder] = useState(null)
  const pay = usePayment()
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const search = async (num = orderNumber, mail = email) => {
    if (!num.trim() || !mail.trim()) { setErr(t('Vui lòng nhập mã đơn và email.')); return }
    setLoading(true); setErr(''); setOrder(null)
    try {
      const r = await trackOrder(num.trim(), mail.trim())
      setOrder(r.data.order)
    } catch (e) {
      setErr(t(e.response?.data?.message || 'Không tra cứu được đơn hàng.'))
    } finally { setLoading(false) }
  }

  useEffect(() => { if (params.get('order') && params.get('email')) search(params.get('order'), params.get('email')) }, []) // eslint-disable-line

  const idx = order ? FLOW.indexOf(order.status) : -1

  return (
    <div className="policy-page">
      <p className="section-label">{t('Đơn hàng')}</p>
      <h1 className="section-title" style={{ marginBottom: '2rem' }}>{t('Tra cứu đơn hàng')}</h1>
      <div className="track-form">
        <input className="form-input" placeholder={t('Mã đơn (VD: MC-123456)')} value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} />
        <input className="form-input" type="email" placeholder={t('Email đặt hàng')} value={email} onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()} />
        <button className="btn-primary" onClick={() => search()} disabled={loading}>{loading ? t('Đang tìm…') : t('Tra cứu')}</button>
      </div>
      {err && <p style={{ color: '#c0392b', marginTop: '1rem', fontSize: 14 }}>{err}</p>}

      {order && (
        <div className="success-box" style={{ marginTop: '2rem', textAlign: 'left' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '.06em' }}>#{order.orderNumber}</h3>
          <p style={{ fontSize: 12, color: '#888', marginBottom: '1.25rem' }}>{new Date(order.createdAt).toLocaleString(locale)}</p>

          {order.status === 'cancelled' ? (
            <p style={{ color: '#c0392b', fontWeight: 500, marginBottom: '1rem' }}>{t('Đơn hàng đã bị huỷ.')}</p>
          ) : (
            <div className="track-steps">
              {FLOW.map((s, i) => (
                <div key={s} className={`track-step${i <= idx ? ' done' : ''}`}>
                  <span className="track-dot">{i <= idx ? '✓' : i + 1}</span>
                  <span>{t(ORDER_STATUS[s])}</span>
                </div>
              ))}
            </div>
          )}

          {order.items.map((it, i) => (
            <div key={i} className="order-summary-item">
              <span>{it.name} ×{it.qty} <small style={{ color: '#888' }}>({it.size}{it.colorName ? ` · ${t(it.colorName)}` : ''})</small></span>
              <span>{fmt(it.price * it.qty)}</span>
            </div>
          ))}
          <div className="order-summary-item"><span>{t('Thanh toán')}</span><span>{t(PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod)}</span></div>
          <div className="order-summary-item"><span>{t('Giao tới')}</span><span style={{ textAlign: 'right', maxWidth: 260 }}>{[order.customer.address, order.customer.city].filter(Boolean).join(', ')}</span></div>
          <div className="order-summary-item" style={{ fontFamily: 'var(--font-display)', fontWeight: 400, letterSpacing: '.04em', borderTop: '1px solid var(--border-md)', paddingTop: '.75rem' }}>
            <span>{t('Tổng cộng')}</span><span>{fmt(order.total)}</span>
          </div>
          {['transfer', 'momo', 'qr'].includes(order.paymentMethod) && order.status === 'pending' && (
            <PayQR pay={pay} amount={order.total} memo={makeMemo(`${order.customer?.lastName || ''} ${order.customer?.firstName || ''}`, order.orderNumber)} />
          )}
        </div>
      )}
    </div>
  )
}
