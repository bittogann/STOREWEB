import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { getProducts, getCategories } from '../utils/api'
import { useT } from '../i18n'
import STATIC_PRODUCTS, { STATIC_CATEGORIES } from '../data/staticProducts'

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const PRICE_RANGES = [
  { id: 'all', label: 'Tất cả', min: 0, max: Infinity },
  { id: 'u400', label: 'Dưới 400.000₫', min: 0, max: 399999 },
  { id: '400-800', label: '400.000₫ – 800.000₫', min: 400000, max: 800000 },
  { id: 'o800', label: 'Trên 800.000₫', min: 800001, max: Infinity },
]
const SORTS = [
  { id: 'newest', label: 'Mới nhất' },
  { id: 'price-asc', label: 'Giá tăng dần' },
  { id: 'price-desc', label: 'Giá giảm dần' },
]

export default function Shop({ onToast }) {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || 'all'
  const q = params.get('q') || ''
  const saleOnly = params.get('sale') === '1'

  const [all, setAll] = useState([])
  const [categories, setCategories] = useState(STATIC_CATEGORIES)
  const [loading, setLoading] = useState(true)
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [price, setPrice] = useState('all')
  const [sort, setSort] = useState('newest')
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    setLoading(true)
    getProducts({ limit: 200 })
      .then((r) => setAll(r.data.products))
      .catch(() => setAll(STATIC_PRODUCTS))
      .finally(() => setLoading(false))
    getCategories().then((r) => r.data.length && setCategories(r.data)).catch(() => {})
  }, [])

  const setParam = (k, v) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v); else next.delete(k)
    setParams(next, { replace: true })
  }

  const colorOptions = useMemo(() => {
    const m = new Map()
    all.forEach((p) => p.colors?.forEach((c) => m.set(c.name, c.hex)))
    return [...m.entries()]
  }, [all])

  const list = useMemo(() => {
    const range = PRICE_RANGES.find((r) => r.id === price)
    let out = all.filter((p) =>
      (category === 'all' || p.category?.toLowerCase() === category.toLowerCase()) &&
      (!q || (p.name + ' ' + p.category).toLowerCase().includes(q.toLowerCase())) &&
      (!saleOnly || p.isSale || p.oldPrice) &&
      (!size || p.sizes?.includes(size)) &&
      (!color || p.colors?.some((c) => c.name === color)) &&
      p.price >= range.min && p.price <= range.max)
    if (sort === 'price-asc') out = [...out].sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') out = [...out].sort((a, b) => b.price - a.price)
    else out = [...out].sort((a, b) => b.id - a.id)
    return out
  }, [all, category, q, saleOnly, size, color, price, sort])

  const reset = () => { setSize(''); setColor(''); setPrice('all'); setParams({}, { replace: true }) }
  const activeCount = [size, color, price !== 'all', q, saleOnly].filter(Boolean).length

  return (
    <div className="shop-page">
      <div className="shop-head">
        <p className="section-label">{saleOnly ? t('Outlet') : t('Mua sắm')}</p>
        <h1 className="section-title">{saleOnly ? t('Giảm giá / Outlet') : category === 'all' ? t('Tất cả sản phẩm') : t(category)}</h1>
        {q && <p style={{ marginTop: 8, color: 'var(--gray)', fontSize: 14 }}>{t('Kết quả cho “{q}”', { q })}</p>}
      </div>

      <div className="shop-cats">
        {['all', ...categories].map((c) => (
          <button key={c} className={`shop-cat${category === c && !saleOnly ? ' active' : ''}`}
            onClick={() => { const n = new URLSearchParams(params); n.delete('sale'); c === 'all' ? n.delete('category') : n.set('category', c); setParams(n, { replace: true }) }}>
            {c === 'all' ? t('Tất cả') : t(c)}
          </button>
        ))}
        <button className={`shop-cat${saleOnly ? ' active' : ''}`} onClick={() => setParam('sale', saleOnly ? '' : '1')}>{t('Outlet')}</button>
      </div>

      <div className="shop-toolbar">
        <button className="btn-secondary filter-toggle" onClick={() => setFiltersOpen((v) => !v)}>
          {activeCount ? t('Bộ lọc ({n})', { n: activeCount }) : t('Bộ lọc')}
        </button>
        <span className="shop-count">{list.length === 1 ? t('1 sản phẩm') : t('{n} sản phẩm', { n: list.length })}</span>
        <select className="form-input shop-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{t(s.label)}</option>)}
        </select>
      </div>

      <div className="shop-layout">
        <aside className={`shop-filters${filtersOpen ? ' open' : ''}`}>
          <div className="filter-group">
            <h4>{t('Size')}</h4>
            <div className="filter-chips">
              {SIZES.map((s) => (
                <button key={s} className={`chip${size === s ? ' active' : ''}`} onClick={() => setSize(size === s ? '' : s)}>{s}</button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>{t('Màu sắc')}</h4>
            <div className="filter-chips">
              {colorOptions.map(([name, hex]) => (
                <button key={name} title={t(name)} className={`chip chip-color${color === name ? ' active' : ''}`}
                  onClick={() => setColor(color === name ? '' : name)}>
                  <span style={{ background: hex }} />{t(name)}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <h4>{t('Khoảng giá')}</h4>
            {PRICE_RANGES.map((r) => (
              <label key={r.id} className="filter-radio">
                <input type="radio" name="price" checked={price === r.id} onChange={() => setPrice(r.id)} /> {t(r.label)}
              </label>
            ))}
          </div>
          {activeCount > 0 && <button className="btn-secondary" style={{ width: '100%' }} onClick={reset}>{t('Xoá bộ lọc')}</button>}
        </aside>

        <div className="shop-results">
          {loading ? (
            <p className="empty-state">{t('Đang tải sản phẩm…')}</p>
          ) : list.length === 0 ? (
            <div className="empty-state">
              <p>{t('Không tìm thấy sản phẩm phù hợp.')}</p>
              <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={reset}>{t('Xoá bộ lọc')}</button>
            </div>
          ) : (
            <div className="products-grid">
              {list.map((p) => <ProductCard key={p.id} product={p} onToast={onToast} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
