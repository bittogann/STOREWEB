// utils/mailer.js — gửi email giao dịch cho khách (xác nhận đơn, cập nhật trạng thái).
// Dùng API qua HTTPS (Render gói miễn phí chặn cổng SMTP nên không dùng SMTP được).
// Bật bằng một trong ba: BREVO_API_KEY (không cần tên miền), MAILJET_API_KEY + MAILJET_SECRET_KEY (không cần tên miền)
// hoặc RESEND_API_KEY (cần tên miền riêng).
// Thêm MAIL_FROM (email người gửi, đã xác minh với dịch vụ) và tuỳ chọn MAIL_FROM_NAME, MAIL_REPLY_TO.
const { getContent } = require('./content')

const provider = () => {
  if (!process.env.MAIL_FROM) return null
  if (process.env.BREVO_API_KEY) return 'brevo'
  if (process.env.MAILJET_API_KEY && process.env.MAILJET_SECRET_KEY) return 'mailjet'
  if (process.env.RESEND_API_KEY) return 'resend'
  return null
}
const enabled = () => !!provider()

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const vnd = (n, lang) => `${Number(n || 0).toLocaleString(lang === 'en' ? 'en-GB' : 'vi-VN')}₫`
const siteUrl = () => String(process.env.FRONTEND_URL || '').split(',')[0].trim().replace(/\/$/, '')

const T = {
  vi: {
    hello: (n) => `Chào ${n},`,
    subject: { created: 'Đã nhận đơn hàng', confirmed: 'Đơn hàng đã được xác nhận', shipping: 'Đơn hàng đang được giao', delivered: 'Đơn hàng đã giao thành công', cancelled: 'Đơn hàng đã bị huỷ' },
    lead: {
      created: 'Cảm ơn bạn đã đặt hàng. Chúng tôi đã nhận được đơn và sẽ liên hệ xác nhận trong thời gian sớm nhất.',
      confirmed: 'Đơn hàng của bạn đã được xác nhận và đang được chuẩn bị.',
      shipping: 'Đơn hàng của bạn đã được giao cho đơn vị vận chuyển. Bạn chú ý điện thoại để nhận hàng nhé.',
      delivered: 'Đơn hàng đã được giao thành công. Cảm ơn bạn đã mua hàng, hẹn gặp lại bạn!',
      cancelled: 'Đơn hàng của bạn đã bị huỷ. Nếu có thắc mắc, bạn cứ trả lời email này hoặc liên hệ với chúng tôi.',
    },
    status: { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao hàng', delivered: 'Đã giao', cancelled: 'Đã huỷ' },
    order: 'Mã đơn', statusLabel: 'Trạng thái', items: 'Sản phẩm', qty: 'SL', subtotal: 'Tạm tính', ship: 'Vận chuyển', free: 'Miễn phí', discount: 'Giảm giá', total: 'Tổng cộng',
    deliverTo: 'Giao đến', payment: 'Thanh toán', track: 'Xem đơn hàng', trackNote: 'Bạn có thể tra cứu đơn bất cứ lúc nào bằng mã đơn và email này.',
    pay: { cod: 'Thanh toán khi nhận hàng (COD)', qr: 'Chuyển khoản QR', transfer: 'Chuyển khoản', bank: 'Chuyển khoản', momo: 'MoMo' },
    bankTitle: 'Thông tin chuyển khoản', bank: 'Ngân hàng', acc: 'Số tài khoản', accName: 'Chủ tài khoản', amount: 'Số tiền', memo: 'Nội dung',
    footer: 'Email này được gửi tự động từ',
  },
  en: {
    hello: (n) => `Hi ${n},`,
    subject: { created: 'We received your order', confirmed: 'Your order is confirmed', shipping: 'Your order is on its way', delivered: 'Your order has been delivered', cancelled: 'Your order was cancelled' },
    lead: {
      created: 'Thank you for your order. We have received it and will contact you to confirm as soon as possible.',
      confirmed: 'Your order has been confirmed and is being prepared.',
      shipping: 'Your order has been handed to the carrier. Please keep your phone nearby.',
      delivered: 'Your order has been delivered. Thank you for shopping with us!',
      cancelled: 'Your order was cancelled. If you have any questions, just reply to this email.',
    },
    status: { pending: 'Pending confirmation', confirmed: 'Confirmed', shipping: 'Shipping', delivered: 'Delivered', cancelled: 'Cancelled' },
    order: 'Order', statusLabel: 'Status', items: 'Items', qty: 'Qty', subtotal: 'Subtotal', ship: 'Shipping', free: 'Free', discount: 'Discount', total: 'Total',
    deliverTo: 'Ship to', payment: 'Payment', track: 'View your order', trackNote: 'You can check your order any time with the order number and this email address.',
    pay: { cod: 'Cash on delivery (COD)', qr: 'QR bank transfer', transfer: 'Bank transfer', bank: 'Bank transfer', momo: 'MoMo' },
    bankTitle: 'Bank transfer details', bank: 'Bank', acc: 'Account number', accName: 'Account name', amount: 'Amount', memo: 'Transfer note',
    footer: 'This email was sent automatically by',
  },
}

const DIGITS = /[\u0300-\u036f]/g
const slugName = (s) => String(s || '').normalize('NFD').replace(DIGITS, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim()

// Trả về { subject, html } cho một đơn và một "kind": created | confirmed | shipping | delivered | cancelled
function buildOrderEmail(order, kind, settings = {}) {
  const lang = order.lang === 'en' ? 'en' : 'vi'
  const t = T[lang]
  const brand = settings.brandName || 'MIDFINGER'
  const c = order.customer || {}
  const name = `${c.lastName || ''} ${c.firstName || ''}`.trim() || (lang === 'en' ? 'there' : 'bạn')
  const base = siteUrl()
  const link = base ? `${base}/track?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(c.email || '')}` : ''
  const subject = `${t.subject[kind]} #${order.orderNumber} — ${brand}`

  const rows = (order.items || []).map((i) => {
    const img = /^https:\/\//.test(i.image || '') ? `<img src="${esc(i.image)}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:6px">` : ''
    const variant = [i.size, i.colorName].filter(Boolean).join(' · ')
    return `<tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;width:68px">${img}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #eee;font-size:14px"><b>${esc(i.name)}</b>${variant ? `<br><span style="color:#777;font-size:13px">${esc(variant)}</span>` : ''}</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;text-align:right;white-space:nowrap">× ${esc(i.qty)}<br><span style="color:#777;font-size:13px">${vnd((i.price || 0) * (i.qty || 0), lang)}</span></td></tr>`
  }).join('')

  const line = (l, v, bold) => `<tr><td style="padding:3px 0;font-size:14px;color:${bold ? '#111' : '#666'};${bold ? 'font-weight:700;font-size:16px;' : ''}">${l}</td><td style="padding:3px 0;text-align:right;font-size:14px;${bold ? 'font-weight:700;font-size:16px;' : ''}">${v}</td></tr>`

  // Thông tin chuyển khoản (chỉ khi vừa tạo đơn và khách chọn QR/chuyển khoản)
  let bankBlock = ''
  const p = settings.payment || {}
  if (kind === 'created' && ['qr', 'transfer', 'bank'].includes(order.paymentMethod) && p.accountNo) {
    const memo = slugName(`${c.lastName || ''} ${c.firstName || ''}`) || order.orderNumber
    bankBlock = `<div style="margin:20px 0 0;padding:14px 16px;border:1px solid #e5e5e5;border-radius:8px">
      <p style="margin:0 0 8px;font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase">${t.bankTitle}</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
        <tr><td style="padding:2px 0;color:#666">${t.bank}</td><td style="text-align:right">${esc(p.bankName)}</td></tr>
        <tr><td style="padding:2px 0;color:#666">${t.acc}</td><td style="text-align:right"><b>${esc(p.accountNo)}</b></td></tr>
        <tr><td style="padding:2px 0;color:#666">${t.accName}</td><td style="text-align:right">${esc(p.accountName)}</td></tr>
        <tr><td style="padding:2px 0;color:#666">${t.amount}</td><td style="text-align:right"><b>${vnd(order.total, lang)}</b></td></tr>
        <tr><td style="padding:2px 0;color:#666">${t.memo}</td><td style="text-align:right"><b>${esc(memo)}</b></td></tr>
      </table></div>`
  }

  const addr = [c.address, c.city].filter(Boolean).join(', ')
  const html = `<!doctype html><html lang="${lang}"><body style="margin:0;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#111">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border-radius:10px">
<tr><td style="padding:22px 28px;border-bottom:3px solid #111"><span style="font-size:22px;font-weight:800;letter-spacing:.12em">${esc(brand.toUpperCase())}</span></td></tr>
<tr><td style="padding:26px 28px 8px">
  <p style="margin:0 0 10px;font-size:15px">${esc(t.hello(name))}</p>
  <p style="margin:0 0 18px;font-size:15px;line-height:1.6">${t.lead[kind]}</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;border-radius:8px"><tr>
    <td style="padding:12px 16px;font-size:13px;color:#666">${t.order}<br><b style="font-size:16px;color:#111">#${esc(order.orderNumber)}</b></td>
    <td style="padding:12px 16px;font-size:13px;color:#666;text-align:right">${t.statusLabel}<br><b style="font-size:16px;color:#111">${t.status[kind === 'created' ? 'pending' : kind]}</b></td>
  </tr></table>
</td></tr>
<tr><td style="padding:8px 28px 0">
  <p style="margin:16px 0 4px;font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase">${t.items}</p>
  <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
  <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px">
    ${line(t.subtotal, vnd(order.subtotal, lang))}
    ${line(t.ship, order.shippingFee ? vnd(order.shippingFee, lang) : t.free)}
    ${order.discount ? line(t.discount, '−' + vnd(order.discount, lang)) : ''}
    ${line(t.total, vnd(order.total, lang), true)}
  </table>
  ${bankBlock}
  <p style="margin:20px 0 2px;font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase">${t.deliverTo}</p>
  <p style="margin:0;font-size:14px;line-height:1.6">${esc(name)}${c.phone ? ' · ' + esc(c.phone) : ''}<br>${esc(addr)}</p>
  <p style="margin:14px 0 2px;font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase">${t.payment}</p>
  <p style="margin:0;font-size:14px">${esc(t.pay[order.paymentMethod] || order.paymentMethod || '')}</p>
</td></tr>
${link ? `<tr><td style="padding:24px 28px 8px"><a href="${esc(link)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:13px 26px;border-radius:8px;font-weight:700;font-size:14px;letter-spacing:.04em">${t.track}</a>
<p style="margin:12px 0 0;font-size:12px;color:#888">${t.trackNote}</p></td></tr>` : ''}
<tr><td style="padding:24px 28px 26px"><p style="margin:0;font-size:12px;color:#999;border-top:1px solid #eee;padding-top:14px">${t.footer} ${esc(brand)}.</p></td></tr>
</table></td></tr></table></body></html>`
  return { subject, html }
}

async function send({ to, subject, html }) {
  const pv = provider()
  if (!pv || !to) return { skipped: true }
  const fromEmail = process.env.MAIL_FROM
  const fromName = process.env.MAIL_FROM_NAME || 'MIDFINGER'
  const replyTo = process.env.MAIL_REPLY_TO || ''
  let r
  if (pv === 'brevo') {
    r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { name: fromName, email: fromEmail }, to: [{ email: to }], subject, htmlContent: html, ...(replyTo ? { replyTo: { email: replyTo } } : {}) }),
    })
  } else if (pv === 'mailjet') {
    const auth = Buffer.from(`${process.env.MAILJET_API_KEY}:${process.env.MAILJET_SECRET_KEY}`).toString('base64')
    r = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'content-type': 'application/json' },
      body: JSON.stringify({ Messages: [{ From: { Email: fromEmail, Name: fromName }, To: [{ Email: to }], Subject: subject, HTMLPart: html, ...(replyTo ? { ReplyTo: { Email: replyTo } } : {}) }] }),
    })
  } else {
    r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: `${fromName} <${fromEmail}>`, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    })
  }
  if (!r.ok) {
    const body = await r.text().catch(() => '')
    throw new Error(`Gửi email lỗi ${r.status}: ${body.slice(0, 300)}`)
  }
  if (pv === 'mailjet') {
    const d = await r.json().catch(() => null)
    const m = d?.Messages?.[0]
    if (m && m.Status && m.Status !== 'success') throw new Error(`Mailjet từ chối: ${JSON.stringify(m.Errors || m).slice(0, 300)}`)
  }
  return { ok: true }
}

// Gửi email cho khách về đơn hàng. KHÔNG BAO GIỜ ném lỗi: lỗi email không được làm hỏng việc đặt hàng / đổi trạng thái.
async function sendOrderMail(order, kind) {
  try {
    if (!enabled()) return
    const to = order.customer?.email
    if (!to) return
    const settings = (await getContent('settings')).data
    const { subject, html } = buildOrderEmail(order.toObject ? order.toObject() : order, kind, settings)
    await send({ to, subject, html })
    console.log(`[mail] ${kind} → ${to} (#${order.orderNumber})`)
  } catch (e) {
    console.error('[mail] lỗi:', e.message)
  }
}

module.exports = { enabled, provider, send, buildOrderEmail, sendOrderMail }
