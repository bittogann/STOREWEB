import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useWishlistStore } from '../store/wishlistStore'
import ProductSVG from './ProductSVG'
import { fmt, imgUrl } from '../utils/format'
import { useT } from '../i18n'

export default function ProductCard({ product, onToast }) {
  const t = useT()
  const navigate = useNavigate()
  const { ids, toggle } = useWishlistStore()
  const [colorIdx, setColorIdx] = useState(0)
  const wished = ids.includes(product.id)
  const soldOut = product.stock === 0
  const [first, second] = product.images || []

  return (
    <div className="product-card" onClick={() => navigate(`/product/${product.id}`)}>
      <div className="prod-img-wrap">
        {(soldOut || product.badge) && (
          <span className="prod-badge">{soldOut ? t('HẾT HÀNG') : t(product.badge)}</span>
        )}
        <button
          className={`prod-wish${wished ? ' on' : ''}`}
          aria-label={t('Yêu thích')}
          onClick={(e) => {
            e.stopPropagation()
            toggle(product.id)
            onToast?.(wished ? t('Đã bỏ yêu thích') : t('Đã lưu yêu thích!'))
          }}
        >{wished ? '♥' : '♡'}</button>

        <div className="prod-img-inner">
          {first ? (
            <>
              <img src={imgUrl(first)} alt={product.name} loading="lazy" className="prod-img prod-img-main" />
              {second && <img src={imgUrl(second)} alt="" loading="lazy" className="prod-img prod-img-hover" />}
            </>
          ) : (
            <ProductSVG product={product} colorIdx={colorIdx} />
          )}
        </div>
      </div>

      <div className="prod-info">
        <div className="prod-name">{product.name}</div>
        <div className="prod-price">
          {product.oldPrice ? <span className="old">{fmt(product.oldPrice)}</span> : null}
          <span className="current">{fmt(product.price)}</span>
        </div>
        {product.colors?.length > 1 && (
          <div className="prod-colors">
            {product.colors.map((c, i) => (
              <span key={i} className={`color-dot${i === colorIdx ? ' active' : ''}`}
                title={t(c.name)} style={{ background: c.hex }}
                onClick={(e) => { e.stopPropagation(); setColorIdx(i) }} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
