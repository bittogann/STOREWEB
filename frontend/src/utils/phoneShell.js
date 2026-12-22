// Chỉ dùng cho bản demo: trên màn hình rộng, hiển thị trang trong khung điện thoại 390px.
// Trang con chạy trong iframe nên media query nhận đúng chiều rộng điện thoại.
const MIN_WIDE = 700

export function wantPhoneShell() {
  if (!import.meta.env.VITE_MOCK) return false
  if (window.__MF_INNER) return false
  if (window.innerWidth < MIN_WIDE) return false
  const h = window.location.hash
  if (h === '#admin' || h === '#desktop' || h === '#app') return false
  try { if (window.self === window.top) return false } catch { /* bị chặn: coi như đang trong khung nhúng */ }
  return true
}

const btnCss = 'font:500 13px/1 "Be Vietnam Pro",sans-serif;color:#111;background:#fff;border:1px solid #111;border-radius:999px;padding:9px 16px;cursor:pointer'

export function mountPhoneShell(html, onFail) {
  const inner = html.replace(/<head[^>]*>/i, (m) => m + '<script>window.__MF_INNER=1</script>')
  const root = document.getElementById('root')
  if (root) root.style.display = 'none'
  document.documentElement.style.cssText = 'height:100%;background:#e9e9e7'
  document.body.style.cssText = 'margin:0;min-height:100%;background:#e9e9e7;overflow:hidden'

  const wrap = document.createElement('div')
  wrap.id = 'mf-phone-shell'
  wrap.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#e9e9e7'

  const h = Math.max(520, Math.min(844, window.innerHeight - 84))
  const frame = document.createElement('div')
  frame.style.cssText = `position:relative;width:414px;max-width:100%;height:${h + 24}px;box-sizing:border-box;padding:12px;background:#111;border-radius:46px;box-shadow:0 24px 60px rgba(0,0,0,.28),0 0 0 2px #2a2a2a inset`

  const notch = document.createElement('div')
  notch.style.cssText = 'position:absolute;top:12px;left:50%;transform:translateX(-50%);width:110px;height:22px;background:#111;border-radius:0 0 16px 16px;z-index:2;pointer-events:none'

  const screen = document.createElement('iframe')
  screen.title = 'MIDFINGER – điện thoại'
  screen.style.cssText = 'display:block;width:100%;height:100%;border:0;border-radius:34px;background:#fff'
  screen.setAttribute('allow', 'clipboard-write')

  frame.append(screen, notch)

  const row = document.createElement('div')
  row.style.cssText = 'display:flex;gap:10px;align-items:center'
  const toDesktop = document.createElement('button')
  toDesktop.type = 'button'
  toDesktop.textContent = 'Xem dạng máy tính'
  toDesktop.style.cssText = btnCss
  toDesktop.onclick = () => { window.location.hash = 'desktop'; window.location.reload() }
  row.append(toDesktop)

  wrap.append(frame, row)
  document.body.append(wrap)

  let done = false
  let stage = 0
  let timer
  const ok = (e) => {
    if (e.data === 'mf-ready' && e.source === screen.contentWindow) {
      done = true; clearTimeout(timer); window.removeEventListener('message', ok)
    }
  }
  window.addEventListener('message', ok)

  const attempt = () => {
    if (done) return
    stage += 1
    if (stage === 1) {
      try {
        const url = URL.createObjectURL(new Blob([inner], { type: 'text/html' }))
        screen.src = url
      } catch { stage = 1; attempt(); return }
    } else if (stage === 2) {
      screen.removeAttribute('src')
      screen.srcdoc = inner
    } else {
      window.removeEventListener('message', ok)
      wrap.remove()
      onFail()
      return
    }
    timer = setTimeout(attempt, 4500)
  }
  attempt()
}

// Trang con báo đã chạy xong để khung ngoài không chuyển về chế độ máy tính
export function announceReady() {
  if (window.__MF_INNER) { try { window.parent.postMessage('mf-ready', '*') } catch { /* bỏ qua */ } }
}

// Nút nhỏ ở chế độ máy tính để quay lại khung điện thoại
export function mountBackToPhone() {
  if (!import.meta.env.VITE_MOCK || window.__MF_INNER || window.innerWidth < MIN_WIDE) return
  if (window.location.hash !== '#desktop') return
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = 'Xem dạng điện thoại'
  b.style.cssText = btnCss + ';position:fixed;left:14px;bottom:14px;z-index:99999;box-shadow:0 4px 14px rgba(0,0,0,.15)'
  b.onclick = () => { history.replaceState(null, '', window.location.pathname + window.location.search); window.location.reload() }
  document.body.append(b)
}
