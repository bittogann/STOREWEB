import { useEffect } from 'react'
import { initScroll } from '../utils/scroll'

// Chuyển động: cuộn quán tính, hiện dần theo đợt, nút hút theo chuột, ẩn thanh menu khi cuộn xuống
const REVEAL = [
  '.product-card', '.cat-item', '.about-left', '.about-right', '.about-stat',
  '.stores-grid > *', '.section-title', '.section-label', '.products-header',
  '.newsletter-form', '.acc-order', '.checkout-summary', '.auth-box',
  '.shop-filters', '.pd-info', '.pd-images', '.policy-page', '.success-box',
].join(',')

export function useMotion() {
  useEffect(() => {
    initScroll()
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    /* --- Hiện dần: các phần tử cùng vào màn hình một lúc sẽ nối đuôi nhau --- */
    let io = null
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        const hit = entries.filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        hit.forEach((en, i) => {
          const el = en.target
          el.style.transitionDelay = `${Math.min(i, 8) * 70}ms`
          el.classList.add('rv-in')
          io.unobserve(el)
          setTimeout(() => { el.style.transitionDelay = ''; el.classList.add('rv-done') }, 1500)
        })
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 })
    }

    const scan = () => {
      if (!io) return
      document.querySelectorAll(REVEAL).forEach((el) => {
        if (el.dataset.rv) return
        el.dataset.rv = '1'
        el.classList.add('rv')
        io.observe(el)
      })
    }
    let raf = 0
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(scan) })
    mo.observe(document.body, { childList: true, subtree: true })
    scan()

    /* --- Nút hút theo con trỏ (nút Shop Now) --- */
    const magnet = (e) => {
      const btn = e.target.closest?.('.hero-shop')
      if (!btn) return
      const r = btn.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height
      btn.style.setProperty('--tx', `${(dx * 18).toFixed(1)}px`)
      btn.style.setProperty('--ty', `${(dy * 12).toFixed(1)}px`)
    }
    const magnetOut = (e) => {
      const btn = e.target.closest?.('.hero-shop')
      if (!btn) return
      btn.style.setProperty('--tx', '0px'); btn.style.setProperty('--ty', '0px')
    }
    document.addEventListener('pointermove', magnet, { passive: true })
    document.addEventListener('pointerout', magnetOut, { passive: true })

    /* --- Thanh menu: cuộn xuống thì ẩn, cuộn lên thì hiện --- */
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const nav = document.querySelector('.mf-nav')
      if (nav) {
        const down = y > lastY + 4
        const up = y < lastY - 4
        if (y < 120 || up) nav.classList.remove('nav-hidden')
        else if (down) nav.classList.add('nav-hidden')
      }
      if (Math.abs(y - lastY) > 4) lastY = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      io?.disconnect(); mo.disconnect(); cancelAnimationFrame(raf)
      document.removeEventListener('pointermove', magnet)
      document.removeEventListener('pointerout', magnetOut)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
}
