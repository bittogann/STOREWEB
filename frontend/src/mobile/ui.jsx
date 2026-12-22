import { useEffect } from 'react'
import { createPortal } from 'react-dom'

// Khung trượt từ dưới lên. Có nút Đóng, bấm nền hoặc phím Esc cũng đóng được.
export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])
  return createPortal(
    <div className="ma-sheet-back" onClick={onClose}>
      <div className="ma-sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} data-lenis-prevent>
        <div className="ma-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="ma-x" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        <div className="ma-sheet-body">{children}</div>
        {footer && <div className="ma-sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}

export function Pill({ s }) {
  return <span className="ma-pill" style={{ color: s.color, background: s.bg }}>{s.label}</span>
}

export function Field({ label, hint, children }) {
  return (
    <div className="ma-field">
      <span className="ma-label">{label}</span>
      {children}
      {hint && <span className="ma-hint">{hint}</span>}
    </div>
  )
}

export const digits = (v) => String(v ?? '').replace(/\D/g, '')
export const fmtNum = (v) => (v === '' || v == null ? '' : Number(v).toLocaleString('vi-VN'))
