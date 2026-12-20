// Một số môi trường (iframe, chế độ riêng tư) chặn localStorage: dùng bộ nhớ tạm thay thế
try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t') } catch {
  const mem = {}
  Object.defineProperty(window, 'localStorage', { value: {
    getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v) },
    removeItem: (k) => { delete mem[k] }, clear: () => { Object.keys(mem).forEach((k) => delete mem[k]) },
  } })
}
