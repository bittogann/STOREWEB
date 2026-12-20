// Đa ngôn ngữ: chữ gốc là tiếng Việt (làm khoá), từ điển tiếng Anh nằm trong i18n/en/*.js
// Dùng:  const t = useT();  t('Thêm vào giỏ hàng')  |  t('{n} sản phẩm', { n: 5 })
// Chữ tiếng Việt là khoá; chữ Anh có sẵn trong dữ liệu thì khai báo ở vi/*.js.
// Chuỗi chưa có bản dịch sẽ hiện nguyên văn (nội dung do Admin tự nhập cũng vậy).
import { useCallback } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// en/*.js: chữ Việt → chữ Anh.  vi/*.js: chữ Anh có sẵn trong dữ liệu (tên danh mục, nhãn...) → chữ Việt
const merge = (mods) => Object.assign({}, ...Object.values(mods).map((m) => m.default || {}))
const EN_MODS = import.meta.glob('./en/*.js', { eager: true })
const VI_MODS = import.meta.glob('./vi/*.js', { eager: true })
const EN = merge(EN_MODS)
const VI = merge(VI_MODS)

// Danh mục chữ có sẵn cho trang Admin (nhóm theo file từ điển)
const GROUP_LABEL = {
  checkout: 'Giỏ hàng, thanh toán, đơn hàng', account: 'Tài khoản', product: 'Chi tiết sản phẩm',
  shop: 'Cửa hàng & bộ lọc', info: 'Trang thông tin, liên hệ, chân trang', content: 'Menu, giỏ hàng, nội dung mẫu',
  payment: 'Mã QR thanh toán', server: 'Thông báo hệ thống',
}
export const TEXT_GROUPS = Object.entries(EN_MODS).map(([path, m]) => {
  const id = path.replace(/^.*\//, '').replace(/\.js$/, '')
  return { id, label: GROUP_LABEL[id] || id, entries: Object.entries(m.default || {}) }
}).filter((g) => g.entries.length)
export const baseText = (lang, key) => (lang === 'en' ? EN[key] : (VI[key] ?? key))

// ovr: chữ do Admin sửa, dạng { vi: { 'chữ gốc': 'chữ mới' }, en: { ... } }. Không lưu ở trình duyệt, lấy từ cài đặt của site.
export const useLang = create(persist(
  (set) => ({ lang: 'vi', setLang: (lang) => set({ lang }), ovr: { vi: {}, en: {} }, setOvr: (o) => set({ ovr: { vi: o?.vi || {}, en: o?.en || {} } }) }),
  { name: 'mf_lang', partialize: (s) => ({ lang: s.lang }) }
))

// Thông báo có số/tên chèn giữa câu: khớp theo mẫu rồi dịch
const PATTERNS_EN = [
  [/^Đơn tối thiểu (.+)₫ để dùng mã này\.$/, (n) => `Minimum order ${n.replace(/\./g, ",")}₫ to use this code.`],
  [/^Sản phẩm #(\d+) không tồn tại\.$/, (n) => `Product #${n} does not exist.`],
  [/^"(.+)" chỉ còn (\d+) sản phẩm, không đủ số lượng bạn yêu cầu \((\d+)\)\.$/, (name, left, want) => `"${name}" has only ${left} left, not enough for the quantity you asked for (${want}).`],
]
const byPattern = (key) => {
  for (const [re, fn] of PATTERNS_EN) { const m = re.exec(key); if (m) return fn(...m.slice(1)) }
  return null
}

export function translate(lang, key, vars, ovr) {
  if (key == null) return key
  const custom = ovr?.[lang]?.[key]
  let s = custom != null && custom !== '' ? custom
    : lang === 'en' ? (EN[key] ?? byPattern(String(key)) ?? key) : (VI[key] ?? key)
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]))
  return s
}

// Dùng trong component: tự render lại khi đổi ngôn ngữ
export function useT() {
  const lang = useLang((s) => s.lang)
  const ovr = useLang((s) => s.ovr)
  return useCallback((key, vars) => translate(lang, key, vars, ovr), [lang, ovr])
}

// Dùng ngoài component (store, hàm tiện ích)
export const t = (key, vars) => { const st = useLang.getState(); return translate(st.lang, key, vars, st.ovr) }

// Mã ngôn ngữ cho định dạng ngày giờ / số
export const useLocale = () => (useLang((s) => s.lang) === 'en' ? 'en-GB' : 'vi-VN')
export const getLocale = () => (useLang.getState().lang === 'en' ? 'en-GB' : 'vi-VN')
