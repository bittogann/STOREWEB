// Tạo nội dung mã VietQR (chuẩn EMVCo / NAPAS 247) có sẵn số tiền và nội dung chuyển khoản.
// Mọi app ngân hàng ở Việt Nam đều quét được.
const tlv = (id, val) => id + String(val.length).padStart(2, '0') + val

// CRC16-CCITT (poly 0x1021, init 0xFFFF)
export function crc16(str) {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

// Nội dung chuyển khoản: bỏ dấu, chỉ giữ chữ-số-gạch-khoảng trắng, tối đa 25 ký tự
export const cleanMemo = (s = '') =>
  String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 \-]/g, '').trim().slice(0, 25)

// Nội dung chuyển khoản = tên khách (+ mã đơn nếu đã có). Tên được cắt bớt để vừa 25 ký tự.
export function makeMemo(name, code = '') {
  const n = cleanMemo(name).toUpperCase()
  if (!code) return n
  const room = Math.max(0, 25 - code.length - 1)
  return `${n.slice(0, room).trim()} ${code}`.trim()
}

export function buildVietQR({ bin, account, amount, memo }) {
  const acc = String(account || '').replace(/\D/g, '')
  const amt = Math.round(Number(amount) || 0)
  const note = cleanMemo(memo)
  const body =
    tlv('00', '01') +
    tlv('01', amt > 0 ? '12' : '11') +
    tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', String(bin)) + tlv('01', acc)) + tlv('02', 'QRIBFTTA')) +
    tlv('53', '704') +
    (amt > 0 ? tlv('54', String(amt)) : '') +
    tlv('58', 'VN') +
    (note ? tlv('62', tlv('08', note)) : '') +
    '6304'
  return body + crc16(body)
}

// Mã BIN theo danh mục NAPAS
export const BANKS = [
  ['Vietcombank', '970436'], ['MB Bank', '970422'], ['Techcombank', '970407'], ['ACB', '970416'],
  ['BIDV', '970418'], ['VietinBank', '970415'], ['Agribank', '970405'], ['TPBank', '970423'],
  ['VPBank', '970432'], ['Sacombank', '970403'], ['VIB', '970441'], ['HDBank', '970437'],
  ['OCB', '970448'], ['SHB', '970443'], ['MSB', '970426'], ['SeABank', '970440'],
  ['Eximbank', '970431'], ['LPBank', '970449'], ['Nam A Bank', '970428'], ['Bac A Bank', '970409'],
]
