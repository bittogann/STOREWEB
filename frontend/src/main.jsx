import './utils/storageShim'
// Chụp HTML gốc trước khi React gắn vào (dùng cho khung điện thoại ở bản demo)
const __html = '<!DOCTYPE html>' + document.documentElement.outerHTML

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { installMockAdmin } from './utils/mockAdmin'
import { wantPhoneShell, mountPhoneShell, announceReady, mountBackToPhone } from './utils/phoneShell'
import './styles/global.css'
import './styles/pages.css'
import './styles/glass.css'

// Ảnh bị lỗi (file không còn trên máy chủ) → ẩn icon ảnh vỡ, hiện ô xám thay thế
document.addEventListener('error', (e) => {
  const el = e.target
  if (el && el.tagName === 'IMG' && !el.dataset.broken) {
    el.dataset.broken = '1'
    el.style.visibility = 'hidden'
    if (el.parentElement) el.parentElement.style.backgroundColor ||= '#efefef'
  }
}, true)

function start() {
  if (import.meta.env.VITE_MOCK) installMockAdmin()
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
  announceReady()
  mountBackToPhone()
}

if (wantPhoneShell()) {
  mountPhoneShell(__html, () => {
    window.location.hash = 'desktop'
    document.getElementById('root').style.display = ''
    document.documentElement.style.cssText = ''
    document.body.style.cssText = ''
    start()
  })
} else {
  start()
}
