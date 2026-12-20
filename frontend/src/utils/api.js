import axios from 'axios'
import mockAdapter from './mockApi'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 20000,
})

// Chế độ demo: không cần backend (npm run build:demo)
if (import.meta.env.VITE_MOCK) api.defaults.adapter = mockAdapter

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mf_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Sản phẩm
export const getProducts = (params) => api.get('/products', { params })
export const getProduct = (id) => api.get(`/products/${id}`)
export const getCategories = () => api.get('/categories')

// Đơn hàng
export const placeOrder = (data) => api.post('/orders', data)
export const getMyOrders = () => api.get('/orders')
export const trackOrder = (orderNumber, email) =>
  api.get(`/orders/${encodeURIComponent(orderNumber)}`, { params: { email } })

// Voucher / newsletter
export const validateDiscount = (data) => api.post('/discount/validate', data)
export const subscribeNewsletter = (email) => api.post('/newsletter/subscribe', { email })

// Tài khoản
export const apiLogin = (data) => api.post('/auth/login', data)
export const apiRegister = (data) => api.post('/auth/register', data)
export const apiMe = () => api.get('/auth/me')
export const apiUpdateMe = (data) => api.put('/auth/me', data)

// Nội dung do Admin quản lý
export const getHomepage = () => api.get('/homepage')
export const getSettings = () => api.get('/settings')
export const getStores = () => api.get('/stores')

export default api
