// Dữ liệu mẫu: dùng cho lần chạy đầu tiên (AUTO_SEED) hoặc `npm run seed`
const C = {
  black: { name: 'Đen', hex: '#111111' },
  white: { name: 'Trắng', hex: '#ffffff' },
  gray: { name: 'Xám', hex: '#8b7d7b' },
  red: { name: 'Đỏ', hex: '#c0392b' },
  navy: { name: 'Navy', hex: '#2f4f8f' },
}
const TOP = ['S', 'M', 'L', 'XL']
const BOT = ['S', 'M', 'L', 'XL']

const p = (id, name, category, price, o = {}) => ({
  id, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name, category, price, oldPrice: o.oldPrice || null,
  colors: o.colors || [C.black, C.white], sizes: o.sizes || TOP, soldOutSizes: o.soldOut || [],
  badge: o.badge || null, isNewProduct: !!o.isNew, isSale: !!o.oldPrice,
  stock: o.stock ?? 30, images: [],
  desc: o.desc || '', material: o.material || '', care: o.care || 'Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.',
})

const products = [
  p(1, 'BIG KIDS LOGO TEE', 'Tee', 390000, { isNew: true, badge: 'New', colors: [C.black, C.white, C.gray], desc: 'Áo thun form boxy, in logo MIDFINGER ngực trái và đồ hoạ BIG KIDS mặt sau. Mặc đẹp với 1m70 - 65kg size M.', material: '100% cotton 260gsm, co giãn 2 chiều, bề mặt mịn.' }),
  p(2, 'MIDNITE GRAPHIC TEE', 'Tee', 420000, { isNew: true, colors: [C.black, C.navy], desc: 'Áo thun đồ hoạ MIDNITE, form oversized, vai rớt nhẹ.', material: '100% cotton 280gsm.' }),
  p(3, 'ESSENTIAL BOXY TEE', 'Tee', 350000, { oldPrice: 450000, badge: 'Sale', colors: [C.white, C.black, C.gray], desc: 'Áo thun trơn basic, form boxy ngắn, dễ phối đồ mỗi ngày.', material: '100% cotton 240gsm.' }),
  p(4, 'EMBROIDERED LOGO HOODIE', 'Hoodie', 790000, { isNew: true, badge: 'New', colors: [C.black, C.gray], desc: 'Hoodie nỉ bông dày dặn, thêu logo ngực, mũ 2 lớp.', material: 'Nỉ bông 380gsm, 80% cotton 20% polyester.' }),
  p(5, 'BIG KIDS ZIP HOODIE', 'Hoodie', 850000, { colors: [C.black, C.navy], soldOut: ['XL'], desc: 'Hoodie khoá kéo, form rộng, túi kangaroo hai bên.', material: 'Nỉ bông 380gsm.' }),
  p(6, 'WASHED CREWNECK SWEATER', 'Hoodie', 690000, { oldPrice: 890000, badge: 'Sale', colors: [C.gray, C.black], desc: 'Sweater cổ tròn wash nhẹ, hiệu ứng vintage.', material: 'Nỉ da cá 320gsm.' }),
  p(7, 'COACH TRACK JACKET', 'Jacket', 990000, { isNew: true, badge: 'New', colors: [C.navy, C.black, C.white], desc: 'Áo khoác coach nhẹ, lớp lót lưới, khoá kéo YKK, thêu logo.', material: 'Vải dù chống nước nhẹ, lót lưới.' }),
  p(8, 'VARSITY BOMBER', 'Jacket', 1290000, { colors: [C.black, C.red], desc: 'Bomber varsity phối tay da PU, thêu chữ M ngực trái.', material: 'Nỉ wool blend, tay PU.' }),
  p(9, 'UTILITY CARGO PANTS', 'Pants', 690000, { isNew: true, sizes: BOT, colors: [C.black, C.gray], desc: 'Quần cargo túi hộp, ống suông, lưng thun có dây rút.', material: 'Kaki 100% cotton 300gsm.' }),
  p(10, 'WIDE LEG DENIM', 'Pants', 750000, { sizes: BOT, colors: [C.navy, C.black], desc: 'Quần jeans ống rộng, wash đậm, form baggy.', material: 'Denim 12oz.' }),
  p(11, 'TRACK SHORTS', 'Pants', 420000, { oldPrice: 520000, badge: 'Sale', sizes: BOT, colors: [C.black, C.navy, C.white], desc: 'Short thể thao nhẹ, 2 túi khoá kéo, dây rút.', material: 'Vải dù 2 lớp, nhanh khô.' }),
  p(12, 'OXFORD BOXY SHIRT', 'Shirt', 590000, { colors: [C.white, C.navy], desc: 'Sơ mi oxford form boxy, cổ button-down.', material: 'Oxford cotton 100%.' }),
  p(13, 'LOGO DAD CAP', 'Accessories', 290000, { isNew: true, sizes: ['Free size'], colors: [C.black, C.white, C.red], desc: 'Nón lưỡi trai thêu logo, khoá điều chỉnh kim loại.', material: 'Cotton twill.' }),
  p(14, 'CANVAS TOTE BAG', 'Accessories', 250000, { sizes: ['Free size'], colors: [C.white, C.black], stock: 0, desc: 'Túi tote canvas dày, in đồ hoạ BIG KIDS.', material: 'Canvas 12oz.' }),
]

const categories = ['Tee', 'Hoodie', 'Jacket', 'Pants', 'Shirt', 'Accessories']

const discounts = [
  { code: 'MIDFINGER10', type: 'percent', value: 10, desc: 'Giảm 10% toàn đơn' },
  { code: 'FREESHIP', type: 'freeship', value: 0, desc: 'Miễn phí vận chuyển' },
  { code: 'NEWKID20', type: 'percent', value: 20, desc: 'Giảm 20% cho khách mới', minOrder: 500000 },
]

const stores = [
  { id: 1, name: 'MIDFINGER — THỦ ĐỨC', addr: '39B Nguyễn Duy Hiệu, P. Thảo Điền, Tp. Thủ Đức', hours: 'T2–T7: 10:00 – 21:00 · CN: 11:00 – 20:00', mapUrl: '' },
  { id: 2, name: 'MIDFINGER — Q.1', addr: '214 Hai Bà Trưng, P. Đa Kao, Quận 1, HCMC', hours: 'T2–CN: 10:00 – 21:30', mapUrl: '' },
]

const homepage = () => ({
  ticker: { enabled: true, items: ['MIDFINGER', 'NEW DROP: SS25 "BIG KIDS"', 'FREESHIP ĐƠN TỪ 500K', 'STREETWEAR VIETNAM'] },
  hero: {
    eyebrow: 'SS25 Collection — The Big Kids',
    title: 'WE ARE\nALL\nTHE BIG\nKIDS',
    subtitle: 'Trong mỗi chúng ta luôn tồn tại một đứa trẻ tự do, tràn đầy năng lượng. MIDFINGER là nơi đánh thức và nuôi dưỡng tinh thần ấy.',
    btnPrimary: 'Shop Now', btnSecondary: 'Xem New Drop',
    mediaType: 'default', image: null, video: null,
  },
  marquee: {
    enabled: true,
    row1: ['WE ARE ALL THE BIG KIDS', 'STREETWEAR VIETNAM'],
    row2: ['ART — HIP-HOP — FASHION', 'SINCE 2020'],
  },
  banner: {
    enabled: false, eyebrow: 'Lookbook', title: 'SS25\nLOOKBOOK', desc: 'Khám phá bộ sưu tập mới.',
    btnText: 'Xem ngay', btnLink: '/shop', mediaType: 'default', image: null, video: null,
  },
  about: {
    eyebrow: 'Về chúng tôi', title: 'Born in\nSaigon.',
    desc: 'MIDFINGER ra đời năm 2020 từ tình yêu với văn hoá hip-hop, skateboarding và nghệ thuật đường phố Sài Gòn. Chúng tôi tin rằng thời trang là ngôn ngữ — và mỗi chiếc áo là một câu chuyện chưa được kể.',
    stats: [
      { num: '2020', label: 'Thành lập' }, { num: '2 Stores', label: 'HCMC' },
      { num: '50+', label: 'Thiết kế mỗi năm' }, { num: '10K+', label: 'Khách hàng' },
    ],
  },
  countdown: {
    enabled: true, eyebrow: 'Coming Soon', title: 'SS25\n"BIG KIDS"\nCollection',
    desc: 'Bộ sưu tập mùa hè 2025 — lấy cảm hứng từ tinh thần tự do không giới hạn.',
    targetDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().slice(0, 16),
  },
})

const settings = () => ({
  brandName: 'MIDFINGER', slogan: 'We are all the big kids', estYear: '2020',
  freeShipThreshold: 500000,
  footerDesc: 'Streetwear brand sinh ra từ đường phố Sài Gòn. EST. 2020.',
  payment: { bankName: 'Vietcombank', bankBin: '970436', accountNo: '1021630172', accountName: 'DANG BAO HUY' },
  social: { instagram: '', tiktok: '', facebook: '' },
  seo: { title: 'MIDFINGER — Streetwear Vietnam', description: 'Local brand streetwear Việt Nam.', keywords: 'streetwear, local brand, midfinger' },
})

module.exports = { products, categories, discounts, stores, homepage, settings }
