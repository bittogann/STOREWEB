import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { buildVietQR, cleanMemo } from '../utils/vietqr'
import { fmt } from '../utils/format'
import { useT } from '../i18n'

// Một mã VietQR duy nhất: đúng số tiền, đúng tài khoản, nội dung là mã đơn. Quét được bằng app ngân hàng và ví điện tử hỗ trợ VietQR.
export default function PayQR({ pay, amount, memo }) {
  const t = useT()
  const [img, setImg] = useState('')
  const [copied, setCopied] = useState('')
  const amt = Math.round(Number(amount) || 0)
  const note = cleanMemo(memo)

  const payload = buildVietQR({ bin: pay.bankBin, account: pay.accountNo, amount: amt, memo: note })

  // Mỗi ô vuông của mã là số nguyên điểm ảnh + vùng trắng 4 ô quanh mã (đúng chuẩn QR) để điện thoại quét dễ nhất
  const [size, setSize] = useState(0)
  useEffect(() => {
    let alive = true
    try {
      const modules = QRCode.create(payload, { errorCorrectionLevel: 'M' }).modules.size
      const scale = Math.max(4, Math.floor(340 / (modules + 8)))
      QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', margin: 4, scale, color: { dark: '#000000', light: '#ffffff' } })
        .then((u) => { if (alive) { setImg(u); setSize((modules + 8) * scale) } }).catch(() => alive && setImg(''))
    } catch { setImg('') }
    return () => { alive = false }
  }, [payload])

  const copy = async (key, text) => {
    try { await navigator.clipboard.writeText(String(text)); setCopied(key); setTimeout(() => setCopied(''), 1400) } catch { /* trình duyệt chặn: bỏ qua */ }
  }
  const Row = ({ k, label, value, raw }) => (
    <div className="payqr-row">
      <span className="payqr-label">{label}</span>
      <strong className="payqr-value">{value}</strong>
      {raw != null && <button type="button" className="payqr-copy" onClick={() => copy(k, raw)}>{copied === k ? t('Đã chép') : t('Chép')}</button>}
    </div>
  )

  return (
    <div className="payqr">
      <div className="payqr-img">
        {img ? <img src={img} alt={t('QR thanh toán')} width={size} height={size} /> : <div className="payqr-skel" />}
      </div>
      <div className="payqr-info">
        <p className="payqr-title">{t('Quét bằng app ngân hàng hoặc ví điện tử')}</p>
        <Row k="bank" label={t('Ngân hàng')} value={pay.bankName} />
        <Row k="acc" label={t('Số tài khoản')} value={pay.accountNo} raw={pay.accountNo} />
        <Row k="name" label={t('Chủ tài khoản')} value={pay.accountName} />
        <Row k="amt" label={t('Số tiền')} value={fmt(amt)} raw={amt} />
        {note && <Row k="memo" label={t('Nội dung')} value={note} raw={note} />}
        <p className="payqr-hint">{t('Không quét được? Chuyển khoản thủ công theo thông tin bên trên.')}</p>
      </div>
    </div>
  )
}
