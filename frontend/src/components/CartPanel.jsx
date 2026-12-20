import { useNavigate } from 'react-router-dom'
import { useCartStore, cartSubtotal } from '../store/cartStore'
import ProductSVG from './ProductSVG'
import { fmt, imgUrl } from '../utils/format'
import { useT } from '../i18n'

export default function CartPanel({ open, onClose }) {
  const t = useT()
  const navigate = useNavigate()
  const { items, setQty, removeItem } = useCartStore()
  const sub = cartSubtotal(items)

  const go = (path) => { onClose(); navigate(path) }

  return (
    <>
      <div className={`overlay${open ? ' active' : ''}`} onClick={onClose} />
      <aside className={`cart-panel${open ? ' open' : ''}`} aria-hidden={!open}>
        <div className="cart-header">
          <span className="cart-title">{t('Giỏ hàng ({n})', { n: items.reduce((s, i) => s + i.qty, 0) })}</span>
          <button className="close-btn" onClick={onClose} aria-label={t('Đóng')}>✕</button>
        </div>

        <div className="cart-body" data-lenis-prevent>
          {items.length === 0 ? (
            <div className="cart-empty">
              {t('Giỏ hàng trống')}
              <div style={{ marginTop: '1.5rem' }}>
                <button className="btn-primary" onClick={() => go('/shop')}>{t('Mua sắm ngay')}</button>
              </div>
            </div>
          ) : items.map((item) => (
            <div key={item.key} className="cart-item">
              <div className="cart-item-img" onClick={() => go(`/product/${item.productId}`)} style={{ cursor: 'pointer' }}>
                {item.image
                  ? <img src={imgUrl(item.image)} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#fff' }} />
                  : <ProductSVG product={{ category: item.category, colors: [{ hex: item.colorHex }], name: item.name }} size="thumb" />}
              </div>
              <div>
                <div className="cart-item-name">{item.name}</div>
                <div className="cart-item-variant">Size {t(item.size)} · {t(item.colorName)}</div>
                <div className="cart-item-row">
                  <div className="cart-qty">
                    <button className="cart-qty-btn" onClick={() => setQty(item.key, item.qty - 1)}>−</button>
                    <div className="cart-qty-num">{item.qty}</div>
                    <button className="cart-qty-btn" onClick={() => setQty(item.key, item.qty + 1)}>+</button>
                  </div>
                  <span className="cart-item-price">{fmt(item.price * item.qty)}</span>
                  <button className="remove-item-btn" onClick={() => removeItem(item.key)} aria-label={t('Xoá')}>🗑</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {items.length > 0 && (
          <div className="cart-footer">
            <div className="cart-subtotal"><span>{t('Tổng')}</span><span>{fmt(sub)}</span></div>
            <div className="cart-subtotal"><span>{t('Chiết khấu')}</span><span>{t('Nhập mã khi thanh toán')}</span></div>
            <div className="cart-subtotal-total"><span>{t('Tổng tiền')}</span><span>{fmt(sub)}</span></div>
            <button className="checkout-btn" onClick={() => go('/checkout')}>{t('Thanh toán đơn hàng')}</button>
            <button className="continue-btn" onClick={() => go('/shop')}>{t('Tiếp tục mua sắm')}</button>
          </div>
        )}
      </aside>
    </>
  )
}
