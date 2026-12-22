import { useT } from '../i18n'

// Hai trang pháp lý: Chính sách bảo mật và Điều khoản sử dụng. Nội dung là mẫu cơ bản, chủ cửa hàng nên đọc lại và chỉnh theo thực tế.
const UPDATED = '22/12/2026'

const PRIVACY = {
  title: 'Chính sách bảo mật',
  intro: 'Chúng tôi tôn trọng thông tin cá nhân của bạn. Trang này giải thích chúng tôi thu thập gì, dùng vào việc gì và bạn có quyền gì.',
  sections: [
    ['Thông tin chúng tôi thu thập', [
      'Khi đặt hàng: họ tên, số điện thoại, email, địa chỉ giao hàng và nội dung đơn hàng.',
      'Khi tạo tài khoản: họ tên, email và mật khẩu (mật khẩu được mã hoá, chúng tôi không đọc được).',
      'Khi liên hệ hoặc đăng ký nhận tin: nội dung bạn gửi và email của bạn.',
      'Trình duyệt của bạn lưu giỏ hàng, danh sách yêu thích và ngôn ngữ đã chọn để trang hoạt động trơn tru.',
    ]],
    ['Chúng tôi dùng thông tin để làm gì', [
      'Xử lý, giao hàng và chăm sóc đơn hàng của bạn.',
      'Liên hệ khi cần xác nhận đơn, đổi trả hoặc hỗ trợ.',
      'Gửi tin khuyến mãi nếu bạn đã đăng ký nhận tin. Bạn có thể từ chối bất cứ lúc nào.',
    ]],
    ['Chia sẻ thông tin', [
      'Chúng tôi không bán thông tin cá nhân của bạn.',
      'Thông tin giao hàng chỉ được chia sẻ với đơn vị vận chuyển để giao đơn của bạn.',
      'Chúng tôi chỉ cung cấp thông tin cho cơ quan nhà nước khi có yêu cầu hợp pháp.',
    ]],
    ['Thanh toán', [
      'Khi chuyển khoản, bạn thanh toán trực tiếp trong ứng dụng ngân hàng của mình. Chúng tôi không lưu mật khẩu hay thông tin thẻ của bạn.',
    ]],
    ['Lưu trữ và bảo mật', [
      'Dữ liệu được lưu trên hệ thống máy chủ có kiểm soát truy cập. Chúng tôi giữ thông tin trong thời gian cần thiết để phục vụ đơn hàng và theo quy định pháp luật.',
    ]],
    ['Quyền của bạn', [
      'Bạn có thể yêu cầu xem, sửa hoặc xoá thông tin cá nhân bằng cách liên hệ với chúng tôi qua trang Liên hệ.',
    ]],
  ],
}

const TERMS = {
  title: 'Điều khoản sử dụng',
  intro: 'Khi truy cập và mua hàng trên website này, bạn đồng ý với các điều khoản dưới đây.',
  sections: [
    ['Đặt hàng', [
      'Đơn hàng chỉ có hiệu lực khi chúng tôi xác nhận qua điện thoại hoặc email. Chúng tôi có quyền từ chối hoặc huỷ đơn nếu thông tin không rõ ràng hoặc sản phẩm hết hàng.',
      'Bạn cần cung cấp thông tin đúng và đầy đủ để việc giao hàng thành công.',
    ]],
    ['Giá và thanh toán', [
      'Giá hiển thị bằng đồng Việt Nam và có thể thay đổi mà không báo trước. Giá áp dụng là giá tại thời điểm bạn đặt đơn.',
      'Bạn có thể chọn thanh toán khi nhận hàng hoặc chuyển khoản bằng mã QR. Đơn chuyển khoản được xử lý sau khi chúng tôi nhận được tiền.',
      'Mã giảm giá có điều kiện và thời hạn riêng, mỗi mã được dùng theo quy định ghi trên mã.',
    ]],
    ['Giao hàng, đổi trả', [
      'Thời gian và phí giao hàng theo trang Vận chuyển & thanh toán.',
      'Việc đổi trả áp dụng theo Chính sách đổi trả.',
    ]],
    ['Tài khoản', [
      'Bạn chịu trách nhiệm giữ bí mật mật khẩu và mọi hoạt động trong tài khoản của mình.',
    ]],
    ['Quyền sở hữu nội dung', [
      'Logo, hình ảnh, thiết kế và nội dung trên website thuộc về thương hiệu. Vui lòng không sao chép hoặc dùng cho mục đích thương mại khi chưa được đồng ý bằng văn bản.',
    ]],
    ['Thay đổi điều khoản', [
      'Chúng tôi có thể cập nhật điều khoản này bất cứ lúc nào. Phiên bản mới có hiệu lực ngay khi đăng trên website.',
    ]],
  ],
}

function LegalPage({ doc }) {
  const t = useT()
  return (
    <div className="policy-page">
      <p className="section-label">{t('Chính sách')}</p>
      <h1 className="section-title" style={{ marginBottom: '1rem' }}>{t(doc.title)}</h1>
      <p style={{ fontSize: 12, color: 'var(--gray)', marginBottom: '1.5rem' }}>{t('Cập nhật lần cuối')}: {UPDATED}</p>
      <p>{t(doc.intro)}</p>
      {doc.sections.map(([h, items]) => (
        <div key={h}>
          <h3>{t(h)}</h3>
          {items.length === 1
            ? <p>{t(items[0])}</p>
            : <ul>{items.map((x) => <li key={x}>{t(x)}</li>)}</ul>}
        </div>
      ))}
    </div>
  )
}

export const PrivacyPolicy = () => <LegalPage doc={PRIVACY} />
export const Terms = () => <LegalPage doc={TERMS} />

// Dùng để quét khoá dịch
export const LEGAL_DOCS = [PRIVACY, TERMS]
