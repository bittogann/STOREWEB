import { create } from 'zustand'
import { getSettings } from '../utils/api'
import { useLang } from '../i18n'

// Cài đặt chung của website (thương hiệu, logo, thanh toán, chữ do Admin sửa...). Tải một lần, Admin lưu xong thì cập nhật ngay.
export const useSite = create((set, get) => ({
  settings: {},
  loaded: false,
  load: async () => {
    try {
      const r = await getSettings()
      get().update(r.data || {})
    } catch { set({ loaded: true }) }
  },
  update: (settings) => {
    set({ settings: settings || {}, loaded: true })
    useLang.getState().setOvr(settings?.texts)
  },
}))
