// Hình minh hoạ sản phẩm (khi chưa upload ảnh thật)
const shade = (hex, amt) => {
  const h = (hex || '#111111').replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  const c = (v) => Math.max(0, Math.min(255, v + amt))
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
}

const SHAPES = {
  Tee: 'M70 40 L100 28 Q130 46 160 28 L190 40 L225 80 L198 100 L186 88 L186 215 L74 215 L74 88 L62 100 L35 80 Z',
  Hoodie: 'M65 55 L102 32 Q130 56 158 32 L195 55 L232 120 L205 135 L192 112 L192 220 L68 220 L68 112 L55 135 L28 120 Z',
  Jacket: 'M62 52 L100 34 L130 48 L160 34 L198 52 L236 130 L208 142 L194 116 L194 224 L66 224 L66 116 L52 142 L24 130 Z',
  Shirt: 'M66 48 L100 32 L130 56 L160 32 L194 48 L230 90 L204 112 L192 98 L192 220 L68 220 L68 98 L56 112 L30 90 Z',
  Pants: 'M78 36 L182 36 L196 224 L142 224 L130 108 L118 224 L64 224 Z',
  Accessories: 'M80 90 L180 90 L190 210 L70 210 Z M100 90 Q100 40 130 40 Q160 40 160 90',
}

export default function ProductSVG({ product, colorIdx = 0, size = 'full' }) {
  const hex = product?.colors?.[colorIdx]?.hex || product?.colors?.[0]?.hex || '#111111'
  const dark = shade(hex, -40)
  const light = shade(hex, 25)
  const shape = SHAPES[product?.category] || SHAPES.Tee
  const thumb = size === 'thumb'
  return (
    <svg viewBox="0 0 260 260" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"
      style={{ background: '#ffffff', display: 'block' }} role="img" aria-label={product?.name}>
      <rect width="260" height="260" fill="#ffffff" />
      <ellipse cx="130" cy="236" rx="70" ry="6" fill="rgba(0,0,0,.07)" />
      <path d={shape} fill={hex} stroke={dark} strokeWidth="2" strokeLinejoin="round" fillRule="evenodd" />
      <path d={shape} fill="none" stroke={light} strokeWidth="1" strokeLinejoin="round" opacity=".35" transform="translate(2,2)" />
      {!thumb && product?.category !== 'Pants' && product?.category !== 'Accessories' && (
        <text x="130" y="108" textAnchor="middle" fontFamily="Anton, Impact, sans-serif"
          fontWeight="400" fontSize="14" letterSpacing="3"
          fill={['#ffffff', '#fff'].includes(hex.toLowerCase()) ? '#111' : 'rgba(255,255,255,.75)'}>MIDFINGER</text>
      )}
    </svg>
  )
}
