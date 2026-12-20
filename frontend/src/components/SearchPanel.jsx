import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getProducts } from '../utils/api'
import STATIC_PRODUCTS from '../data/staticProducts'
import ProductSVG from './ProductSVG'
import { fmt, imgUrl } from '../utils/format'
import { useT } from '../i18n'

export default function SearchPanel({ open, onClose }) {
  const t = useT()
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 80)
    else { setQ(''); setResults([]) }
  }, [open])

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) { setResults([]); setLoading(false); return }
    setLoading(true)
    const timer = setTimeout(() => {
      getProducts({ q: term, limit: 8 })
        .then((res) => setResults(res.data.products))
        .catch(() => setResults(STATIC_PRODUCTS.filter((p) =>
          (p.name + p.category).toLowerCase().includes(term.toLowerCase())).slice(0, 8)))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [q])

  const openProduct = (id) => { onClose(); navigate(`/product/${id}`) }
  const submit = () => { if (q.trim()) { onClose(); navigate(`/shop?q=${encodeURIComponent(q.trim())}`) } }

  return (
    <>
      <div className={`overlay${open ? ' active' : ''}`} onClick={onClose} />
      <div className={`search-panel${open ? ' open' : ''}`}>
        <div className="search-bar">
          <input ref={inputRef} className="search-input" placeholder={t('TÌM KIẾM SẢN PHẨM…')}
            value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
          <button className="close-btn" onClick={onClose} aria-label={t('Đóng')}>✕</button>
        </div>
        <div className="search-results">
          {loading && <p className="search-hint">{t('Đang tìm…')}</p>}
          {!loading && q.trim().length >= 2 && results.length === 0 && (
            <p className="search-hint">{t('Không tìm thấy sản phẩm cho “{q}”.', { q })}</p>
          )}
          {results.map((p) => (
            <div key={p.id} className="search-item" onClick={() => openProduct(p.id)}>
              <div className="search-thumb">
                {p.images?.[0]
                  ? <img src={imgUrl(p.images[0])} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  : <ProductSVG product={p} size="thumb" />}
              </div>
              <div>
                <div className="search-name">{p.name}</div>
                <div className="search-price">{fmt(p.price)}</div>
              </div>
            </div>
          ))}
          {results.length > 0 && <button className="btn-secondary" style={{ margin: '1rem 0' }} onClick={submit}>{t('Xem tất cả kết quả →')}</button>}
        </div>
      </div>
    </>
  )
}
