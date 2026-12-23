// src/pages/Checkout.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { useEffect } from 'react'
import { placeOrder, validateDiscount } from '../utils/api'
import { fmt } from '../utils/format'
import { useT, getLocale } from '../i18n'
import PayQR from '../components/PayQR'
import { usePayment } from '../hooks/usePayment'
import { makeMemo } from '../utils/vietqr'

const SHIPPING_OPTIONS = [
  { id: 'standard', label: 'Giao hàng tiêu chuẩn', sub: '2–3 ngày làm việc', fee: 30000, freeOver: 500000 },
  { id: 'express', label: 'Giao hàng nhanh', sub: '1 ngày làm việc', fee: 50000, freeOver: null },
  { id: 'danang', label: 'Nội thành Đà Nẵng', sub: 'Giao trong ngày — chỉ áp dụng nội thành Đà Nẵng', fee: 0, freeOver: null },
]

const PAYMENT_OPTIONS = [
  { id: 'cod', label: 'Thanh toán khi nhận hàng (COD)' },
  { id: 'qr', label: 'Chuyển khoản / Quét mã QR' },
]

export default function Checkout({ onToast }) {
  const t = useT()
  const navigate = useNavigate()
  const { items, clearCart } = useCartStore()
  const sub = items.reduce((s, i) => s + i.price * i.qty, 0)

  const [step, setStep] = useState(1)
  const [form, setForm] = useState({ lastName: '', firstName: '', email: '', phone: '', addr: '' })
  const [errors, setErrors] = useState({})
  const [shipping, setShipping] = useState('standard')
  const [payment, setPayment] = useState('cod')
  const [discountCode, setDiscountCode] = useState('')
  const [discountInfo, setDiscountInfo] = useState(null)
  const [placing, setPlacing] = useState(false)
  const pay = usePayment()

  const shippingOpt = SHIPPING_OPTIONS.find((o) => o.id === shipping)
  const shippingFee = shippingOpt.freeOver && sub >= shippingOpt.freeOver ? 0 : shippingOpt.fee
  const discountAmt = !discountInfo ? 0
    : discountInfo.type === 'percent' ? Math.round(sub * discountInfo.value / 100)
    : discountInfo.type === 'fixed' ? Math.min(sub, discountInfo.value)
    : shippingFee  // freeship
  const total = Math.max(0, sub + shippingFee - discountAmt)

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // Tự điền thông tin nếu đã đăng nhập
  const { user } = useAuthStore()
  useEffect(() => {
    if (!user) return
    const a = user.addresses?.find((x) => x.isDefault) || user.addresses?.[0]
    setForm((f) => ({
      ...f,
      lastName: f.lastName || user.lastName || '', firstName: f.firstName || user.firstName || '',
      email: f.email || user.email || '', phone: f.phone || user.phone || a?.phone || '',
      addr: f.addr || [a?.address, a?.city].filter(Boolean).join(', '),
    }))
  }, [user])

  const validate = () => {
    const REQUIRED = ['lastName', 'firstName', 'addr']
    const e = {}
    REQUIRED.forEach((k) => { if (!form[k].trim()) e[k] = true })
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = true
    if (!/^(\+84|0)\d{9,10}$/.test(form.phone.replace(/[\s.]/g, ''))) e.phone = true
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const goStep = (s) => {
    if (s === 2 && !validate()) { onToast?.(t('Vui lòng điền đầy đủ thông tin!')); return }
    setStep(s)
    window.scrollTo(0, 0)
  }

  const applyDiscount = async () => {
    if (!discountCode.trim()) return
    try {
      const res = await validateDiscount({ code: discountCode, subtotal: sub, shippingFee })
      setDiscountInfo(res.data)
      onToast?.(t('✓ {desc} — Tiết kiệm {amount}', { desc: t(res.data.desc), amount: fmt(res.data.saved) }))
    } catch (e) {
      setDiscountInfo(null)
      onToast?.(t(e.response?.data?.message || 'Mã không hợp lệ.'))
    }
  }

  const handleOrder = async () => {
    setPlacing(true)
    try {
      const res = await placeOrder({
        customer: {
          firstName: form.firstName, lastName: form.lastName,
          email: form.email, phone: form.phone,
          address: form.addr.trim(), city: '',
        },
        items: items.map((i) => ({ productId: i.productId, size: i.size, colorHex: i.colorHex, qty: i.qty })),
        shippingMethod: shipping,
        discountCode: discountCode.trim() || null,
        paymentMethod: payment,
        lang: getLocale() === 'en-GB' ? 'en' : 'vi', // ngôn ngữ email gửi khách
      })
      clearCart()
      navigate(`/order-success?order=${res.data.order.orderNumber}&email=${encodeURIComponent(form.email)}`)
    } catch (err) {
      const msg = err.response?.data?.message
      onToast?.(t(msg || 'Có lỗi xảy ra. Vui lòng thử lại!'))
    } finally {
      setPlacing(false)
    }
  }

  if (!items.length) return (
    <div style={{ padding: '6rem', textAlign: 'center' }}>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: 24, textTransform: 'uppercase', marginBottom: '1.5rem' }}>{t('Giỏ hàng trống')}</p>
      <button className="btn-primary" onClick={() => navigate('/shop')}>{t('Mua sắm ngay')}</button>
    </div>
  )

  // ── Order summary (shown on all steps) ────────────────────────────────
  const Summary = () => (
    <div className="checkout-summary">
      <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 16, textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '1.5rem' }}>
        {items.length === 1 ? t('Đơn hàng (1 sản phẩm)') : t('Đơn hàng ({n} sản phẩm)', { n: items.length })}
      </h3>
      {items.map((item) => (
        <div key={item.key} className="order-summary-item">
          <div>
            <div className="order-summary-name">{item.name} ×{item.qty}</div>
            <div className="order-summary-variant">{t('Size: {size} · {color}', { size: item.size, color: t(item.colorName) })}</div>
          </div>
          <div>{fmt(item.price * item.qty)}</div>
        </div>
      ))}

      <div style={{ borderTop: '1px solid var(--border-md)', paddingTop: '1rem', marginTop: '1rem' }}>
        <div className="order-summary-item"><span>{t('Tạm tính')}</span><span>{fmt(sub)}</span></div>
        <div className="order-summary-item">
          <span>{t('Vận chuyển')}</span>
          <span>{shippingFee === 0 ? t('🎉 Miễn phí') : fmt(shippingFee)}</span>
        </div>
        {discountAmt > 0 && (
          <div className="order-summary-item" style={{ color: '#2a7a2a' }}>
            <span>{t('Giảm giá ({code})', { code: discountCode })}</span>
            <span>−{fmt(discountAmt)}</span>
          </div>
        )}
        <div className="order-summary-item" style={{ fontWeight: 400, fontSize: 16, fontFamily: 'var(--font-display)', borderTop: '1px solid var(--border-md)', paddingTop: '.75rem', marginTop: '.5rem' }}>
          <span>{t('Tổng cộng')}</span>
          <span>{fmt(total)}</span>
        </div>
      </div>

      {step >= 2 && (
        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="form-input"
              placeholder={t('Mã giảm giá')}
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
              style={{ flex: 1 }}
              onKeyDown={(e) => e.key === 'Enter' && applyDiscount()}
            />
            <button className="btn-primary" style={{ padding: '11px 16px', fontSize: 11 }} onClick={applyDiscount}>
              {t('Áp dụng')}
            </button>
          </div>
          {discountInfo && (
            <p style={{ fontSize: 12, color: '#2a7a2a', marginTop: 6 }}>✓ {t(discountInfo.desc)}</p>
          )}
          <p style={{ fontSize: 11, color: 'var(--gray)', marginTop: 8 }}>
            {t('Thử: {codes}', { codes: 'MIDFINGER10 · FREESHIP · NEWKID20' })}
          </p>
        </div>
      )}
    </div>
  )

  return (
    <div className="checkout-page">
      {/* Steps */}
      <div className="checkout-steps">
        {['Thông tin', 'Vận chuyển', 'Thanh toán'].map((label, i) => (
          <span key={label} className={`step-dot${step === i + 1 ? ' active' : step > i + 1 ? ' done' : ''}`}>
            {i + 1}. {t(label)}
          </span>
        ))}
      </div>

      <div className="checkout-layout">
        <div className="checkout-form">

          {/* ── STEP 1: Info ── */}
          {step === 1 && (
            <>
              <h2 className="checkout-section-title">{t('Thông tin giao hàng')}</h2>
              <div className="form-grid" style={{ marginBottom: '1rem' }}>
                {[
                  { id: 'lastName', label: 'Họ', ph: 'Nguyễn' },
                  { id: 'firstName', label: 'Tên', ph: 'Văn A' },
                ].map(({ id, label, ph }) => (
                  <div key={id} className="form-group">
                    <label>{t(label)}</label>
                    <input className={`form-input${errors[id] ? ' error' : ''}`}
                      placeholder={t(ph)} value={form[id]} onChange={(e) => setF(id, e.target.value)} />
                  </div>
                ))}
              </div>
              {[
                { id: 'email', label: 'Email', ph: 'email@example.com', type: 'email' },
                { id: 'phone', label: 'Số điện thoại', ph: '0901 234 567', type: 'tel' },
                { id: 'addr', label: 'Địa chỉ', ph: 'Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố' },
              ].map(({ id, label, ph, type }) => (
                <div key={id} className="form-group" style={{ marginBottom: '1rem' }}>
                  <label>{t(label)}</label>
                  <input className={`form-input${errors[id] ? ' error' : ''}`}
                    type={type || 'text'} placeholder={t(ph)}
                    value={form[id]} onChange={(e) => setF(id, e.target.value)} />
                </div>
              ))}
              
              <button className="btn-primary" style={{ width: '100%', padding: 16, marginTop: '1rem' }}
                onClick={() => goStep(2)}>
                {t('Tiếp theo: Vận chuyển →')}
              </button>
            </>
          )}

          {/* ── STEP 2: Shipping ── */}
          {step === 2 && (
            <>
              <h2 className="checkout-section-title">{t('Phương thức vận chuyển')}</h2>
              {SHIPPING_OPTIONS.map((opt) => {
                const free = opt.freeOver && sub >= opt.freeOver
                return (
                  <div key={opt.id}
                    className={`payment-option${shipping === opt.id ? ' active' : ''}`}
                    onClick={() => setShipping(opt.id)}>
                    <input type="radio" checked={shipping === opt.id} readOnly style={{ marginRight: 12 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>{t(opt.label)}</div>
                      <div style={{ fontSize: 12, color: 'var(--gray)' }}>{t(opt.sub)}</div>
                    </div>
                    <div style={{ fontWeight: 500, color: free ? '#2a7a2a' : undefined }}>
                      {free ? t('🎉 Miễn phí') : fmt(opt.fee)}
                    </div>
                  </div>
                )
              })}
              {sub < 500000 && (
                <p style={{ fontSize: 12, color: 'var(--gray)', marginBottom: '1.5rem' }}>
                  {t('Mua thêm {amount} để được miễn phí vận chuyển tiêu chuẩn.', { amount: fmt(500000 - sub) })}
                </p>
              )}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>{t('← Quay lại')}</button>
                <button className="btn-primary" style={{ flex: 2 }} onClick={() => goStep(3)}>{t('Tiếp theo: Thanh toán →')}</button>
              </div>
            </>
          )}

          {/* ── STEP 3: Payment ── */}
          {step === 3 && (
            <>
              <h2 className="checkout-section-title">{t('Phương thức thanh toán')}</h2>
              {PAYMENT_OPTIONS.map((opt) => (
                <div key={opt.id}
                  className={`payment-option${payment === opt.id ? ' active' : ''}`}
                  onClick={() => setPayment(opt.id)}>
                  <input type="radio" checked={payment === opt.id} readOnly style={{ marginRight: 12 }} />
                  <span style={{ fontWeight: 500 }}>{t(opt.label)}</span>
                </div>
              ))}
              {payment === 'qr' && <PayQR pay={pay} amount={total} memo={makeMemo(`${form.lastName} ${form.firstName}`)} />}
              {payment !== 'cod' && (
                <p style={{ fontSize: 12, color: '#888', marginTop: '.75rem', lineHeight: 1.7 }}>
                  {t('Mã QR đã có sẵn đúng số tiền cần chuyển. Sau khi đặt hàng, mã sẽ được cập nhật với nội dung là mã đơn của bạn.')}
                </p>
              )}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setStep(2)}>{t('← Quay lại')}</button>
                <button className="btn-primary" style={{ flex: 2 }} onClick={handleOrder} disabled={placing}>
                  {placing ? t('Đang đặt hàng...') : t('Đặt hàng ngay')}
                </button>
              </div>
            </>
          )}
        </div>

        {Summary()}
      </div>
    </div>
  )
}
