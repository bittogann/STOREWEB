// src/App.jsx
import { useState, useEffect } from 'react'
import { BrowserRouter, MemoryRouter, Link, Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { useWishlistStore } from './store/wishlistStore'
import { useCartStore } from './store/cartStore'

import Navbar from './components/Navbar'
import CartPanel from './components/CartPanel'
import SearchPanel from './components/SearchPanel'
import Toast from './components/Toast'
import { useToast } from './hooks/useToast'
import { useMotion } from './hooks/useMotion'
import { useLang, useT } from './i18n'
import { scrollTop, lockScroll } from './utils/scroll'
import { useSite } from './store/siteStore'

import Home from './pages/Home'
import Shop from './pages/Shop'
import About from './pages/About'
import Contact from './pages/Contact'
import ProductDetail from './pages/ProductDetail'
import Checkout from './pages/Checkout'
import OrderSuccess from './pages/OrderSuccess'
import AccountPage from './pages/AccountPage'
import Wishlist from './pages/Wishlist'
import AdminPage from './pages/AdminPage'
import TrackOrder from './pages/TrackOrder'
import Footer from './components/Footer'
import { useSiteMeta } from './hooks/useSiteMeta'
import { PrivacyPolicy, Terms } from './pages/LegalPages'
import MobileAdmin from './mobile/MobileAdmin'
import ReturnPolicy from './pages/ReturnPolicy'
import ShippingPolicy from './pages/ShippingPolicy'
import SizeGuide from './pages/SizeGuide'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { scrollTop() }, [pathname])
  return null
}

function Layout() {
  const lang = useLang((s) => s.lang)
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => { useSite.getState().load() }, [])
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  useEffect(() => { lockScroll(cartOpen || searchOpen) }, [cartOpen, searchOpen])
  const { toast, showToast } = useToast()
  useMotion()
  const location = useLocation()
  const { fetchMe, token, user } = useAuthStore()
const { clear: clearWishlist, setUser } = useWishlistStore()
const { clearCart } = useCartStore()

useEffect(() => {
  window.__mf_logout = () => {
    clearWishlist()
    clearCart()
  }
}, [])

  useEffect(() => {
  if (token) fetchMe()
}, [token])

useEffect(() => {
  if (token && user?.id) {
    setUser(user.id)
  }
}, [token, user?.id])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setCartOpen(false)
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

 const isAdmin = location.pathname === '/admin' || location.pathname === '/app'
 useSiteMeta()


return (
  <>
    {!isAdmin && (
      <Navbar
        onCartOpen={() => setCartOpen(true)}
        onSearchOpen={() => setSearchOpen((v) => !v)}
      />
    )}
{!isAdmin && (
  <SearchPanel
    open={searchOpen}
    onClose={() => setSearchOpen(false)}
  />
)}

{!isAdmin && (
  <CartPanel
    open={cartOpen}
    onClose={() => setCartOpen(false)}
  />
)}
      


      <Toast message={toast.message} visible={toast.visible} />
      <DemoAdminHash />

      <div className={`page-wrapper${isAdmin ? ' is-admin' : ''}`}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop onToast={showToast} />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact onToast={showToast} />} />
          <Route
            path="/product/:id"
            element={
              <ProductDetail
                onToast={showToast}
                onCartOpen={() => setCartOpen(true)}
              />
            }
          />
          <Route path="/checkout" element={<Checkout onToast={showToast} />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/account" element={<AccountPage onToast={showToast} />} />
          <Route path="/wishlist" element={<Wishlist onToast={showToast} />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/app" element={<MobileAdmin />} />
          <Route path="/chinh-sach-doi-tra" element={<ReturnPolicy />} />
          <Route path="/van-chuyen" element={<ShippingPolicy />} />
          <Route path="/size-guide" element={<SizeGuide />} />
          <Route path="/chinh-sach-bao-mat" element={<PrivacyPolicy />} />
          <Route path="/dieu-khoan" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        {!isAdmin && location.pathname !== '/' && <Footer />}
      </div>
    </>
  )
}

// Bản demo chạy trong khung nhúng nên không gõ được /admin: mở bằng cách thêm #admin (hoặc #app cho app điện thoại) vào cuối link
function DemoAdminHash() {
  const navigate = useNavigate()
  useEffect(() => {
    if (!import.meta.env.VITE_MOCK) return
    const check = () => { if (window.location.hash === '#admin') navigate('/admin'); else if (window.location.hash === '#app') navigate('/app') }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])
  return null
}

function NotFound() {
  const t = useT()
  return (
    <div style={{ textAlign: 'center', padding: '8rem 2rem' }}>
      <p style={{
        fontFamily: 'var(--font-display)', fontWeight: 400,
        fontSize: 'clamp(60px, 12vw, 120px)',
        color: 'rgba(0,0,0,.06)', lineHeight: 1,
      }}>404</p>
      <p style={{
        fontFamily: 'var(--font-display)', fontWeight: 400,
        fontSize: 24, textTransform: 'uppercase',
        letterSpacing: '.08em', marginBottom: '1.5rem',
      }}>{t('Trang không tồn tại')}</p>
      <Link to="/" className="btn-primary" style={{ display: 'inline-block' }}>
        {t('Về trang chủ')}
      </Link>
    </div>
  )
}

export default function App() {
  return (
    // Bản demo nhúng trong iframe dùng MemoryRouter để không phụ thuộc địa chỉ trang
    import.meta.env.VITE_MOCK
      ? <MemoryRouter><Layout /></MemoryRouter>
      : <BrowserRouter><Layout /></BrowserRouter>
  )
}