import { useEffect } from 'react'
import { useSite } from '../store/siteStore'
import { imgUrl } from '../utils/format'

// Áp dụng cài đặt Admin lên tab trình duyệt: tiêu đề, mô tả, biểu tượng (favicon)
const DEFAULT_TITLE = typeof document !== 'undefined' ? document.title : ''
const getLink = () => {
  let el = document.querySelector('link[rel~="icon"]')
  if (!el) { el = document.createElement('link'); el.rel = 'icon'; document.head.appendChild(el) }
  return el
}
const DEFAULT_ICON = typeof document !== 'undefined' ? (document.querySelector('link[rel~="icon"]')?.getAttribute('href') || '/favicon.svg') : '/favicon.svg'
const DEFAULT_TYPE = typeof document !== 'undefined' ? (document.querySelector('link[rel~="icon"]')?.getAttribute('type') || '') : ''

export function useSiteMeta() {
  const s = useSite((st) => st.settings) || {}
  const title = s.seo?.title
  const desc = s.seo?.description
  const icon = s.faviconImage || s.logoImage

  const inApp = typeof location !== 'undefined' && location.pathname === '/app'
  useEffect(() => { if (!inApp) document.title = (title && title.trim()) || DEFAULT_TITLE }, [title, inApp])

  useEffect(() => {
    let m = document.querySelector('meta[name="description"]')
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m) }
    if (desc && desc.trim()) m.content = desc
  }, [desc])

  useEffect(() => {
    if (inApp) return
    const l = getLink()
    if (icon) {
      const src = imgUrl(icon)
      l.removeAttribute('type')
      l.href = src
    } else {
      l.href = DEFAULT_ICON
      if (DEFAULT_TYPE) l.setAttribute('type', DEFAULT_TYPE)
    }
  }, [icon, inApp])
}
