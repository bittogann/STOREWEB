import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { trackOrder } from '../utils/api'
import { fmt, ORDER_STATUS, PAYMENT_LABEL } from '../utils/format'
import { useT } from '../i18n'
import PayQR from '../components/PayQR'
import { usePayment } from '../hooks/usePayment'
import { makeMemo } from '../utils/vietqr'

// Chèn phần tử JSX (in đậm) vào câu đã dịch tại vị trí {key}
const withNode = (str, node) => { const [a, b = ''] = str.split('\u0000'); return <>{a}{node}{b}</> }

export default function OrderSuccess() {
  const t = useT()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const orderNumber = params.get('order')
  const email = params.get('email')
  const [order, setOrder] = useState(null)
  const pay = usePayment()

  useEffect(() => {
    if (orderNumber && email) trackOrder(orderNumber, email).then((r) => setOrder(r.data.order)).catch(() => {})
  }, [orderNumber, email])

  if (!orderNumber) return (
    <div className="empty-state" style={{ padding: '6rem 2rem' }}>
      <p>{t('Không có thông tin đơn hàng.')}</p>
      <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/shop')}>{t('Về cửa hàng')}</button>
    </div>
  )

  return (
    <div className="success-page">
      <div className="success-check">✓</div>
      <h1 className="section-title">{t('Đặt hàng thành công!')}</h1>
      <p style={{ color: '#666', margin: '1rem 0 .5rem' }}>{t('Mã đơn hàng của bạn')}</p>
      <div className="success-code">{orderNumber}</div>
      <p style={{ color: '#666', fontSize: 14, lineHeight: 1.8, maxWidth: 460, margin: '1rem auto 2rem' }}>
        {withNode(t('Hãy lưu lại mã đơn và email {email} để tra cứu trạng thái đơn hàng bất kỳ lúc nào.', { email: '\u0000' }), <strong>{email}</strong>)}{' '}
        {t('Chúng tôi sẽ liên hệ xác nhận đơn trong thời gian sớm nhất.')}
      </p>

      {order && (
        <div className="success-box">
          <div className="order-summary-item"><span>{t('Trạng thái')}</span><strong>{t(ORDER_STATUS[order.status])}</strong></div>
          <div className="order-summary-item"><span>{t('Thanh toán')}</span><strong>{t(PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod)}</strong></div>
          {order.items.map((it, i) => (
            <div key={i} className="order-summary-item">
              <span>{it.name} ×{it.qty} <small style={{ color: '#888' }}>({it.size}{it.colorName ? ` · ${t(it.colorName)}` : ''})</small></span>
              <span>{fmt(it.price * it.qty)}</span>
            </div>
          ))}
          <div className="order-summary-item"><span>{t('Vận chuyển')}</span><span>{order.shippingFee ? fmt(order.shippingFee) : t('Miễn phí')}</span></div>
          {order.discount > 0 && <div className="order-summary-item" style={{ color: '#2a7a2a' }}><span>{t('Giảm giá ({code})', { code: order.discountCode })}</span><span>−{fmt(order.discount)}</span></div>}
          <div className="order-summary-item" style={{ fontFamily: 'var(--font-display)', fontWeight: 400, letterSpacing: '.04em', borderTop: '1px solid var(--border-md)', paddingTop: '.75rem', marginTop: '.5rem' }}>
            <span>{t('Tổng cộng')}</span><span>{fmt(order.total)}</span>
          </div>
          {['transfer', 'momo', 'qr'].includes(order.paymentMethod) && (
            <p style={{ fontSize: 12, color: '#888', marginTop: '1rem' }}>
              {withNode(t('Vui lòng chuyển khoản đúng số tiền, nội dung ghi mã đơn {code}.', { code: '\u0000' }), <strong>{order.orderNumber}</strong>)}
            </p>
          )}
          {['transfer', 'momo', 'qr'].includes(order.paymentMethod) && (
            <PayQR pay={pay} amount={order.total} memo={makeMemo(`${order.customer?.lastName || ''} ${order.customer?.firstName || ''}`, order.orderNumber)} />
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
        <button className="btn-primary" onClick={() => navigate('/shop')}>{t('Tiếp tục mua sắm')}</button>
        <button className="btn-secondary" onClick={() => navigate(`/track?order=${orderNumber}&email=${encodeURIComponent(email || '')}`)}>{t('Theo dõi đơn hàng')}</button>
      </div>
    </div>
  )
}
