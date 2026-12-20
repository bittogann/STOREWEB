import { useState } from 'react'
import { useT } from '../i18n'

const TOPS = [
  ['S', 66, 52, 21], ['M', 68, 54, 22], ['L', 70, 56, 23], ['XL', 72, 58, 24],
]
const BOTTOMS = [
  ['S', 98, 74, 30], ['M', 100, 78, 31], ['L', 102, 82, 32], ['XL', 104, 86, 33],
]

function suggest(h, w) {
  if (!h || !w) return null
  const score = h + w * 0.6
  if (h < 160 && w < 52) return 'S'
  if (score < 205) return 'S'
  if (score < 215) return 'M'
  if (score < 228) return 'L'
  return 'XL'
}

export default function SizeGuide() {
  const t = useT()
  const [h, setH] = useState('')
  const [w, setW] = useState('')
  const rec = suggest(Number(h), Number(w))
  return (
    <div className="policy-page">
      <p className="section-label">{t('Hướng dẫn')}</p>
      <h1 className="section-title" style={{ marginBottom: '2rem' }}>{t('Hướng dẫn chọn size')}</h1>

      <h3>{t('Gợi ý size theo chiều cao & cân nặng')}</h3>
      <div className="track-form" style={{ margin: '1rem 0' }}>
        <input className="form-input" type="number" placeholder={t('Chiều cao (cm)')} value={h} onChange={(e) => setH(e.target.value)} />
        <input className="form-input" type="number" placeholder={t('Cân nặng (kg)')} value={w} onChange={(e) => setW(e.target.value)} />
      </div>
      {rec && <p style={{ fontSize: 16 }}>{t('Size gợi ý cho bạn:')} <strong style={{ fontSize: 24 }}>{rec}</strong> <small style={{ color: '#888' }}>{t('(form boxy / oversized — ví dụ 1m70 – 65kg mặc size M)')}</small></p>}

      <h3>{t('Áo (cm)')}</h3>
      <table className="size-table">
        <thead><tr><th>{t('Size')}</th><th>{t('Dài áo')}</th><th>{t('Ngang ngực')}</th><th>{t('Dài tay')}</th></tr></thead>
        <tbody>{TOPS.map(([s, a, b, c]) => <tr key={s}><td>{s}</td><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody>
      </table>

      <h3>{t('Quần (cm)')}</h3>
      <table className="size-table">
        <thead><tr><th>{t('Size')}</th><th>{t('Dài quần')}</th><th>{t('Ngang eo')}</th><th>{t('Ngang đùi')}</th></tr></thead>
        <tbody>{BOTTOMS.map(([s, a, b, c]) => <tr key={s}><td>{s}</td><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody>
      </table>
      <p style={{ fontSize: 12, color: '#888' }}>{t('Thông số đo phẳng, sai số ±1–2cm. Nếu phân vân giữa hai size, hãy chọn size lớn hơn để mặc rộng đúng chất streetwear.')}</p>
    </div>
  )
}
