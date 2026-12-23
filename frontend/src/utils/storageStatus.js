// Hỏi backend xem ảnh đang lưu ở đâu: 'cloudinary' (giữ lâu dài) hay 'disk' (mất khi Render khởi động lại)
import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export function useStorageStatus() {
  const [status, setStatus] = useState(null)
  useEffect(() => {
    if (import.meta.env.VITE_MOCK) return
    let off = false
    fetch(API.replace(/\/api\/?$/, '') + '/health')
      .then(r => r.json())
      .then(d => { if (!off) setStatus(d.storage || null) })
      .catch(() => {})
    return () => { off = true }
  }, [])
  return status
}

export const STORAGE_WARN = 'Ảnh đang lưu tạm trên máy chủ nên sẽ MẤT khi Render khởi động lại hoặc deploy lại. Cần thêm biến CLOUDINARY_URL trên Render để giữ ảnh lâu dài (xem README, mục Cloudinary).'
