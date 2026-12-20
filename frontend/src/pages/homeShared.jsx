// Dùng chung cho Home / About / Contact: nội dung mặc định + helper hiển thị
import { useEffect, useState } from 'react'
import { getHomepage } from '../utils/api'
import { imgUrl } from '../utils/format'
import { t as tr } from '../i18n'

export const DEFAULTS = {
  ticker: { enabled: true, items: ['MIDFINGER', 'NEW DROP', 'STREETWEAR VIETNAM'] },
  hero: {
    eyebrow: 'SS25 Collection — The Big Kids', title: 'WE ARE\nALL\nTHE BIG\nKIDS',
    subtitle: 'Trong mỗi chúng ta luôn tồn tại một đứa trẻ tự do, tràn đầy năng lượng.',
    btnPrimary: 'Mua ngay', btnSecondary: 'Xem New Drop', mediaType: 'default',
  },
  marquee: { enabled: true, row1: ['WE ARE ALL THE BIG KIDS', 'STREETWEAR VIETNAM'], row2: ['ART — HIP-HOP — FASHION', 'SINCE 2020'] },
  banner: { enabled: false },
  about: {
    eyebrow: 'Về chúng tôi', title: 'Sinh ra\nở Sài Gòn.', desc: '',
    stats: [],
  },
  countdown: { enabled: false },
}

// Tách xuống dòng (\n) sau khi dịch cả chuỗi; component gọi nên dùng useT()/useLocale() để render lại khi đổi ngôn ngữ
export const lines = (text = '') => String(tr(String(text))).split(/\\n|\n/).map((l, i, a) => <span key={i}>{l}{i < a.length - 1 && <br />}</span>)

// Chuỗi có **chữ đậm** -> mảng node React (một khoá dịch cho cả câu)
export const rich = (text = '') => String(text).split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <strong key={i}>{x}</strong> : x))

export function useCountdown(target) {
  const t = target ? new Date(target).getTime() : 0
  const [diff, setDiff] = useState(t - Date.now())
  useEffect(() => {
    setDiff(t - Date.now())
    const id = setInterval(() => setDiff(t - Date.now()), 1000)
    return () => clearInterval(id)
  }, [t])
  const d = Math.max(0, diff)
  const pad = (n) => String(Math.floor(n)).padStart(2, '0')
  return {
    over: !!t && diff <= 0,
    days: pad(d / 86400000), hours: pad((d % 86400000) / 3600000),
    mins: pad((d % 3600000) / 60000), secs: pad((d % 60000) / 1000),
  }
}

export function Media({ data, className }) {
  if (data?.mediaType === 'video' && data.video)
    return <video className={className} src={imgUrl(data.video)} autoPlay muted loop playsInline />
  if (data?.mediaType === 'image' && data.image)
    return <img className={className} src={imgUrl(data.image)} alt="" />
  return null
}


// Tải nội dung trang do Admin chỉnh (có giá trị mặc định khi API chưa sẵn sàng)
export function useHomepage() {
  const [hp, setHp] = useState(DEFAULTS)
  useEffect(() => { getHomepage().then((r) => setHp({ ...DEFAULTS, ...r.data })).catch(() => {}) }, [])
  return hp
}
