import { useSite } from '../store/siteStore'
import { DEFAULT_PAYMENT } from '../data/payment'

// Thông tin nhận tiền: ưu tiên cấu hình trong admin, thiếu thì dùng mặc định
export function usePayment() {
  const x = useSite((s) => s.settings.payment) || {}
  return { ...DEFAULT_PAYMENT, ...Object.fromEntries(Object.entries(x).filter(([, v]) => v)) }
}
