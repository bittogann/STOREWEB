// src/pages/Home.jsx — Trang chủ: 1 màn hình, nền trơn, chỉ có nút Shop Now.
// Nếu Admin tải ảnh/video cho hero thì dùng làm nền; các phần khác nằm ở /shop, /about, /contact
import { useNavigate } from 'react-router-dom'
import { useHomepage, Media } from './homeShared'
import { useT } from '../i18n'

export default function Home() {
  const navigate = useNavigate()
  const t = useT()
  const { hero } = useHomepage()
  const hasMedia = (hero.mediaType === 'video' && hero.video) || (hero.mediaType === 'image' && hero.image)

  return (
    <section className={`hero hero-minimal${hasMedia ? ' has-media' : ''}`}>
      {hasMedia && (
        <div className="hero-bg">
          <Media data={hero} className="hero-media" />
          <div className="hero-shade" />
        </div>
      )}
      <button className="btn-primary hero-shop" onClick={() => navigate('/shop')}>
        {t(hero.btnPrimary || 'Mua sắm ngay')}
      </button>
    </section>
  )
}
