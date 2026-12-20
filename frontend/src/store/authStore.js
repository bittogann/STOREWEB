import { create } from 'zustand'
import { apiLogin, apiRegister, apiMe } from '../utils/api'

const saveSession = (token, user) => {
  localStorage.setItem('mf_token', token)
  localStorage.setItem('mf_role', user?.role || 'user')
}

export const useAuthStore = create((set, get) => ({
  token: localStorage.getItem('mf_token') || null,
  user: null,
  loading: false,

  login: async (email, password) => {
    const res = await apiLogin({ email, password })
    saveSession(res.data.token, res.data.user)
    set({ token: res.data.token, user: res.data.user })
    return res.data.user
  },

  register: async (data) => {
    const res = await apiRegister(data)
    saveSession(res.data.token, res.data.user)
    set({ token: res.data.token, user: res.data.user })
    return res.data.user
  },

  fetchMe: async () => {
    try {
      const res = await apiMe()
      localStorage.setItem('mf_role', res.data.user.role)
      set({ user: res.data.user })
    } catch (e) {
      // token hết hạn / không hợp lệ
      if (e.response?.status === 401) get().logout()
    }
  },

  setUser: (user) => set({ user }),

  logout: () => {
    localStorage.removeItem('mf_token')
    localStorage.removeItem('mf_role')
    set({ token: null, user: null })
    window.__mf_logout?.()
  },
}))
