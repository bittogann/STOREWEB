import { useEffect, useRef, useState } from 'react'
import { api, jsonBody, shrinkImage, money } from './api'
import { Field, digits, fmtNum } from './ui'
import { baseText } from '../i18n'

export const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Freesize']
export const COLOR_OPTIONS = [
  { name: 'Black', hex: '#111111' }, { name: 'White', hex: '#ffffff' }, { name: 'Gray', hex: '#9ca3af' },
  { name: 'Navy', hex: '#1e3a5f' }, { name: 'Beige', hex: '#d9c7a5' }, { name: 'Red', hex: '#c0392b' },
  { name: 'Olive', hex: '#5b6b3a' }, { name: 'Brown', hex: '#7a5230' },
]
const vi = (s) => { try { return baseText('vi', s) || s } catch { return s } }

// Chọn ảnh từ thư viện hoặc chụp trực tiếp; hiển thị bản xem trước, xoá từng ảnh
export function PhotoPicker({ files, setFiles, max = 8 }) {
  const input = useRef(null)
  const [previews, setPreviews] = useState([])
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f))
    setPreviews(urls)
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [files])
  const add = async (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    if (!picked.length) return
    const small = await Promise.all(picked.map((f) => shrinkImage(f)))
    setFiles([...files, ...small].slice(0, max))
  }
  return (
    <div className="ma-photos">
      {previews.map((u, i) => (
        <div className="ma-photo" key={u}>
          <img src={u} alt={`Ảnh ${i + 1}`} />
          {i === 0 && <span className="ma-cover">Ảnh bìa</span>}
          <button type="button" aria-label="Bỏ ảnh này" onClick={() => setFiles(files.filter((_, k) => k !== i))}>✕</button>
        </div>
      ))}
      {files.length < max && (
        <button type="button" className="ma-photo add" onClick={() => input.current?.click()}>
          <span>＋</span><small>Thêm ảnh</small>
        </button>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={add} />
    </div>
  )
}

export default function AddProduct({ categories, onDone, flash, toast, goProducts, template, clearTemplate }) {
  const blank = { name: '', price: '', oldPrice: '', category: '', stock: '10', desc: '' }
  const [f, setF] = useState(blank)
  const [sizes, setSizes] = useState(['S', 'M', 'L'])
  const [colors, setColors] = useState([COLOR_OPTIONS[0]])
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState('')
  const [created, setCreated] = useState(null)
  const [errs, setErrs] = useState({})
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErrs((e) => (e[k] ? { ...e, [k]: undefined } : e)) }

  useEffect(() => { if (!f.category && categories.length) set('category', categories[0]) }, [categories])

  // "Dùng làm mẫu": điền sẵn thông tin từ một sản phẩm có sẵn (chưa có ảnh)
  useEffect(() => {
    if (!template) return
    setF({ name: template.name || '', price: String(template.price || ''), oldPrice: template.oldPrice ? String(template.oldPrice) : '',
      category: template.category || categories[0] || '', stock: String(template.stock || 10), desc: template.desc || '' })
    if (template.sizes?.length) setSizes(template.sizes)
    if (template.colors?.length) setColors(template.colors.map((c) => (typeof c === 'string' ? { name: c, hex: '#111111' } : c)))
    setFiles([]); setCreated(null); setErrs({})
    clearTemplate?.()
  }, [template])

  const toggle = (arr, setArr, v, key = (x) => x) => { setErrs((e) => ({ ...e, sizes: undefined })); setArr(arr.some((x) => key(x) === key(v)) ? arr.filter((x) => key(x) !== key(v)) : [...arr, v]) }

  const validate = () => {
    const e = {}
    if (!f.name.trim()) e.name = 'Nhập tên sản phẩm'
    if (!Number(f.price)) e.price = 'Nhập giá bán'
    if (f.oldPrice && Number(f.oldPrice) <= Number(f.price)) e.oldPrice = 'Giá gốc phải lớn hơn giá bán'
    if (!f.category) e.category = 'Chọn danh mục'
    if (!sizes.length) e.sizes = 'Chọn ít nhất một size'
    setErrs(e)
    return !Object.keys(e).length
  }

  const uploadImages = async (id, list) => {
    setBusy('Đang tải ảnh lên…')
    const fd = new FormData()
    list.forEach((file) => fd.append('images', file))
    await api(`/products/${id}/images`, { method: 'POST', body: fd })
  }

  const submit = async () => {
    if (busy || !validate()) { if (!busy) toast('Kiểm tra lại các ô báo đỏ', true); return }
    setBusy('Đang tạo sản phẩm…')
    let product
    try {
      const d = await api('/products', jsonBody('POST', {
        name: f.name.trim(), price: Number(f.price), oldPrice: f.oldPrice ? Number(f.oldPrice) : null,
        category: f.category, stock: Number(f.stock) || 0, desc: f.desc.trim(), sizes, colors, isNew: true,
      }))
      product = d.product
    } catch (e) { setBusy(''); toast(e.message, true); return }
    try {
      if (files.length) await uploadImages(product.id, files)
      setCreated({ product, imageFail: false })
      onDone()
    } catch (e) {
      setCreated({ product, imageFail: true, msg: e.message })
      onDone()
    }
    setBusy('')
  }

  const retryImages = async () => {
    setBusy('Đang tải ảnh lên…')
    try { await uploadImages(created.product.id, files); setCreated({ ...created, imageFail: false }); onDone(); flash('Đã tải ảnh lên') }
    catch (e) { toast(e.message, true) }
    setBusy('')
  }

  const reset = () => { setF({ ...blank, category: categories[0] || '' }); setSizes(['S', 'M', 'L']); setColors([COLOR_OPTIONS[0]]); setFiles([]); setCreated(null); setErrs({}) }

  if (created) {
    return (
      <div className="ma-done">
        <div className="ma-tick">✓</div>
        <h2>Đã thêm sản phẩm</h2>
        <p className="ma-strong">{created.product.name}</p>
        <p className="ma-sub">{money(created.product.price)} · đã hiện trên web</p>
        {created.imageFail && (
          <div className="ma-err">Sản phẩm đã tạo nhưng ảnh chưa lên được: {created.msg}
            <button type="button" disabled={!!busy} onClick={retryImages}>{busy || 'Tải ảnh lại'}</button>
          </div>
        )}
        <div className="ma-actions">
          <button type="button" className="ma-btn" onClick={reset}>Thêm sản phẩm khác</button>
          <button type="button" className="ma-btn ghost" onClick={goProducts}>Xem danh sách sản phẩm</button>
        </div>
      </div>
    )
  }

  return (
    <div className="ma-form">
      <Field label="Ảnh sản phẩm" hint="Chụp trực tiếp hoặc chọn từ thư viện. Ảnh đầu tiên là ảnh bìa. Ảnh tự thu nhỏ để tải nhanh.">
        <PhotoPicker files={files} setFiles={setFiles} />
      </Field>
      <Field label="Tên sản phẩm *">
        <input className={errs.name ? 'bad' : ''} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="VD: BIG KIDS LOGO TEE" autoCapitalize="characters" />
        {errs.name && <span className="ma-bad">{errs.name}</span>}
      </Field>
      <div className="ma-two">
        <Field label="Giá bán (₫) *">
          <input className={errs.price ? 'bad' : ''} inputMode="numeric" value={fmtNum(f.price)} onChange={(e) => set('price', digits(e.target.value))} placeholder="390.000" />
          {errs.price && <span className="ma-bad">{errs.price}</span>}
        </Field>
        <Field label="Giá gốc (nếu giảm giá)">
          <input className={errs.oldPrice ? 'bad' : ''} inputMode="numeric" value={fmtNum(f.oldPrice)} onChange={(e) => set('oldPrice', digits(e.target.value))} placeholder="Để trống nếu không giảm" />
          {errs.oldPrice && <span className="ma-bad">{errs.oldPrice}</span>}
        </Field>
      </div>
      <div className="ma-two">
        <Field label="Danh mục *">
          <select className={errs.category ? 'bad' : ''} value={f.category} onChange={(e) => set('category', e.target.value)}>
            {!categories.length && <option value="">Chưa có danh mục</option>}
            {categories.map((c) => <option key={c} value={c}>{vi(c)}</option>)}
          </select>
        </Field>
        <Field label="Số lượng tồn kho">
          <input inputMode="numeric" value={f.stock} onChange={(e) => set('stock', digits(e.target.value))} />
        </Field>
      </div>
      <Field label="Size *">
        <div className="ma-toggles">
          {SIZE_OPTIONS.map((s) => <button type="button" key={s} aria-pressed={sizes.includes(s)} className={sizes.includes(s) ? 'on' : ''} onClick={() => toggle(sizes, setSizes, s)}>{s}</button>)}
        </div>
        {errs.sizes && <span className="ma-bad">{errs.sizes}</span>}
      </Field>
      <Field label="Màu">
        <div className="ma-toggles">
          {COLOR_OPTIONS.map((c) => {
            const on = colors.some((x) => x.name === c.name)
            return (
              <button type="button" key={c.name} aria-pressed={on} className={on ? 'on' : ''} onClick={() => toggle(colors, setColors, c, (x) => x.name)}>
                <i style={{ background: c.hex }} />{vi(c.name)}
              </button>
            )
          })}
        </div>
      </Field>
      <Field label="Mô tả">
        <textarea rows={4} value={f.desc} onChange={(e) => set('desc', e.target.value)} placeholder="Chất liệu, form dáng, điểm nổi bật…" />
      </Field>
      <div className="ma-stickybar">
        <button type="button" className="ma-btn" disabled={!!busy} onClick={submit}>{busy || 'Đăng sản phẩm'}</button>
      </div>
    </div>
  )
}
