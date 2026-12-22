// Service worker tối giản cho app admin: giúp trình duyệt cho phép cài app, không lưu bộ nhớ đệm
// nên dữ liệu đơn hàng luôn mới nhất.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
