// Cuộn có quán tính (Lenis). Tắt trên màn hình cảm ứng, khi người dùng chọn giảm chuyển động, và trong trang Admin.
import Lenis from 'lenis'

let lenis = null

export function initScroll() {
  if (lenis || typeof window === 'undefined') return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const coarse = window.matchMedia?.('(pointer: coarse)').matches
  if (reduce || coarse) return
  lenis = new Lenis({
    lerp: 0.085,
    smoothWheel: true,
    wheelMultiplier: 0.95,
    // vùng có thanh cuộn riêng thì để trình duyệt tự xử lý
    prevent: (node) => !!node.closest?.('[data-lenis-prevent], .ad-shell, .ma-shell, .ma-sheet-back, .cart-panel, .search-panel, .mf-drawer, select, textarea'),
  })
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)
}

export const scrollTop = () => (lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0))
export const lockScroll = (on) => { if (lenis) (on ? lenis.stop() : lenis.start()) }
export const scrollToEl = (el) => (lenis ? lenis.scrollTo(el, { offset: -64, duration: 1.2 }) : el?.scrollIntoView({ behavior: 'smooth' }))
