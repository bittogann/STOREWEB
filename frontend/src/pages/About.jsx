// src/pages/About.jsx — Giới thiệu thương hiệu (nội dung do Admin chỉnh ở tab Trang chủ)
import { useNavigate } from 'react-router-dom'
import { useT } from '../i18n'
import { useHomepage, lines, Media } from './homeShared'

export default function About() {
  const navigate = useNavigate()
  const t = useT()
  const { marquee, banner, about } = useHomepage()

  return (
    <>
      {/* ABOUT */}
      <section id="about-section" className="about-grid">
        <div className="about-left">
          <p className="section-label">{t(about.eyebrow)}</p>
          <h2 className="section-title" style={{ marginBottom: '1.5rem' }}>{lines(about.title)}</h2>
          <p style={{ fontSize: 14, lineHeight: 1.9, color: '#666', maxWidth: 380, marginBottom: '2rem' }}>{t(about.desc)}</p>
          <button className="btn-secondary" onClick={() => navigate('/shop')}>{t('Khám phá bộ sưu tập')}</button>
        </div>
        <div className="about-right">
          {(about.stats || []).map(({ num, label }, i) => (
            <div key={i} className="about-stat">
              <span className="about-stat-num">{t(num)}</span>
              <span className="about-stat-label">{t(label)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* BANNER */}
      {banner?.enabled && (
        <section className="lookbook-banner">
          <Media data={banner} className="lookbook-media" />
          <div className="lookbook-text">
            {banner.eyebrow && <p className="hero-eyebrow" style={{ color: '#fff' }}>{t(banner.eyebrow)}</p>}
            <h2 className="lookbook-title">{lines(banner.title)}</h2>
            {banner.desc && <p style={{ maxWidth: 420, margin: '1rem 0 1.5rem', opacity: .85 }}>{t(banner.desc)}</p>}
            {banner.btnText && (
              <button className="btn-primary" style={{ background: '#fff', color: '#000' }}
                onClick={() => (String(banner.btnLink || '/shop').startsWith('http') ? (window.location.href = banner.btnLink) : navigate(banner.btnLink || '/shop'))}>
                {t(banner.btnText)}
              </button>
            )}
          </div>
        </section>
      )}

      {/* MARQUEE */}
      {marquee?.enabled && (
        <div className="marquee-section">
          <div className="marquee-row">
            <div className="marquee-track">
              {[0, 1, 2, 3].map((i) => (
                <span key={i}>
                  {(marquee.row1 || []).map((txt, k) => (
                    <span key={k}>{k % 2 ? <span className="outline">{t(txt)}</span> : t(txt)}<span style={{ margin: '0 2rem' }}>★</span></span>
                  ))}
                </span>
              ))}
            </div>
          </div>
          <div className="marquee-row">
            <div className="marquee-track marquee-track-rev">
              {[0, 1, 2, 3].map((i) => (
                <span key={i}>
                  {(marquee.row2 || []).map((txt, k) => (
                    <span key={k}>{k % 2 === 0 ? <span className="outline">{t(txt)}</span> : t(txt)}<span style={{ margin: '0 2rem' }}>✦</span></span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

    </>
  )
}
