import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useWishlistStore } from '../store/wishlistStore'
import { getProducts } from '../utils/api'
import STATIC_PRODUCTS from '../data/staticProducts'
import { useT } from '../i18n'

export default function Wishlist({ onToast }) {
  const t = useT()
  const navigate = useNavigate()
  const { ids } = useWishlistStore()
  const [all, setAll] = useState(null)

  useEffect(() => {
    getProducts({ limit: 200 }).then((r) => setAll(r.data.products)).catch(() => setAll(STATIC_PRODUCTS))
  }, [])

  const list = (all || []).filter((p) => ids.includes(p.id))

  return (
    <div className="shop-page">
      <div className="shop-head">
        <p className="section-label">{t('Danh sách yêu thích')}</p>
        <h1 className="section-title">{t('Yêu thích ({n})', { n: ids.length })}</h1>
      </div>
      {all === null ? <p className="empty-state">{t('Đang tải…')}</p>
        : list.length === 0 ? (
          <div className="empty-state">
            <p>{t('Bạn chưa lưu sản phẩm nào.')}</p>
            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/shop')}>{t('Khám phá sản phẩm')}</button>
          </div>
        ) : (
          <div className="products-grid">
            {list.map((p) => <ProductCard key={p.id} product={p} onToast={onToast} />)}
          </div>
        )}
    </div>
  )
}
