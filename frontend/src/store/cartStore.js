import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, size, colorIdx = 0, qty = 1) => {
        const color = product.colors?.[colorIdx] || { name: '', hex: '' }
        const key = `${product.id}-${size}-${color.hex}`
        const items = get().items
        const existing = items.find((i) => i.key === key)
        const max = product.stock ?? 99
        if (existing) {
          set({ items: items.map((i) => (i.key === key ? { ...i, qty: Math.min(max, i.qty + qty), stock: max } : i)) })
        } else {
          set({
            items: [...items, {
              key, productId: product.id, slug: product.slug, name: product.name,
              price: product.price, size, colorName: color.name, colorHex: color.hex,
              image: product.images?.[0] || null, category: product.category,
              qty: Math.min(max, qty), stock: max,
            }],
          })
        }
      },

      setQty: (key, qty) =>
        set({
          items: get().items
            .map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(i.stock ?? 99, qty)) } : i)),
        }),

      removeItem: (key) => set({ items: get().items.filter((i) => i.key !== key) }),
      clearCart: () => set({ items: [] }),
    }),
    { name: 'mf_cart' }
  )
)

export const cartCount = (items) => items.reduce((s, i) => s + i.qty, 0)
export const cartSubtotal = (items) => items.reduce((s, i) => s + i.price * i.qty, 0)
