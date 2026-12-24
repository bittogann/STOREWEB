// Hỏi backend (/health): ảnh đang lưu ở đâu ('cloudinary' giữ lâu dài | 'disk' mất khi Render khởi động lại)
// và dịch vụ gửi email đã bật chưa ('mailjet' | 'brevo' | 'resend' | 'off')
import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

function useHealth(pick) {
  const [v, setV] = useState(null)
  useEffect(() => {
    if (import.meta.env.VITE_MOCK) return
    let off = false
    fetch(API.replace(/\/api\/?$/, '') + '/health')
      .then(r => r.json())
      .then(d => { if (!off) setV(pick(d) || null) })
      .catch(() => {})
    return () => { off = true }
  }, [])
  return v
}

export const useStorageStatus = () => useHealth(d => d.storage)
export const useMailStatus = () => useHealth(d => d.mail)

export const STORAGE_WARN = 'Ảnh đang lưu tạm trên máy chủ nên sẽ MẤT khi Render khởi động lại hoặc deploy lại. Cần thêm biến CLOUDINARY_URL trên Render để giữ ảnh lâu dài (xem README, mục Cloudinary).'
export const MAIL_WARN = 'Chưa bật gửi email cho khách. Thêm khoá của Mailjet (MAILJET_API_KEY, MAILJET_SECRET_KEY) hoặc Brevo (BREVO_API_KEY) và MAIL_FROM trên Render để khách nhận email xác nhận đơn và cập nhật trạng thái (xem README, mục Email).'
