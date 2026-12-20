import { Link } from 'react-router-dom'
import { useT } from '../i18n'
import { rich } from './homeShared'

export default function ShippingPolicy() {
  const t = useT()
  const [trackBefore, trackAfter] = t('Bạn có thể tra cứu trạng thái đơn bằng mã đơn và email tại trang {link}.').split('{link}')
  return (
    <div className="policy-page">
      <p className="section-label">{t('Chính sách')}</p>
      <h1 className="section-title" style={{ marginBottom: '2rem' }}>{t('Vận chuyển & thanh toán')}</h1>
      <h3>{t('Phí vận chuyển')}</h3>
      <ul>
        <li>{rich(t('**Tiêu chuẩn** (2–3 ngày làm việc): 30.000₫ — miễn phí cho đơn từ 500.000₫.'))}</li>
        <li>{rich(t('**Nhanh** (1 ngày làm việc): 50.000₫.'))}</li>
        <li>{rich(t('**Nội thành Đà Nẵng** (giao trong ngày): miễn phí.'))}</li>
      </ul>
      <h3>{t('Phương thức thanh toán')}</h3>
      <ul>
        <li>{t('Thanh toán khi nhận hàng (COD).')}</li>
        <li>{t('Chuyển khoản ngân hàng / quét mã QR (mã QR tự điền đúng số tiền).')}</li>
      </ul>
      <p>{t('Với chuyển khoản, vui lòng ghi mã đơn hàng trong nội dung để được xử lý nhanh nhất.')}</p>
      <h3>{t('Theo dõi đơn hàng')}</h3>
      <p>{trackBefore}<Link to="/track" style={{ textDecoration: 'underline' }}>{t('Tra cứu đơn hàng')}</Link>{trackAfter}</p>
    </div>
  )
}
