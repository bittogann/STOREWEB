// src/pages/Contact.jsx — Cửa hàng + đăng ký nhận tin
import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { getStores, subscribeNewsletter } from '../utils/api'

export default function Contact({ onToast }) {
  const t = useT()
  const [stores, setStores] = useState([])
  const [email, setEmail] = useState('')

  useEffect(() => { getStores().then((r) => setStores(r.data)).catch(() => {}) }, [])

  const handleSubscribe = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) { onToast?.(t('Email không hợp lệ!')); return }
    try {
      await subscribeNewsletter(email)
      setEmail('')
      onToast?.(t('Đăng ký thành công!'))
    } catch (e) {
      onToast?.(t(e.response?.data?.message || 'Đã có lỗi xảy ra.'))
    }
  }

  return (
    <>
      {/* STORES */}
      {stores.length > 0 && (
        <section id="stores-section" className="stores-section">
          <p className="section-label">{t('Cửa hàng')}</p>
          <h2 className="section-title" style={{ marginBottom: '2.5rem' }}>{t('Tìm chúng tôi')}</h2>
          <div className="stores-grid">
            {stores.map((s) => (
              <div key={s.id} style={{ background: 'var(--white)', padding: '2.5rem' }}>
                <p className="store-name">{t(s.name)}</p>
                <p style={{ fontSize: 13, color: '#555', lineHeight: 1.7, marginBottom: '.5rem' }}>{t(s.addr)}</p>
                <p style={{ fontSize: 12, color: 'var(--gray)', letterSpacing: '.04em' }}>{t(s.hours)}</p>
                {s.mapUrl && <a href={s.mapUrl} target="_blank" rel="noreferrer" className="store-map">{t('Xem bản đồ ↗')}</a>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* NEWSLETTER */}
      <section className="newsletter-section" id="newsletter-section">
        <p className="section-label" style={{ color: '#aaa' }}>{t('Cập nhật tin mới')}</p>
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 'clamp(28px,4vw,44px)', textTransform: 'uppercase', color: 'white', marginBottom: '1rem' }}>
          {t('Đăng ký nhận tin')}
        </h2>
        <p style={{ color: 'rgba(255,255,255,.5)', fontSize: 14, marginBottom: '2rem' }}>
          {t('Mẫu mới nhất, lookbook, ưu đãi độc quyền — gửi thẳng vào hộp thư của bạn.')}
        </p>
        <div className="newsletter-form">
          <input className="newsletter-input" placeholder={t('Email của bạn')} value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubscribe()} />
          <button className="newsletter-btn" onClick={handleSubscribe}>{t('Đăng ký')}</button>
        </div>
      </section>
    </>
  )
}
