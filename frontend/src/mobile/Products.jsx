import { useMemo, useState } from 'react'
import { api, jsonBody, abs, money } from './api'
import { Sheet, Field, digits, fmtNum } from './ui'
import { PhotoPicker, SIZE_OPTIONS } from './AddProduct'
import { baseText } from '../i18n'

const vi = (s) => { try { return baseText('vi', s) || s } catch { return s } }

export default function Products({ products, loading, error, reload, flash, toast, categories, useAsTemplate }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const counts = useMemo(() => ({
    all: products.length,
    low: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
    out: products.filter((p) => p.stock <= 0).length,
  }), [products])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return products.filter((p) => (!s || p.name.toLowerCase().includes(s)) &&
      (filter === 'all' || (filter === 'low' ? p.stock > 0 && p.stock <= 5 : p.stock <= 0)))
  }, [products, q, filter])
  const current = open != null && products.find((p) => p.id === open)

  return (
    <div>
      <div className="ma-search"><input type="search" placeholder="Tìm sản phẩm" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm sản phẩm" /></div>
      <div className="ma-chips" role="tablist">
        {[['all', 'Tất cả'], ['low', 'Sắp hết'], ['out', 'Hết hàng']].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} className={`ma-chip${filter === k ? ' on' : ''}`} onClick={() => setFilter(k)}>{l}<b>{counts[k]}</b></button>
        ))}
      </div>
      {error && <div className="ma-err">{error} <button type="button" onClick={() => reload(false)}>Thử lại</button></div>}
      {loading && !products.length && <p className="ma-empty">Đang tải sản phẩm…</p>}
      {!loading && !error && !list.length && <p className="ma-empty">Không có sản phẩm nào.</p>}
      <ul className="ma-list">
        {list.map((p) => (
          <li key={p.id}>
            <button type="button" className="ma-card prod" onClick={() => setOpen(p.id)}>
              {p.images?.[0] ? <img src={abs(p.images[0])} alt="" /> : <div className="ma-noimg" />}
              <div className="ma-prod-info">
                <p className="ma-strong">{p.name}</p>
                <p className="ma-sub">{vi(p.category)} · {money(p.price)}{p.oldPrice ? ` (gốc ${money(p.oldPrice)})` : ''}</p>
                <p className={`ma-stock${p.stock <= 0 ? ' out' : p.stock <= 5 ? ' low' : ''}`}>{p.stock <= 0 ? 'Hết hàng' : p.stock <= 5 ? `Sắp hết: còn ${p.stock}` : `Còn ${p.stock}`}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>
      {current && <EditSheet p={current} useAsTemplate={useAsTemplate} categories={categories} onClose={() => setOpen(null)} reload={reload} flash={flash} toast={toast} />}
    </div>
  )
}

function EditSheet({ p, useAsTemplate, categories, onClose, reload, flash, toast }) {
  const [name, setName] = useState(p.name || '')
  const [price, setPrice] = useState(String(p.price || ''))
  const [oldPrice, setOldPrice] = useState(p.oldPrice ? String(p.oldPrice) : '')
  const [stock, setStock] = useState(String(p.stock ?? 0))
  const [category, setCategory] = useState(p.category)
  const [soldOut, setSoldOut] = useState(p.soldOutSizes || [])
  const [newFiles, setNewFiles] = useState([])
  const [busy, setBusy] = useState('')
  const [askDel, setAskDel] = useState(false)
  const sizes = p.sizes?.length ? p.sizes : SIZE_OPTIONS.slice(1, 4)

  const save = async () => {
    if (busy) return
    if (!name.trim()) { toast('Nhập tên sản phẩm', true); return }
    if (!Number(price)) { toast('Nhập giá bán', true); return }
    if (oldPrice && Number(oldPrice) <= Number(price)) { toast('Giá gốc phải lớn hơn giá bán', true); return }
    setBusy('Đang lưu…')
    try {
      await api(`/products/${p.id}`, jsonBody('PUT', {
        name: name.trim(), price: Number(price), oldPrice: oldPrice ? Number(oldPrice) : null, isSale: !!oldPrice,
        stock: Number(stock) || 0, category, soldOutSizes: soldOut,
      }))
      if (newFiles.length) {
        setBusy('Đang tải ảnh lên…')
        const fd = new FormData(); newFiles.forEach((f) => fd.append('images', f))
        await api(`/products/${p.id}/images`, { method: 'POST', body: fd })
      }
      await reload(true); flash('Đã lưu sản phẩm'); onClose()
    } catch (e) { toast(e.message, true) }
    setBusy('')
  }
  const removeImage = async (url) => {
    setBusy('Đang xoá ảnh…')
    try { await api(`/products/${p.id}/images`, jsonBody('DELETE', { imageUrl: url, url })); await reload(true); flash('Đã xoá ảnh') }
    catch (e) { toast(e.message, true) }
    setBusy('')
  }
  const del = async () => {
    setBusy('Đang xoá…')
    try { await api(`/products/${p.id}`, { method: 'DELETE' }); await reload(true); flash('Đã xoá sản phẩm'); onClose() }
    catch (e) { toast(e.message, true); setBusy('') }
  }

  return (
    <Sheet title={p.name} onClose={onClose} footer={
      <div className="ma-actions">
        <button type="button" className="ma-btn" disabled={!!busy} onClick={save}>{busy || 'Lưu thay đổi'}</button>
        {!askDel
          ? <button type="button" className="ma-btn danger" disabled={!!busy} onClick={() => setAskDel(true)}>Xoá sản phẩm</button>
          : <>
              <button type="button" className="ma-btn danger solid" disabled={!!busy} onClick={del}>Chắc chắn xoá</button>
              <button type="button" className="ma-btn ghost" onClick={() => setAskDel(false)}>Không xoá</button>
            </>}
      </div>
    }>
      <Field label="Tên sản phẩm"><input value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="characters" /></Field>
      <div className="ma-two">
        <Field label="Giá bán (₫)"><input inputMode="numeric" value={fmtNum(price)} onChange={(e) => setPrice(digits(e.target.value))} /></Field>
        <Field label="Giá gốc (nếu giảm)"><input inputMode="numeric" value={fmtNum(oldPrice)} onChange={(e) => setOldPrice(digits(e.target.value))} placeholder="Không giảm" /></Field>
      </div>
      <div className="ma-two">
        <Field label="Tồn kho"><input inputMode="numeric" value={stock} onChange={(e) => setStock(digits(e.target.value))} /></Field>
        <Field label="Danh mục">
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {[...new Set([p.category, ...categories])].map((c) => <option key={c} value={c}>{vi(c)}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Size đã hết hàng" hint="Bấm vào size nào hết thì đánh dấu, khách sẽ không chọn được size đó.">
        <div className="ma-toggles">
          {sizes.map((s) => (
            <button type="button" key={s} aria-pressed={soldOut.includes(s)} className={soldOut.includes(s) ? 'on warn' : ''}
              onClick={() => setSoldOut(soldOut.includes(s) ? soldOut.filter((x) => x !== s) : [...soldOut, s])}>{s}{soldOut.includes(s) ? ' · hết' : ''}</button>
          ))}
        </div>
      </Field>
      <Field label="Ảnh hiện tại">
        <div className="ma-photos">
          {(p.images || []).map((u) => (
            <div className="ma-photo" key={u}>
              <img src={abs(u)} alt="" />
              <button type="button" aria-label="Xoá ảnh này" disabled={!!busy} onClick={() => removeImage(u)}>✕</button>
            </div>
          ))}
          {!p.images?.length && <span className="ma-sub">Chưa có ảnh.</span>}
        </div>
      </Field>
      <Field label="Thêm ảnh mới"><PhotoPicker files={newFiles} setFiles={setNewFiles} max={6} /></Field>
      <button type="button" className="ma-btn ghost" disabled={!!busy} onClick={() => { useAsTemplate(p); onClose() }}>Dùng làm mẫu để thêm sản phẩm mới</button>
    </Sheet>
  )
}
