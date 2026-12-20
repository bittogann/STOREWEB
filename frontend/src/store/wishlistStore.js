import { create } from 'zustand'

const key = (uid) => `mf_wishlist_${uid || 'guest'}`
const load = (uid) => {
  try { return JSON.parse(localStorage.getItem(key(uid))) || [] } catch { return [] }
}
const save = (uid, ids) => {
  try { localStorage.setItem(key(uid), JSON.stringify(ids)) } catch {}
}

export const useWishlistStore = create((set, get) => ({
  userId: null,
  ids: load(null),

  toggle: (id) => {
    const { ids, userId } = get()
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    save(userId, next)
    set({ ids: next })
  },

  // Khi đăng nhập: nạp danh sách của user và gộp danh sách khách vãng lai
  setUser: (uid) => {
    if (get().userId === uid) return
    const merged = Array.from(new Set([...load(uid), ...get().ids]))
    save(uid, merged)
    set({ userId: uid, ids: merged })
  },

  // Khi đăng xuất: trở về danh sách khách (danh sách của user vẫn được giữ)
  clear: () => set({ userId: null, ids: load(null) }),
}))
