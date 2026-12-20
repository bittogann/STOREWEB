import { useT } from '../i18n'
import { rich } from './homeShared'

export default function ReturnPolicy() {
  const t = useT()
  return (
    <div className="policy-page">
      <p className="section-label">{t('Chính sách')}</p>
      <h1 className="section-title" style={{ marginBottom: '2rem' }}>{t('Chính sách đổi trả')}</h1>
      <h3>{t('Thời gian đổi trả')}</h3>
      <p>{rich(t('Đổi trả miễn phí trong vòng **7 ngày** kể từ ngày nhận hàng.'))}</p>
      <h3>{t('Điều kiện')}</h3>
      <ul>
        <li>{t('Sản phẩm còn nguyên tem mác, chưa qua sử dụng, chưa giặt.')}</li>
        <li>{t('Có hoá đơn hoặc mã đơn hàng.')}</li>
        <li>{t('Sản phẩm sale / outlet chỉ hỗ trợ đổi size (nếu còn hàng).')}</li>
      </ul>
      <h3>{t('Cách thức')}</h3>
      <p>{t('Liên hệ hotline hoặc email cửa hàng kèm mã đơn hàng. Chúng tôi sẽ hướng dẫn gửi lại sản phẩm và hoàn tiền / đổi hàng trong 3–5 ngày làm việc sau khi nhận được hàng.')}</p>
      <h3>{t('Sản phẩm lỗi')}</h3>
      <p>{t('Nếu sản phẩm lỗi do nhà sản xuất hoặc giao nhầm, chúng tôi chịu hoàn toàn phí vận chuyển đổi trả.')}</p>
    </div>
  )
}
