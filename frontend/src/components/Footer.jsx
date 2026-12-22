import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '../i18n'
import { useSite } from '../store/siteStore'

export default function Footer() {
  const t = useT()
  const s = useSite((x) => x.settings)
  const brand = s.brandName || 'MIDFINGER'
  const social = s.social || {}

  const cols = [
    { title: 'Mua sắm', links: [['Tất cả', '/shop'], ['Áo thun', '/shop?category=Tee'], ['Áo hoodie', '/shop?category=Hoodie'], ['Quần', '/shop?category=Pants'], ['Giảm giá', '/shop?sale=1']] },
    { title: 'Hỗ trợ', links: [['Chính sách đổi trả', '/chinh-sach-doi-tra'], ['Vận chuyển & thanh toán', '/van-chuyen'], ['Hướng dẫn chọn size', '/size-guide'], ['Chính sách bảo mật', '/chinh-sach-bao-mat'], ['Điều khoản sử dụng', '/dieu-khoan'], ['Tra cứu đơn hàng', '/track']] },
    { title: 'Thương hiệu', links: [['Về chúng tôi', '/about'], ['Cửa hàng & liên hệ', '/contact']] },
    { title: 'Tài khoản', links: [['Đăng nhập / Đăng ký', '/account'], ['Yêu thích', '/wishlist']] },
  ]

  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <div className="footer-logo">{brand}</div>
          <p style={{ fontSize: 13, color: '#888', lineHeight: 1.8, maxWidth: 260 }}>
            {t(s.footerDesc || 'Streetwear brand sinh ra từ đường phố Sài Gòn.')}
          </p>
        </div>
        {cols.map(({ title, links }) => (
          <div key={title}>
            <h4 className="footer-title">{t(title)}</h4>
            {links.map(([label, to]) => <Link key={label} to={to} className="footer-link">{t(label)}</Link>)}
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <span>{t('© {year} {brand}. Bảo lưu mọi quyền.', { year: new Date().getFullYear(), brand })}{import.meta.env.VITE_MOCK ? ` · ${t('Bản demo: dữ liệu lưu trong trình duyệt của bạn.')}` : ''}</span>
        <div style={{ display: 'flex', gap: '.5rem 1.5rem', flexWrap: 'wrap' }}>
          {[['Instagram', social.instagram], ['TikTok', social.tiktok], ['Facebook', social.facebook]].map(([n, url]) => (
            <a key={n} href={url || '#'} target={url ? '_blank' : undefined} rel="noreferrer"
              style={{ fontSize: 12, letterSpacing: '.1em', color: '#555' }}>{n}</a>
          ))}
        </div>
      </div>
    </footer>
  )
}
